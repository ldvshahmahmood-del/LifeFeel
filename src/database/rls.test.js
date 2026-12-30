// @vitest-environment node
// Runs the REAL migrations in an in-process PostgreSQL (PGlite) and attacks the access rules.
// A tiny stand-in for Supabase's `auth` schema is created first; everything else is the shipped SQL.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildContentSql } from '../../scripts/contentSql.js'
import { modules } from '../modules'

const dir = join(process.cwd(), 'supabase', 'migrations')
const T1 = '00000000-0000-4000-8000-000000000001' // teacher of Aisyah & Daniel
const T2 = '00000000-0000-4000-8000-000000000002' // teacher of nobody we test
const S1 = '00000000-0000-4000-8000-0000000000a1' // Aisyah
const S2 = '00000000-0000-4000-8000-0000000000a2' // Daniel
const S3 = '00000000-0000-4000-8000-0000000000a3' // not in T1's class
const uuid = (n) => `11111111-1111-4111-8111-${String(n).padStart(12, '0')}`

let db
async function as(user, fn) {
  await db.exec(`set role ${user ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${user ?? ''}', false)`)
  try { return await fn() } finally { await db.exec('reset role') }
}
const q = (sql, params) => db.query(sql, params).then((r) => r.rows)

const correctAnswers = (activityId) =>
  modules.flatMap((m) => m.activities).find((a) => a.id === activityId).questions.map((x) => ({ questionId: x.id, selectedOptionId: x.answer, tries: 1 }))

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;`)
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(join(dir, f), 'utf8'))
  await db.exec(`
    insert into auth.users (id) values ('${T1}'),('${T2}'),('${S1}'),('${S2}'),('${S3}');
    insert into profiles (id, role, username, display_name) values
      ('${T1}','teacher','teacher.one','Teacher One'), ('${T2}','teacher','teacher.two','Teacher Two'),
      ('${S1}','student','aisyah','Aisyah'), ('${S2}','student','daniel','Daniel'), ('${S3}','student','meiling','Mei Ling');
    insert into teachers (profile_id) values ('${T1}'),('${T2}');
    insert into students (profile_id) values ('${S1}'),('${S2}'),('${S3}');
    insert into teacher_students values ('${T1}','${S1}'),('${T1}','${S2}'),('${T2}','${S3}');`)
}, 60_000)

describe('migrations', () => {
  it('generated content SQL is in sync with the module manifests', () => {
    // Compare ignoring line endings: Git on Windows (core.autocrlf) checks files out with CRLF.
    const lf = (s) => s.replace(/\r\n/g, '\n')
    expect(lf(readFileSync(join(dir, '0004_content.sql'), 'utf8'))).toBe(lf(buildContentSql(modules)))
  })
  it('loads every activity, question and exactly one correct option per question', async () => {
    const [{ n }] = await q('select count(*)::int n from activities')
    expect(n).toBe(modules.flatMap((m) => m.activities).length)
    const bad = await q(`select q.id from questions q left join answer_options o on o.question_id=q.id and o.is_correct group by q.id having count(o.id) <> 1`)
    expect(bad).toEqual([])
  })
})

describe('submit_attempt (trusted scoring)', () => {
  it('scores from the stored answer key, not from the client', async () => {
    const r = await as(S1, () => q(`select submit_attempt($1, 'numeracy-count', $2::jsonb, 4000) r`, [uuid(1), JSON.stringify(correctAnswers('numeracy-count'))]))
    expect(r[0].r.attempt.score).toBe(40)
    expect(r[0].r.attempt.first_try_correct).toBe(4)
    expect(r[0].r.new_rewards.map((x) => x.id)).toContain('r-star-bronze')
  })
  it('does not credit a wrong selected option or a forged question id', async () => {
    const answers = [
      { questionId: 'q1', selectedOptionId: '3', tries: 1 },   // wrong (answer is 5)
      { questionId: 'q2', selectedOptionId: '2', tries: 2 },   // right, second try
      { questionId: 'q999', selectedOptionId: '1', tries: 1 }, // does not exist
    ]
    const r = await as(S1, () => q(`select submit_attempt($1, 'numeracy-count', $2::jsonb, 1000) r`, [uuid(2), JSON.stringify(answers)]))
    expect(r[0].r.attempt).toMatchObject({ score: 10, correct_count: 1, first_try_correct: 0, max_score: 40 })
  })
  it('is idempotent: replaying the same attempt id creates no duplicate and no extra rewards', async () => {
    const args = [uuid(3), JSON.stringify(correctAnswers('literacy-letters'))]
    await as(S2, () => q(`select submit_attempt($1, 'literacy-letters', $2::jsonb, 1000)`, args))
    const again = await as(S2, () => q(`select submit_attempt($1, 'literacy-letters', $2::jsonb, 1000) r`, args))
    expect(again[0].r.duplicate).toBe(true)
    expect(again[0].r.new_rewards).toEqual([])
    expect((await q(`select count(*)::int n from attempts where id = $1`, [uuid(3)]))[0].n).toBe(1)
  })
  it('awards each reward once even across many attempts', async () => {
    for (let i = 10; i < 16; i++) await as(S1, () => q(`select submit_attempt($1, 'literacy-letters', $2::jsonb, 1000)`, [uuid(i), JSON.stringify(correctAnswers('literacy-letters'))]))
    const rows = await q(`select reward_id, count(*)::int n from student_rewards where student_id = $1 group by reward_id`, [S1])
    expect(rows.every((r) => r.n === 1)).toBe(true)
    expect(rows.map((r) => r.reward_id)).toEqual(expect.arrayContaining(['r-star-bronze', 'r-star-silver', 'r-star-gold']))
  })
  it('clamps absurd client timestamps and durations', async () => {
    const r = await as(S2, () => q(`select submit_attempt($1, 'literacy-letters', '[]'::jsonb, 99999999, '2001-01-01') r`, [uuid(30)]))
    expect(r[0].r.attempt.duration_ms).toBe(3600000)
    expect(new Date(r[0].r.attempt.created_at).getFullYear()).toBeGreaterThan(2020)
  })
  it('rejects teachers, anonymous callers and attempt-id theft', async () => {
    await expect(as(T1, () => q(`select submit_attempt($1, 'numeracy-count', '[]'::jsonb, 1)`, [uuid(40)]))).rejects.toThrow(/students/i)
    await expect(as(null, () => q(`select submit_attempt($1, 'numeracy-count', '[]'::jsonb, 1)`, [uuid(41)]))).rejects.toThrow(/permission denied/i)
    await expect(as(S2, () => q(`select submit_attempt($1, 'numeracy-count', '[]'::jsonb, 1)`, [uuid(1)]))).rejects.toThrow(/someone else/i)
  })
})

describe('row level security', () => {
  it('a student reads only their own attempts', async () => {
    const rows = await as(S1, () => q('select distinct student_id from attempts'))
    expect(rows.map((r) => r.student_id)).toEqual([S1])
  })
  it('a teacher reads only the attempts of their own students', async () => {
    const t1 = await as(T1, () => q('select distinct student_id from attempts order by 1'))
    expect(t1.map((r) => r.student_id).sort()).toEqual([S1, S2])
    await as(S3, () => q(`select submit_attempt($1, 'numeracy-count', '[]'::jsonb, 1)`, [uuid(50)]))
    expect((await as(T1, () => q('select 1 from attempts where student_id = $1', [S3]))).length).toBe(0)
    expect((await as(T2, () => q('select 1 from attempts where student_id = $1', [S3]))).length).toBe(1)
  })
  it('students cannot insert, edit or delete attempts, progress or rewards directly', async () => {
    await expect(as(S1, () => q(`insert into attempts (id, student_id, activity_id, category, score, max_score, correct_count, total_questions, first_try_correct, duration_ms, created_at) values ($1, $2, 'numeracy-count', 'numeracy', 9999, 9999, 0, 0, 0, 1, now())`, [uuid(60), S1]))).rejects.toThrow(/permission denied/i)
    await expect(as(S1, () => q(`update attempts set score = 9999`))).rejects.toThrow(/permission denied/i)
    await expect(as(S1, () => q(`update student_progress set best_score = 9999`))).rejects.toThrow(/permission denied/i)
    await expect(as(S1, () => q(`insert into student_rewards (student_id, reward_id) values ($1, 'r-explorer')`, [S2]))).rejects.toThrow(/permission denied|row-level security/i)
  })
  it('students cannot read the answer key', async () => {
    await expect(as(S1, () => q('select is_correct from answer_options'))).rejects.toThrow(/permission denied/i)
    await expect(as(S1, () => q('select * from answer_options'))).rejects.toThrow(/permission denied/i)
    expect((await as(S1, () => q('select id, label from answer_options limit 1'))).length).toBe(1)
  })
  it('a student cannot promote themselves or read other profiles', async () => {
    await expect(as(S1, () => q(`update profiles set role = 'teacher' where id = $1`, [S1]))).rejects.toThrow(/permission denied/i)
    expect((await as(S1, () => q('select id from profiles'))).map((r) => r.id)).toEqual([S1])
    await expect(as(S1, () => q(`insert into teacher_students values ($1, $2)`, [T1, S1]))).rejects.toThrow(/permission denied/i)
  })
  it('anonymous users can only call the login picker, not read tables', async () => {
    expect((await as(null, () => q('select * from list_login_students()'))).length).toBe(3)
    await expect(as(null, () => q('select * from profiles'))).rejects.toThrow(/permission denied/i)
    await expect(as(null, () => q('select * from attempts'))).rejects.toThrow(/permission denied/i)
  })
  it('only the right teacher can award a reward or assign an activity', async () => {
    await as(T1, () => q(`insert into student_rewards (student_id, reward_id, awarded_by) values ($1, 'r-explorer', $2)`, [S2, T1]))
    await expect(as(T1, () => q(`insert into student_rewards (student_id, reward_id, awarded_by) values ($1, 'r-explorer', $2)`, [S2, T1]))).rejects.toThrow(/duplicate key/i)
    await expect(as(T1, () => q(`insert into student_rewards (student_id, reward_id, awarded_by) values ($1, 'r-explorer', $2)`, [S3, T1]))).rejects.toThrow(/row-level security/i)
    await as(T1, () => q(`insert into assignments (teacher_id, student_id, activity_id, note) values ($1, $2, 'cognitive-shapes', 'hi')`, [T1, S1]))
    await expect(as(T1, () => q(`insert into assignments (teacher_id, student_id, activity_id) values ($1, $2, 'cognitive-shapes')`, [T1, S3]))).rejects.toThrow()
    await expect(as(S1, () => q(`insert into assignments (teacher_id, student_id, activity_id) values ($1, $2, 'cognitive-odd')`, [T1, S1]))).rejects.toThrow(/permission denied|row-level security/i)
    expect((await as(S1, () => q('select note from assignments'))).map((r) => r.note)).toEqual(['hi'])
  })
  it('teachers manage only their own rewards; students cannot create any', async () => {
    await as(T1, () => q(`insert into rewards (id, title, condition_type, condition_value, created_by) values ('r-t1', 'Mine', 'points', 5, $1)`, [T1]))
    await expect(as(S1, () => q(`insert into rewards (id, title, condition_type, condition_value, created_by) values ('r-s', 'Hack', 'points', 1, $1)`, [S1]))).rejects.toThrow(/permission denied|row-level security/i)
    await expect(as(T2, () => q(`insert into rewards (id, title, condition_type, condition_value, created_by) values ('r-fake', 'Fake', 'points', 1, $1)`, [T1]))).rejects.toThrow(/row-level security/i)
    await as(T2, () => q(`update rewards set title = 'Stolen' where id = 'r-t1'`))
    expect((await q(`select title from rewards where id = 'r-t1'`))[0].title).toBe('Mine')
  })
  it('accessibility preferences are private to their owner', async () => {
    await as(S1, () => q(`insert into accessibility_preferences (user_id, prefs) values ($1, '{"largeText":true}')`, [S1]))
    expect((await as(S2, () => q('select * from accessibility_preferences'))).length).toBe(0)
    await expect(as(S2, () => q(`insert into accessibility_preferences (user_id, prefs) values ($1, '{}')`, [S1]))).rejects.toThrow(/row-level security/i)
  })
  it('points are derived, not stored: the summary view matches attempts', async () => {
    const [v] = await as(S1, () => q('select total_points from student_summary'))
    const [s] = await q('select sum(score)::int n from attempts where student_id = $1', [S1])
    expect(v.total_points).toBe(s.n)
  })
})
