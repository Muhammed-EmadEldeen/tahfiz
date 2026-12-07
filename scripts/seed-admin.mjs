import { createClient } from '@supabase/supabase-js'
import fs from 'fs'

const envPath = new URL('../.env.local', import.meta.url)
const env = fs.readFileSync(envPath, 'utf8')
const get = (k) => env.match(new RegExp(`^${k}=(.*)$`, 'm'))?.[1]?.trim()

const url = get('VITE_SUPABASE_URL')
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || get('VITE_SUPABASE_SECRET_KEY')
const email = process.env.ADMIN_EMAIL || 'admin@tahfiz.app'
const password = process.env.ADMIN_PASSWORD || 'Admin@12345'
const fullName = process.env.ADMIN_FULL_NAME || 'Admin'

if (!url || !serviceKey) throw new Error('Missing VITE_SUPABASE_URL or service key')

const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })

const { data: list, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 })
if (listErr) throw listErr
const existing = list.users.find((u) => (u.email || '').toLowerCase() === email.toLowerCase())

let userId
if (existing) {
  userId = existing.id
  const { error } = await admin.auth.admin.updateUserById(userId, { password, email_confirm: true, user_metadata: { full_name: fullName } })
  if (error) throw error
  console.log('Updated existing auth user')
} else {
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } })
  if (error) throw error
  userId = data.user.id
  console.log('Created auth user')
}

const { error: profileErr } = await admin.from('profiles').upsert({ id: userId, full_name: fullName, role: 'admin' }, { onConflict: 'id' })
if (profileErr) {
  console.error('Auth user is ready, but profile upsert failed (run supabase/seed_admin.sql in SQL Editor):', profileErr.message)
  process.exit(1)
}

console.log(`Admin ready: ${email}`)
