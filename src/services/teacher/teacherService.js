import { repository } from '../../repositories'
import { summarise } from '../progress/progressService'
import { evaluateRewards } from '../rewards/rewardService'
import { accuracyOf } from '../reports/reportService'

export class PermissionError extends Error {}

// Trusted-side rule (mirrored by RLS in Supabase mode): a teacher may only touch assigned students.
async function assertTeacher(teacherId) {
  const u = await repository.getUser(teacherId)
  if (!u || u.role !== 'teacher') throw new PermissionError('Teacher access only.')
}
async function assertAssigned(teacherId, studentId) {
  await assertTeacher(teacherId)
  const mine = await repository.listTeacherStudents(teacherId)
  if (!mine.some((s) => s.id === studentId)) throw new PermissionError('This student is not in your class.')
}

export async function listMyStudents(teacherId) {
  await assertTeacher(teacherId)
  return repository.listTeacherStudents(teacherId)
}

export async function loadClassData(teacherId) {
  const students = await listMyStudents(teacherId)
  const ids = new Set(students.map((s) => s.id))
  const attempts = (await repository.listAttempts()).filter((a) => ids.has(a.studentId))
  return { students, attempts }
}

export async function getStudentDetail(teacherId, studentId) {
  await assertAssigned(teacherId, studentId)
  const [student, attempts, rewards, owned, assignments] = await Promise.all([
    repository.getUser(studentId), repository.listAttempts({ studentId }), repository.listRewards(),
    repository.listStudentRewards(studentId), repository.listAssignments({ studentId }),
  ])
  const have = new Map(owned.map((o) => [o.rewardId, o]))
  return {
    student, attempts, assignments, accuracy: accuracyOf(attempts), ...summarise(attempts),
    rewardHistory: owned.map((o) => ({ ...o, reward: rewards.find((r) => r.id === o.rewardId) })).sort((a, b) => b.awardedAt.localeCompare(a.awardedAt)),
    rewards: rewards.map((r) => ({ ...r, owned: have.has(r.id) })),
  }
}

export async function assignActivity(teacherId, studentId, activityId, note = '') {
  await assertAssigned(teacherId, studentId)
  note = String(note).slice(0, 200)
  return repository.addAssignment({ id: crypto.randomUUID(), teacherId, studentId, activityId, note, createdAt: new Date().toISOString() })
}

export async function unassignActivity(teacherId, assignment) {
  await assertAssigned(teacherId, assignment.studentId)
  return repository.removeAssignment(assignment.id)
}

export async function saveRewardDefinition(teacherId, input) {
  await assertTeacher(teacherId)
  const title = String(input.title ?? '').trim()
  const value = Number(input.value)
  if (!title || title.length > 40) throw new Error('Please give the reward a short title.')
  if (!Number.isInteger(value) || value < 1 || value > 10000) throw new Error('Points must be a whole number from 1 to 10000.')
  const reward = {
    id: input.id ?? `r-${crypto.randomUUID().slice(0, 8)}`, title, icon: input.icon || '🏅',
    description: String(input.description ?? '').slice(0, 120), condition: { type: 'points', value },
  }
  await repository.saveReward(reward)
  return reward
}

// Manual grant by teacher; duplicate-safe via the repository's uniqueness rule.
export async function grantRewardManually(teacherId, studentId, rewardId) {
  await assertAssigned(teacherId, studentId)
  return repository.grantReward(studentId, rewardId)
}

// After a new reward is defined, existing students who already qualify receive it once.
export async function reevaluateClassRewards(teacherId) {
  const students = await listMyStudents(teacherId)
  let granted = 0
  for (const s of students) granted += (await evaluateRewards(s.id)).length
  return granted
}
