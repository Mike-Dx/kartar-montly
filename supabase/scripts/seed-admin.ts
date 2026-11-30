/**
 * Creates the first admin (Ketua): an Auth user + its `members` row.
 *
 *   npm run seed:admin
 *
 * Reads (from env or .env.seed):
 *   SUPABASE_URL               default http://127.0.0.1:54321
 *   SUPABASE_SERVICE_ROLE_KEY  required (see `npx supabase status`)
 *   ADMIN_USERNAME             default "ketua"
 *   ADMIN_PASSWORD             default "ketua123" (change it after first login!)
 *   ADMIN_FULL_NAME            default "Ketua"
 *
 * Idempotent: re-running reuses the existing auth user / member row.
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321'
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const username = (process.env.ADMIN_USERNAME ?? 'ketua').toLowerCase()
const password = process.env.ADMIN_PASSWORD ?? 'ketua123'
const fullName = process.env.ADMIN_FULL_NAME ?? 'Ketua'
const email = `${username}@kartar.local`

if (!serviceKey) {
  console.error('SUPABASE_SERVICE_ROLE_KEY belum diisi (lihat `npx supabase status`).')
  process.exit(1)
}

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
        position: 'ketua',
        role: 'super_admin',
        is_active: true,
        inactive_at: null,
      })
      .eq('id', existing.id)
    if (error) throw error
    console.log(`Member "${username}" diperbarui sebagai Ketua (Super Admin).`)
  } else {
    const { error } = await admin.from('members').insert({
      auth_user_id: user.id,
      username,
      full_name: fullName,
      position: 'ketua',
      role: 'super_admin',
    })
    if (error) throw error
    console.log(`Member "${username}" dibuat sebagai Ketua (Super Admin).`)
  }

  console.log(`\nLogin dengan username "${username}" dan password "${password}".`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

