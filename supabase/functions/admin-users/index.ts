/**
 * admin-users — account management for Super Admin.
 *
 * POST { action, ... } with the caller's JWT in the Authorization header.
 *   create           { username, password, full_name, phone?, gender?, position?, role? }
 *   reset_password   { member_id, password }
 *   deactivate       { member_id, inactive_at? (YYYY-MM-DD, default today WIB) }
 *   reactivate       { member_id }
 *   update_username  { member_id, username }
 *
 * The secret key never leaves this function.
 */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

const EMAIL_DOMAIN = 'kartar.local'
const USERNAME_RE = /^[a-z0-9._-]{3,32}$/
const POSITIONS = ['ketua', 'sekretaris', 'bendahara', 'anggota'] as const
const CREATABLE_ROLES = ['admin', 'anggota'] as const
const GENDERS = ['L', 'P'] as const
const BAN_FOREVER = '876000h' // ~100 years

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const toEmail = (username: string) => `${username}@${EMAIL_DOMAIN}`

function todayWIB(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

function requireString(body: Record<string, unknown>, key: string): string {
  const v = body[key]
  if (typeof v !== 'string' || v.trim() === '') throw new HttpError(400, `Field "${key}" wajib diisi`)
  return v.trim()
}

function normalizeUsername(raw: string): string {
  const u = raw.trim().toLowerCase()
  if (!USERNAME_RE.test(u)) {
    throw new HttpError(400, 'Username 3–32 karakter: huruf kecil, angka, titik, minus, garis bawah')
  }
  return u
}

function validatePassword(pw: string) {
  if (pw.length < 6) throw new HttpError(400, 'Password minimal 6 karakter')
}

async function getMember(admin: SupabaseClient, memberId: string) {
  const { data, error } = await admin
    .from('members')
    .select('id, auth_user_id, username, is_active')
    .eq('id', memberId)
    .maybeSingle()
  if (error) throw new HttpError(500, error.message)
  if (!data) throw new HttpError(404, 'Anggota tidak ditemukan')
  return data as { id: string; auth_user_id: string | null; username: string; is_active: boolean }
}

function requireAuthUser(member: { auth_user_id: string | null }): string {
  if (!member.auth_user_id) throw new HttpError(400, 'Anggota ini belum punya akun login')
  return member.auth_user_id
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const publishableKey =
      Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY')!
    const secretKey =
      Deno.env.get('SUPABASE_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) throw new HttpError(401, 'Tidak terautentikasi')

    // Client scoped to the caller: RLS + is_admin() evaluate as them.
    const caller = createClient(url, publishableKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: userData, error: userErr } = await caller.auth.getUser(
      authHeader.replace('Bearer ', ''),
    )
    if (userErr || !userData.user) throw new HttpError(401, 'Sesi tidak valid')

    const { data: isSuperAdmin, error: adminErr } = await caller.rpc('is_super_admin')
    if (adminErr) throw new HttpError(500, adminErr.message)
    if (!isSuperAdmin) throw new HttpError(403, 'Hanya Super Admin yang boleh mengelola akun')

    const admin = createClient(url, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>
    const action = body.action

    switch (action) {
      case 'create': {
        const username = normalizeUsername(requireString(body, 'username'))
        const password = requireString(body, 'password')
        validatePassword(password)
        const fullName = requireString(body, 'full_name')
        const position = (body.position ?? 'anggota') as string
        if (!POSITIONS.includes(position as (typeof POSITIONS)[number])) {
          throw new HttpError(400, 'Jabatan tidak valid')
        }
        const role = (body.role ?? 'anggota') as string
        if (!CREATABLE_ROLES.includes(role as (typeof CREATABLE_ROLES)[number])) {
          throw new HttpError(400, 'Role tidak valid (hanya admin atau anggota)')
        }
        const gender = body.gender ?? null
        if (gender !== null && !GENDERS.includes(gender as (typeof GENDERS)[number])) {
          throw new HttpError(400, 'Jenis kelamin tidak valid')
        }
        const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : null

        const { data: taken } = await admin
          .from('members')
          .select('id')
          .eq('username', username)
          .maybeSingle()
        if (taken) throw new HttpError(409, 'Username sudah dipakai')

        const { data: created, error: createErr } = await admin.auth.admin.createUser({
          email: toEmail(username),
          password,
          email_confirm: true,
          user_metadata: { username, full_name: fullName },
        })
        if (createErr) throw new HttpError(400, createErr.message)

        const { data: member, error: insErr } = await admin
          .from('members')
          .insert({
            auth_user_id: created.user.id,
            username,
            full_name: fullName,
            phone,
            gender,
            position,
            role,
          })
          .select()
          .single()
        if (insErr) {
          // Roll back the auth user so we never leave an orphan account.
          await admin.auth.admin.deleteUser(created.user.id)
          throw new HttpError(400, insErr.message)
        }
        return json({ member }, 201)
      }

      case 'reset_password': {
        const member = await getMember(admin, requireString(body, 'member_id'))
        const password = requireString(body, 'password')
        validatePassword(password)
        const { error } = await admin.auth.admin.updateUserById(requireAuthUser(member), {
          password,
        })
        if (error) throw new HttpError(400, error.message)
        return json({ ok: true })
      }

      case 'deactivate': {
        const member = await getMember(admin, requireString(body, 'member_id'))
        if (member.auth_user_id === userData.user.id) {
          throw new HttpError(400, 'Tidak bisa menonaktifkan akun sendiri')
        }
        const inactiveAt =
          typeof body.inactive_at === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.inactive_at)
            ? body.inactive_at
            : todayWIB()
        if (member.auth_user_id) {
          const { error } = await admin.auth.admin.updateUserById(member.auth_user_id, {
            ban_duration: BAN_FOREVER,
          })
          if (error) throw new HttpError(400, error.message)
        }
        const { data, error } = await admin
          .from('members')
          .update({ is_active: false, inactive_at: inactiveAt })
          .eq('id', member.id)
          .select()
          .single()
        if (error) throw new HttpError(400, error.message)
        return json({ member: data })
      }

      case 'reactivate': {
        const member = await getMember(admin, requireString(body, 'member_id'))
        if (member.auth_user_id) {
          const { error } = await admin.auth.admin.updateUserById(member.auth_user_id, {
            ban_duration: 'none',
          })
          if (error) throw new HttpError(400, error.message)
        }
        const { data, error } = await admin
          .from('members')
          .update({ is_active: true, inactive_at: null })
          .eq('id', member.id)
          .select()
          .single()
        if (error) throw new HttpError(400, error.message)
        return json({ member: data })
      }

      case 'update_username': {
        const member = await getMember(admin, requireString(body, 'member_id'))
        const username = normalizeUsername(requireString(body, 'username'))
        if (username === member.username) return json({ ok: true })

        const { data: taken } = await admin
          .from('members')
          .select('id')
          .eq('username', username)
          .maybeSingle()
        if (taken) throw new HttpError(409, 'Username sudah dipakai')

        if (member.auth_user_id) {
          const { error } = await admin.auth.admin.updateUserById(member.auth_user_id, {
            email: toEmail(username),
            email_confirm: true,
          })
          if (error) throw new HttpError(400, error.message)
        }
        const { data, error } = await admin
          .from('members')
          .update({ username })
          .eq('id', member.id)
          .select()
          .single()
        if (error) {
          if (member.auth_user_id) {
            await admin.auth.admin.updateUserById(member.auth_user_id, {
              email: toEmail(member.username),
              email_confirm: true,
            })
          }
          throw new HttpError(400, error.message)
        }
        return json({ member: data })
      }

      default:
        throw new HttpError(400, `Aksi tidak dikenal: ${String(action)}`)
    }
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status)
    console.error(err)
    return json({ error: 'Terjadi kesalahan pada server' }, 500)
  }
})

