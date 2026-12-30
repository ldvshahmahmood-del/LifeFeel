import { repository } from '../../repositories'
import { activities, CATEGORIES } from '../../modules'
import { outbox } from '../../offline/outbox'
import { withCache } from '../../offline/cache'

export const POINTS_PER_LEVEL = 50

// Points are DERIVED from stored attempts; there is no editable balance (students cannot tamper with it).
export function summarise(attempts, allActivities = activities) {
  const totalPoints = attempts.reduce((s, a) => s + a.score, 0)
  const doneIds = new Set(attempts.filter((a) => a.completed).map((a) => a.activityId))
  const byCategory = CATEGORIES.map((c) => {
    const inCat = allActivities.filter((a) => a.category === c.id)
    const catAttempts = attempts.filter((a) => a.category === c.id)
    const asked = catAttempts.reduce((s, a) => s + a.totalQuestions, 0)
    const firstTry = catAttempts.reduce((s, a) => s + a.firstTryCorrect, 0)
    return {
      category: c.id,
      total: inCat.length,
      completed: inCat.filter((a) => doneIds.has(a.id)).length,
      accuracy: asked ? Math.round((firstTry / asked) * 100) : null,
    }
  })
  return {
    totalPoints,
    level: Math.floor(totalPoints / POINTS_PER_LEVEL) + 1,
    levelProgress: totalPoints % POINTS_PER_LEVEL,
    completedActivities: doneIds.size,
    totalActivities: allActivities.length,
    byCategory,
  }
}

// Recommend unfinished activities; the emotion module (flagship) comes first.
// Teacher-assigned activities (not yet done) always come first and carry assigned: true.
export function recommend(attempts, allActivities = activities, limit = 3, assignedIds = []) {
  const done = new Set(attempts.map((a) => a.activityId))
  const rank = (a) => (assignedIds.includes(a.id) ? 0 : a.category === 'social' ? 1 : 2)
  return allActivities.filter((a) => !done.has(a.id)).sort((a, b) => rank(a) - rank(b)).slice(0, limit)
    .map((a) => ({ ...a, assigned: assignedIds.includes(a.id) }))
}

// A student's attempts = what the server knows + results still waiting in the outbox (deduplicated by id),
// so points and progress update instantly even while offline.
export async function getStudentAttempts(studentId) {
  const known = await withCache(`attempts:${studentId}`, () => repository.listAttempts({ studentId }))
  const byId = new Map(known.map((a) => [a.id, a]))
  for (const item of await outbox.forStudent(studentId)) if (!byId.has(item.id)) byId.set(item.id, { ...item.attempt, synced: false })
  return [...byId.values()]
}

export async function getStudentProgress(studentId) {
  const [attempts, assignments] = await Promise.all([
    getStudentAttempts(studentId),
    withCache(`assignments:${studentId}`, () => repository.listAssignments({ studentId })),
  ])
  return { attempts, ...summarise(attempts), recommended: recommend(attempts, activities, 3, assignments.map((a) => a.activityId)) }
}
