// Creates the fictional demo accounts in a Supabase project. NOT run automatically.
// Usage (PowerShell):  $env:SUPABASE_URL="https://xxxx.supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="..."; node scripts/create-demo-users.mjs
// The service-role key bypasses RLS: keep it in your shell only. Never put it in .env files committed to git,
// never prefix it with VITE_ (that would ship it to every browser).
import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your shell first.'); process.exit(1) }
const admin = createClient(url, key, { auth: { persistSession: false } })

const people = [
  { username: 'teacher.nadia', role: 'teacher', name: 'Teacher Nadia', avatar: '🧑‍🏫', password: 'Teach-2026' },
  { username: 'aisyah', role: 'student', name: 'Aisyah', avatar: '🦋', password: 'ppdk-pin-1111' },
  { username: 'daniel', role: 'student', name: 'Daniel', avatar: '🐢', password: 'ppdk-pin-2222' },
  { username: 'meiling', role: 'student', name: 'Mei Ling', avatar: '🐰', password: 'ppdk-pin-3333' },
]
const ids = {}
for (const p of people) {
  const { data, error } = await admin.auth.admin.createUser({ email: `${p.username}@ppdk.example.com`, password: p.password, email_confirm: true })
  if (error) { console.error(p.username, error.message); process.exit(1) }
  ids[p.username] = data.user.id
  await admin.from('profiles').insert({ id: data.user.id, role: p.role, username: p.username, display_name: p.name, avatar: p.avatar, is_sample: true })
  await admin.from(p.role === 'teacher' ? 'teachers' : 'students').insert({ profile_id: data.user.id })
}
for (const s of ['aisyah', 'daniel', 'meiling'])
  await admin.from('teacher_students').insert({ teacher_id: ids['teacher.nadia'], student_id: ids[s] })
console.log('Demo users created.')
