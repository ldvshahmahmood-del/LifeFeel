import { beforeEach, describe, expect, it } from 'vitest'
import { repository } from '../repositories'
import { login, logout, restoreSession, AuthError, _resetFailures } from './auth/authService'
import { buildAttempt, checkAnswer, POINTS_PER_CORRECT } from './activities/scoring'
import { completeActivity } from './activities/activityService'
import { evaluateRewards } from './rewards/rewardService'
import { getStudentProgress, summarise } from './progress/progressService'
import { activities, getActivity, CATEGORIES } from '../modules'

beforeEach(async () => {
  await repository._resetForTests()
  sessionStorage.clear()
  _resetFailures()
})

describe('authentication', () => {
  it('accepts valid student credentials and returns no secret hash', async () => {
    const u = await login('aisyah', '1111', 'student')
    expect(u.role).toBe('student')
    expect(u.secretHash).toBeUndefined()
    expect((await restoreSession()).id).toBe('u-student-1')
  })
  it('rejects wrong secret with a generic message', async () => {
    await expect(login('aisyah', '9999', 'student')).rejects.toThrow(AuthError)
    await expect(login('nobody', '1111', 'student')).rejects.toThrow('did not match')
  })
  it('rejects a student logging into the teacher portal (role check)', async () => {
    await expect(login('aisyah', '1111', 'teacher')).rejects.toThrow(AuthError)
  })
  it('logout clears the session', async () => {
    await login('aisyah', '1111', 'student')
    await logout()
    expect(await restoreSession()).toBeNull()
  })
  it('locks after repeated failures', async () => {
    for (let i = 0; i < 5; i++) await login('daniel', 'bad', 'student').catch(() => {})
    await expect(login('daniel', '2222', 'student')).rejects.toThrow('Too many')
  })
})

describe('scoring', () => {
  const act = getActivity('numeracy-count')
  it('checks answers against the key', () => {
    expect(checkAnswer(act.questions[0], '5')).toBe(true)
    expect(checkAnswer(act.questions[0], '3')).toBe(false)
  })
  it('awards 10 points per correct question and tracks first-try accuracy', () => {
    const answers = act.questions.map((q, i) => ({ questionId: q.id, tries: i === 0 ? 2 : 1 }))
    const a = buildAttempt({ studentId: 's', activity: act, answers, durationMs: 1000 })
    expect(a.score).toBe(4 * POINTS_PER_CORRECT)
    expect(a.firstTryCorrect).toBe(3)
    expect(a.synced).toBe(false)
  })
})

describe('attempt persistence, progress and rewards', () => {
  const act = getActivity('literacy-letters')
  const run = () => completeActivity({
    studentId: 'u-student-3', activity: act,
    answers: act.questions.map((q) => ({ questionId: q.id, tries: 1 })), durationMs: 5000,
  })

  it('stores the attempt and updates derived points', async () => {
    const before = (await getStudentProgress('u-student-3')).totalPoints
    await run()
    const after = await getStudentProgress('u-student-3')
    expect(after.totalPoints).toBe(before + 40)
    expect(after.attempts.some((a) => a.activityId === 'literacy-letters' && !a.isSample)).toBe(true)
  })
  it('saveAttempt is idempotent on the client id (no duplicates)', async () => {
    const a = buildAttempt({ studentId: 'u-student-3', activity: act, answers: [], durationMs: 1 })
    expect((await repository.saveAttempt(a)).duplicate).toBe(false)
    expect((await repository.saveAttempt(a)).duplicate).toBe(true)
    expect((await repository.listAttempts({ studentId: 'u-student-3' })).filter((x) => x.id === a.id)).toHaveLength(1)
  })
  it('unlocks a reward once and never duplicates it', async () => {
    const r1 = await run() // Mei Ling: 30 sample + 40 = 70 points -> silver
    expect(r1.newRewards.map((r) => r.id)).toContain('r-star-silver')
    const again = await evaluateRewards('u-student-3')
    expect(again).toEqual([])
    const owned = await repository.listStudentRewards('u-student-3')
    expect(owned.filter((o) => o.rewardId === 'r-star-silver')).toHaveLength(1)
  })
  it('summarises per-category progress', () => {
    const s = summarise([], activities)
    expect(s.byCategory).toHaveLength(CATEGORIES.length)
    expect(s.totalPoints).toBe(0)
    expect(s.level).toBe(1)
  })
  it('recommends the emotion module first for a new learner', async () => {
    await repository._resetForTests()
    const p = await getStudentProgress('u-student-2')
    expect(p.recommended[0].category).toBe('social')
  })
})

describe('module registry (QA2)', () => {
  it('discovers all six categories from manifests', () => {
    const cats = new Set(activities.map((a) => a.category))
    for (const c of CATEGORIES) expect(cats.has(c.id)).toBe(true)
  })
  it('every question has a valid answer among its options', () => {
    for (const a of activities.filter((x) => x.type === 'choice'))
      for (const q of a.questions) expect(q.options.map((o) => o.id)).toContain(q.answer)
  })
  it('emotion module only uses the five LifeFeel emotions', () => {
    const allowed = ['happy', 'sad', 'angry', 'shy', 'worried']
    for (const a of activities.filter((x) => x.moduleId === 'emotions' && x.type === 'choice'))
      for (const q of a.questions) expect(allowed).toContain(q.answer)
  })
  it('activity ids are unique', () => {
    expect(new Set(activities.map((a) => a.id)).size).toBe(activities.length)
  })
})
