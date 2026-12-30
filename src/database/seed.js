// SAMPLE / DEMO DATA ONLY. All people are fictional. Records carry isSample: true.
// Secrets are stored as salted hashes (see utils/hash.js); the plain demo credentials
// are documented in DEMO_GUIDE.md.

export const SEED_VERSION = 2

const day = (n) => new Date(Date.UTC(2026, 11, 20 - n, 9, 30)).toISOString()

export const users = [
  { id: 'u-teacher-1', role: 'teacher', username: 'teacher.nadia', displayName: 'Teacher Nadia', avatar: '🧑‍🏫',
    secretHash: '90b5ab4165068ea41fef51eb7d30a921f126bfc248d2b2430b533a37d1da712f', isSample: true },
  { id: 'u-student-1', role: 'student', username: 'aisyah', displayName: 'Aisyah', avatar: '🦋',
    secretHash: '72f534f0b7195c7484142ce0537d3e86e73a795d1bbc321423a349de5a5982a4', isSample: true },
  { id: 'u-student-2', role: 'student', username: 'daniel', displayName: 'Daniel', avatar: '🐢',
    secretHash: '8f8dc9e49c426c2adef7bdc3635588197c51781ec836b0dba8fddb39a0bb1995', isSample: true },
  { id: 'u-student-3', role: 'student', username: 'meiling', displayName: 'Mei Ling', avatar: '🐰',
    secretHash: '36910750f2d0848d77432e70568970262dce4d14f319682ba1fa4cc4d1c7b1d2', isSample: true },
]

// teacher_students: a teacher only sees assigned students (enforced by RLS in Supabase mode)
export const teacherStudents = [
  { teacherId: 'u-teacher-1', studentId: 'u-student-1' },
  { teacherId: 'u-teacher-1', studentId: 'u-student-2' },
  { teacherId: 'u-teacher-1', studentId: 'u-student-3' },
]

export const rewards = [
  { id: 'r-star-bronze', title: 'Bronze Star', description: 'Earn your first 20 points.', icon: '🥉', condition: { type: 'points', value: 20 } },
  { id: 'r-star-silver', title: 'Silver Star', description: 'Earn 60 points.', icon: '🥈', condition: { type: 'points', value: 60 } },
  { id: 'r-star-gold', title: 'Gold Star', description: 'Earn 120 points.', icon: '🥇', condition: { type: 'points', value: 120 } },
  { id: 'r-explorer', title: 'Feelings Explorer', description: 'Finish 3 activities.', icon: '🧭', condition: { type: 'activities-completed', value: 3 } },
]

const attempt = (n, studentId, activityId, category, correct, total, firstTry, daysAgo) => ({
  id: `sample-attempt-${n}`, studentId, activityId, category,
  score: correct * 10, maxScore: total * 10, correctCount: correct, totalQuestions: total,
  firstTryCorrect: firstTry, durationMs: 60000, completed: true,
  createdAt: day(daysAgo), synced: true, isSample: true,
})

export const attempts = [
  attempt(1, 'u-student-1', 'emotions-faces', 'social', 4, 4, 4, 6),
  attempt(2, 'u-student-1', 'numeracy-count', 'numeracy', 4, 4, 3, 4),
  attempt(3, 'u-student-1', 'emotions-situations', 'social', 4, 4, 3, 1),
  attempt(4, 'u-student-2', 'literacy-letters', 'literacy', 4, 4, 2, 5),
  attempt(5, 'u-student-2', 'emotions-faces', 'social', 4, 4, 1, 2),
  attempt(6, 'u-student-3', 'living-wash', 'living-skills', 3, 3, 3, 3),
]

export const studentRewards = [
  { studentId: 'u-student-1', rewardId: 'r-star-bronze', awardedAt: day(4), isSample: true },
  { studentId: 'u-student-1', rewardId: 'r-star-silver', awardedAt: day(1), isSample: true },
  { studentId: 'u-student-1', rewardId: 'r-star-gold', awardedAt: day(1), isSample: true },
  { studentId: 'u-student-1', rewardId: 'r-explorer', awardedAt: day(1), isSample: true },
  { studentId: 'u-student-2', rewardId: 'r-star-bronze', awardedAt: day(2), isSample: true },
  { studentId: 'u-student-2', rewardId: 'r-star-silver', awardedAt: day(2), isSample: true },
  { studentId: 'u-student-3', rewardId: 'r-star-bronze', awardedAt: day(3), isSample: true },
]

export const defaultPrefs = {
  audioInstructions: true,
  soundEffects: true,
  reducedMotion: false,
  highContrast: false,
  largeText: false,
}
