import { repository } from '../../repositories'
import { summarise } from '../progress/progressService'
import { withCache } from '../../offline/cache'

const isMet = (cond, s) =>
  (cond.type === 'points' && s.totalPoints >= cond.value) ||
  (cond.type === 'activities-completed' && s.completedActivities >= cond.value)

// Grants every reward whose condition is met and which the student does not own yet.
// Returns only the NEWLY granted rewards (so the UI can celebrate each exactly once).
export async function evaluateRewards(studentId) {
  const [attempts, rewards, owned] = await Promise.all([
    repository.listAttempts({ studentId }),
    repository.listRewards(),
    repository.listStudentRewards(studentId),
  ])
  const s = summarise(attempts)
  const have = new Set(owned.map((o) => o.rewardId))
  const fresh = []
  for (const r of rewards) {
    if (have.has(r.id) || !isMet(r.condition, s)) continue
    if (await repository.grantReward(studentId, r.id)) fresh.push(r) // repo enforces uniqueness
  }
  return fresh
}

export async function getStudentRewards(studentId) {
  const [rewards, owned] = await Promise.all([
    withCache('rewards:catalogue', () => repository.listRewards()),
    withCache(`rewards:owned:${studentId}`, () => repository.listStudentRewards(studentId)),
  ])
  const at = new Map(owned.map((o) => [o.rewardId, o.awardedAt]))
  return rewards.map((r) => ({ ...r, unlocked: at.has(r.id), awardedAt: at.get(r.id) ?? null }))
}
