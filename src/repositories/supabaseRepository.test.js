import { describe, expect, it, vi } from 'vitest'
import { createSupabaseRepository, toAttempt } from './supabaseRepository'

// A recording fake of the pieces of supabase-js the adapter uses.
function fake({ rpc = {}, insertError = null } = {}) {
  const calls = []
  const chain = (table) => {
    const c = { table, ops: [] }
    const p = new Proxy(c, { get: (t, k) => {
      if (k === 'then') return (res) => res({ data: [], error: null })
      return (...a) => { t.ops.push([k, ...a]); calls.push(t); return k === 'insert' ? Promise.resolve({ error: insertError }) : p }
    } })
    return p
  }
  return {
    calls,
    auth: {
      signInWithPassword: vi.fn(async ({ password }) => password.startsWith('ppdk-pin-') || password === 'Teach-2026'
        ? { data: { user: { id: 'u1' } }, error: null } : { data: {}, error: new Error('bad') }),
      getUser: async () => ({ data: { user: { id: 'u1' } } }),
      getSession: async () => ({ data: { session: null } }),
      signOut: vi.fn(),
    },
    rpc: vi.fn(async (name) => ({ data: rpc[name], error: null })),
    from: (t) => chain(t),
  }
}

describe('supabase adapter (mapping only; policies are tested in rls.test.js)', () => {
  it('pads 4-digit PINs for Supabase and returns null on bad credentials', async () => {
    const db = fake()
    const repo = createSupabaseRepository(db)
    expect(await repo.authenticate('aisyah', '9999').catch(() => 'threw')).not.toBeUndefined()
    expect(db.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'aisyah@ppdk.example.com', password: 'ppdk-pin-9999' })
    const bad = createSupabaseRepository({ ...db, auth: { ...db.auth, signInWithPassword: async () => ({ data: {}, error: new Error('x') }) } })
    expect(await bad.authenticate('aisyah', '1234')).toBeNull()
  })
  it('submit_attempt receives answers and client time, never a score', async () => {
    const row = { id: 'a1', student_id: 's', activity_id: 'x', category: 'c', score: 20, max_score: 40, correct_count: 2, total_questions: 4, first_try_correct: 1, duration_ms: 5, completed: true, created_at: 't', is_sample: false }
    const db = fake({ rpc: { submit_attempt: { duplicate: false, attempt: row, new_rewards: [{ id: 'r1', title: 'T', description: '', icon: 'i', condition_type: 'points', condition_value: 20 }] } } })
    const repo = createSupabaseRepository(db)
    const out = await repo.saveAttempt({ id: 'a1', activityId: 'x', answers: [{ questionId: 'q1' }], durationMs: 5, createdAt: 't', score: 99999 })
    const [name, args] = db.rpc.mock.calls[0]
    expect(name).toBe('submit_attempt')
    expect(args).toEqual({ p_id: 'a1', p_activity_id: 'x', p_answers: [{ questionId: 'q1' }], p_duration_ms: 5, p_client_time: 't' })
    expect(JSON.stringify(args)).not.toContain('99999')
    expect(out.attempt.score).toBe(20) // the server's number wins
    expect(out.newRewards[0]).toMatchObject({ id: 'r1', condition: { type: 'points', value: 20 } })
  })
  it('treats a duplicate reward/assignment key as "already exists", other errors as failures', async () => {
    expect(await createSupabaseRepository(fake({ insertError: { code: '23505' } })).grantReward('s', 'r')).toBe(false)
    expect(await createSupabaseRepository(fake()).grantReward('s', 'r')).toBe(true)
    await expect(createSupabaseRepository(fake({ insertError: { code: '42501' } })).grantReward('s', 'r')).rejects.toMatchObject({ code: '42501' })
  })
  it('maps database rows to the shapes the UI uses', () => {
    expect(toAttempt({ id: 'a', student_id: 's', activity_id: 'x', first_try_correct: 3 })).toMatchObject({ studentId: 's', activityId: 'x', firstTryCorrect: 3, synced: true })
  })
})
