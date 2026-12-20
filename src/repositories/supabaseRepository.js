// SUPABASE ADAPTER (ADR-04). Same async interface as localRepository, backed by Postgres.
// Security lives in the database (supabase/migrations): this file only translates shapes.
// The client is injected so the mapping logic can be unit-tested without a network.

const PROFILE_CACHE = 'ppdk.profileCache'
const DOMAIN = 'ppdk.example.com' // synthetic login emails; real addresses are never collected from children
const emailFor = (username) => `${username}@${DOMAIN}`
// Supabase requires >= 6 characters; children's 4-digit PINs are padded deterministically.
const passwordFor = (secret) => (/^\d{4}$/.test(secret) ? `ppdk-pin-${secret}` : secret)

export const toUser = (p) => p && ({ id: p.id, role: p.role, username: p.username, displayName: p.display_name, avatar: p.avatar, isSample: p.is_sample })
export const toAttempt = (r) => ({
  id: r.id, studentId: r.student_id, activityId: r.activity_id, category: r.category, score: r.score, maxScore: r.max_score,
  correctCount: r.correct_count, totalQuestions: r.total_questions, firstTryCorrect: r.first_try_correct,
  durationMs: r.duration_ms, completed: r.completed, createdAt: r.created_at, synced: true, isSample: r.is_sample,
})
export const toReward = (r) => ({ id: r.id, title: r.title, description: r.description, icon: r.icon, condition: { type: r.condition_type, value: r.condition_value } })

const must = ({ data, error }) => { if (error) throw error; return data }

export function createSupabaseRepository(db) {
  const me = async () => (await db.auth.getUser()).data.user?.id

  return {
    mode: 'supabase',
    serverSideRewards: true,

    async authenticate(username, secret) {
      const { data, error } = await db.auth.signInWithPassword({ email: emailFor(username), password: passwordFor(secret) })
      if (error) return null
      return toUser(must(await db.from('profiles').select('*').eq('id', data.user.id).maybeSingle()))
    },
    async currentUser() {
      // getSession reads the locally stored session (works offline); the profile is cached for the same reason.
      const { data } = await db.auth.getSession()
      if (!data.session) return null
      try {
        const user = toUser(must(await db.from('profiles').select('*').eq('id', data.session.user.id).maybeSingle()))
        localStorage.setItem(PROFILE_CACHE, JSON.stringify(user))
        return user
      } catch (e) {
        const cached = JSON.parse(localStorage.getItem(PROFILE_CACHE) ?? 'null')
        if (cached?.id === data.session.user.id) return cached
        throw e
      }
    },
    async signOut() { localStorage.removeItem(PROFILE_CACHE); await db.auth.signOut() },

    async getUser(id) { return toUser(must(await db.from('profiles').select('*').eq('id', id).maybeSingle())) },
    async listStudents() {
      // Pre-login picker: only names and avatars are exposed (see DATABASE.md, privacy note).
      return must(await db.rpc('list_login_students')).map((s) => ({ id: s.username, username: s.username, displayName: s.display_name, avatar: s.avatar }))
    },
    async listTeacherStudents() { // RLS returns exactly the students linked to the signed-in teacher
      return must(await db.from('profiles').select('*').eq('role', 'student')).map(toUser)
    },

    async listAttempts(filter = {}) {
      let q = db.from('attempts').select('*').order('created_at', { ascending: false })
      if (filter.studentId) q = q.eq('student_id', filter.studentId)
      return must(await q).map(toAttempt)
    },
    async saveAttempt(a) {
      const r = must(await db.rpc('submit_attempt', {
        p_id: a.id, p_activity_id: a.activityId, p_answers: a.answers ?? [], p_duration_ms: a.durationMs, p_client_time: a.createdAt,
      }))
      return { duplicate: r.duplicate, attempt: toAttempt(r.attempt), newRewards: (r.new_rewards ?? []).map(toReward) }
    },

    async listRewards() { return must(await db.from('rewards').select('*').order('condition_value')).map(toReward) },
    async listStudentRewards(studentId) {
      let q = db.from('student_rewards').select('*')
      if (studentId) q = q.eq('student_id', studentId)
      return must(await q).map((r) => ({ studentId: r.student_id, rewardId: r.reward_id, awardedAt: r.awarded_at, isSample: r.is_sample }))
    },
    async grantReward(studentId, rewardId) {
      const { error } = await db.from('student_rewards').insert({ student_id: studentId, reward_id: rewardId, awarded_by: await me() })
      if (error?.code === '23505') return false // already owned: primary key (student_id, reward_id)
      if (error) throw error
      return true
    },
    async saveReward(r) {
      must(await db.from('rewards').upsert({ id: r.id, title: r.title, description: r.description, icon: r.icon,
        condition_type: r.condition.type, condition_value: r.condition.value, created_by: await me() }))
    },

    async listAssignments(filter = {}) {
      let q = db.from('assignments').select('*')
      if (filter.studentId) q = q.eq('student_id', filter.studentId)
      if (filter.teacherId) q = q.eq('teacher_id', filter.teacherId)
      return must(await q).map((a) => ({ id: a.id, teacherId: a.teacher_id, studentId: a.student_id, activityId: a.activity_id, note: a.note, createdAt: a.created_at }))
    },
    async addAssignment(a) {
      const { error } = await db.from('assignments').insert({ id: a.id, teacher_id: a.teacherId, student_id: a.studentId, activity_id: a.activityId, note: a.note })
      if (error?.code === '23505') return false
      if (error) throw error
      return true
    },
    async removeAssignment(id) { must(await db.from('assignments').delete().eq('id', id)) },

    async getPrefs(userId) {
      return must(await db.from('accessibility_preferences').select('prefs').eq('user_id', userId).maybeSingle())?.prefs ?? null
    },
    async savePrefs(userId, prefs) {
      must(await db.from('accessibility_preferences').upsert({ user_id: userId, prefs, updated_at: new Date().toISOString() }))
    },
  }
}
