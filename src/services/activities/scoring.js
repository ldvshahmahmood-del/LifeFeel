// Pure scoring rules (Assignment 1 §10.3: a correct answer awards 10 points).
export const POINTS_PER_CORRECT = 10

export const checkAnswer = (question, optionId) => question.answer === optionId

// answers: [{ questionId, selectedOptionId, tries }]  tries = number of choices needed to get it right
export function buildAttempt({ studentId, activity, answers, durationMs, now = new Date() }) {
  const total = activity.questions?.length ?? 0
  const correctCount = answers.length
  const firstTryCorrect = answers.filter((a) => a.tries === 1).length
  return {
    id: crypto.randomUUID(), // client-generated => idempotent sync
    studentId,
    activityId: activity.id,
    category: activity.category,
    score: correctCount * POINTS_PER_CORRECT,
    maxScore: total * POINTS_PER_CORRECT,
    correctCount,
    totalQuestions: total,
    firstTryCorrect,
    durationMs,
    answers, // sent to the server, which re-checks them against the stored answer key
    completed: true,
    createdAt: now.toISOString(),
    synced: false,
    isSample: false,
  }
}
