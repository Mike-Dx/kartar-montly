/**
 * Creates the first Super Admin: an Auth user + its `members` row.
 *
 *   npm run seed:admin
 *
 * Reads (from env or .env.seed):
 *   SUPABASE_TARGET                  "local" (default) or "cloud"
 *   SUPABASE_LOCAL_URL               default http://127.0.0.1:54321
 *   SUPABASE_LOCAL_SERVICE_ROLE_KEY  required for local (see `npx supabase status -o env`)
 *   SUPABASE_CLOUD_URL               required for cloud
 *   SUPABASE_CLOUD_SERVICE_ROLE_KEY  required for cloud
 *   (Fallback: SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY)
 *   ADMIN_USERNAME                   default "admin"
 *   ADMIN_PASSWORD                   default "admin123" (change it after first login!)
 *   ADMIN_FULL_NAME                  default "Admin"
 *
 * Idempotent: re-running reuses the existing auth user / member row.
 */
import { createClient } from '@supabase/supabase-js'

const rawTarget = process.env.SUPABASE_TARGET?.trim().toLowerCase()
if (rawTarget && rawTarget !== 'local' && rawTarget !== 'cloud') {
  console.error(
    `SUPABASE_TARGET="${process.env.SUPABASE_TARGET}" tidak valid. Gunakan "local" atau "cloud".`,
  )
  process.exit(1)
}
const target = rawTarget === 'cloud' ? 'cloud' : 'local'

const url =
  target === 'cloud'
    ? process.env.SUPABASE_CLOUD_URL?.trim() || process.env.SUPABASE_URL?.trim()
    : process.env.SUPABASE_LOCAL_URL?.trim() ||
      process.env.SUPABASE_URL?.trim() ||
      'http://127.0.0.1:54321'

const serviceKey =
  target === 'cloud'
    ? process.env.SUPABASE_CLOUD_SERVICE_ROLE_KEY?.trim() ||
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    : process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY?.trim() ||
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()

const username = (process.env.ADMIN_USERNAME ?? 'admin').toLowerCase()
const password = process.env.ADMIN_PASSWORD ?? 'admin123'
const fullName = process.env.ADMIN_FULL_NAME ?? 'Admin'
const email = `${username}@kartar.local`

if (!url) {
  console.error(
    `SUPABASE_${target.toUpperCase()}_URL (atau SUPABASE_URL) belum diisi untuk target "${target}".`,
  )
  process.exit(1)
}

if (!serviceKey) {
  console.error(
    `SUPABASE_${target.toUpperCase()}_SERVICE_ROLE_KEY (atau SUPABASE_SERVICE_ROLE_KEY) belum diisi untuk target "${target}".`,
  )
  process.exit(1)
}

console.log(`Target Supabase: ${target} (${url})`)

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function findUserByEmail(target: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
    if (error) throw error
    const found = data.users.find((u) => u.email === target)
    if (found) return found
    if (data.users.length < 200) return null
  }
}

async function main() {
  let user = await findUserByEmail(email)
  if (user) {
    console.log(`Auth user ${email} sudah ada (${user.id}).`)
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username, full_name: fullName },
    })
    if (error) throw error
    user = data.user
    console.log(`Auth user ${email} dibuat (${user.id}).`)
  }

  const { data: existing, error: selErr } = await admin
    .from('members')
    .select('id')
    .eq('username', username)
    .maybeSingle()
  if (selErr) throw selErr

  if (existing) {
    const { error } = await admin
      .from('members')
      .update({
        auth_user_id: user.id,
        full_name: fullName,
        role: 'super_admin',
        is_active: true,
        inactive_at: null,
      })
      .eq('id', existing.id)
    if (error) throw error
    console.log(`Member "${username}" diperbarui sebagai Super Admin.`)
  } else {
    const { error } = await admin.from('members').insert({
      auth_user_id: user.id,
      username,
      full_name: fullName,
      position: 'anggota',
      role: 'super_admin',
    })
    if (error) throw error
    console.log(`Member "${username}" dibuat sebagai Super Admin.`)
  }

  console.log(`\nLogin dengan username "${username}" dan password "${password}".`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

