// Pure report logic: filtering, aggregation, CSV. No UI, no storage (easy to test).
export const accuracyOf = (attempts) => {
  const asked = attempts.reduce((s, a) => s + a.totalQuestions, 0)
  const first = attempts.reduce((s, a) => s + a.firstTryCorrect, 0)
  return asked ? Math.round((first / asked) * 100) : null
}

export function filterAttempts(attempts, { studentId, category, from, to, includeSample = true } = {}) {
  const fromT = from ? new Date(from + 'T00:00:00Z').getTime() : -Infinity
  const toT = to ? new Date(to + 'T23:59:59Z').getTime() : Infinity
  return attempts.filter((a) => {
    const t = new Date(a.createdAt).getTime()
    return (!studentId || a.studentId === studentId) && (!category || a.category === category) &&
      t >= fromT && t <= toT && (includeSample || !a.isSample)
  })
}

export function pointsByDay(attempts) {
  const m = new Map()
  for (const a of attempts) {
    const d = a.createdAt.slice(0, 10)
    m.set(d, (m.get(d) ?? 0) + a.score)
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, points]) => ({ date, points }))
}

export function accuracyByCategory(attempts, categories) {
  return categories.map((c) => {
    const rows = attempts.filter((a) => a.category === c.id)
    return { category: c.id, title: c.title, accuracy: accuracyOf(rows), attempts: rows.length }
  })
}

export function completionByActivity(attempts, activities, studentIds) {
  return activities.map((act) => {
    const rows = attempts.filter((a) => a.activityId === act.id && studentIds.includes(a.studentId))
    const done = new Set(rows.map((r) => r.studentId)).size
    return { activityId: act.id, title: act.title, category: act.category, completed: done, of: studentIds.length,
      rate: studentIds.length ? Math.round((done / studentIds.length) * 100) : 0, accuracy: accuracyOf(rows) }
  })
}

const DAY = 86_400_000
export function attentionList(students, attempts, now = new Date()) {
  return students.flatMap((s) => {
    const mine = attempts.filter((a) => a.studentId === s.id)
    const last = mine.reduce((m, a) => Math.max(m, new Date(a.createdAt).getTime()), 0)
    const acc = accuracyOf(mine)
    const reasons = []
    if (!mine.length) reasons.push('No activity recorded yet')
    else if (now - last > 7 * DAY) reasons.push('No activity in the last 7 days')
    if (acc !== null && acc < 60) reasons.push(`First-try accuracy is ${acc}%`)
    return reasons.length ? [{ student: s, reasons }] : []
  })
}

export function dashboardStats(students, attempts, now = new Date()) {
  const active = new Set(attempts.filter((a) => now - new Date(a.createdAt) <= 7 * DAY).map((a) => a.studentId))
  return {
    totalStudents: students.length,
    activeStudents: students.filter((s) => active.has(s.id)).length,
    completedActivities: attempts.filter((a) => a.completed).length,
    averageAccuracy: accuracyOf(attempts),
  }
}

// CSV with formula-injection protection (cells starting = + - @ are prefixed with ').
const cell = (v) => {
  let s = String(v ?? '')
  if (/^[=+\-@]/.test(s)) s = "'" + s
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export function toCSV(rows) {
  const head = ['Date', 'Student', 'Activity', 'Category', 'Score', 'Max score', 'First-try correct', 'Questions', 'Seconds', 'Data type']
  const lines = rows.map((r) => [r.date, r.student, r.activity, r.category, r.score, r.maxScore, r.firstTry, r.questions, r.seconds, r.sample ? 'Sample' : 'Recorded'])
  return [head, ...lines].map((l) => l.map(cell).join(',')).join('\r\n')
}

export function reportRows(attempts, students, activities) {
  const name = new Map(students.map((s) => [s.id, s.displayName]))
  const title = new Map(activities.map((a) => [a.id, a.title]))
  return [...attempts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((a) => ({
    date: a.createdAt.slice(0, 10), student: name.get(a.studentId) ?? a.studentId, activity: title.get(a.activityId) ?? a.activityId,
    category: a.category, score: a.score, maxScore: a.maxScore, firstTry: a.firstTryCorrect, questions: a.totalQuestions,
    seconds: Math.round(a.durationMs / 1000), sample: a.isSample,
  }))
}
