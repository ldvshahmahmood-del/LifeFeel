// LOCAL DEMO ADAPTER. Persists to localStorage; clearly NOT remote-synchronised.
// Implements the same async interface a SupabaseRepository will implement (ADR-04),
// so services never know which backend they talk to.
import * as seed from '../database/seed'
import { hashSecret } from '../utils/hash'

const KEY = 'ppdk.demo.db.v1'

function load() {
  const raw = localStorage.getItem(KEY)
  if (raw) {
    const db = JSON.parse(raw)
    if (db.seedVersion === seed.SEED_VERSION) {
      db.assignments ??= [] // additive migration: keep existing student data
      return db
    }
  }
  const db = {
    seedVersion: seed.SEED_VERSION,
    users: structuredClone(seed.users),
    teacherStudents: structuredClone(seed.teacherStudents),
    rewards: structuredClone(seed.rewards),
    attempts: structuredClone(seed.attempts),
    studentRewards: structuredClone(seed.studentRewards),
    prefs: {},
    assignments: [],
  }
  save(db)
  return db
}
const save = (db) => localStorage.setItem(KEY, JSON.stringify(db))
const SESSION_KEY = 'ppdk.session'
const strip = ({ secretHash, ...safe }) => safe // never hand hashes to the UI

export const localRepository = {
  mode: 'demo-local',

  serverSideRewards: false,

  // DEMO authentication: salted-hash comparison in the browser. Not production security.
  async authenticate(username, secret) {
    const u = load().users.find((x) => x.username === username)
    if (!u || u.secretHash !== (await hashSecret(secret))) return null
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId: u.id }))
    return strip(u)
  },
  async currentUser() {
    try {
      const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null')
      const u = s && load().users.find((x) => x.id === s.userId)
      return u ? strip(u) : null
    } catch { return null }
  },
  async signOut() {
    sessionStorage.removeItem(SESSION_KEY)
  },
  async getUser(id) {
    const u = load().users.find((x) => x.id === id)
    return u ? strip(u) : null
  },
  async listStudents() {
    return load().users.filter((u) => u.role === 'student').map(strip)
  },
  async listAttempts(filter = {}) {
    return load().attempts.filter((a) => !filter.studentId || a.studentId === filter.studentId)
  },
  // Idempotent: the client-generated id is the primary key, so a replayed sync never duplicates.
  async saveAttempt(attempt) {
    const db = load()
    if (db.attempts.some((a) => a.id === attempt.id)) return { duplicate: true, attempt }
    db.attempts.push(attempt)
    save(db)
    return { duplicate: false, attempt }
  },
  async listRewards() {
    return load().rewards
  },
  async listStudentRewards(studentId) {
    return load().studentRewards.filter((r) => !studentId || r.studentId === studentId)
  },
  // (studentId, rewardId) is unique: granting twice is a no-op.
  async grantReward(studentId, rewardId) {
    const db = load()
    if (db.studentRewards.some((r) => r.studentId === studentId && r.rewardId === rewardId)) return false
    db.studentRewards.push({ studentId, rewardId, awardedAt: new Date().toISOString(), isSample: false })
    save(db)
    return true
  },
  async getPrefs(userId) {
    return load().prefs[userId] ?? null
  },
  async savePrefs(userId, prefs) {
    const db = load()
    db.prefs[userId] = prefs
    save(db)
  },
  async listTeacherStudents(teacherId) {
    const db = load()
    const ids = new Set(db.teacherStudents.filter((t) => t.teacherId === teacherId).map((t) => t.studentId))
    return db.users.filter((u) => ids.has(u.id)).map(strip)
  },
  async listAssignments(filter = {}) {
    return load().assignments.filter((a) =>
      (!filter.studentId || a.studentId === filter.studentId) && (!filter.teacherId || a.teacherId === filter.teacherId))
  },
  async addAssignment(a) {
    const db = load()
    if (db.assignments.some((x) => x.studentId === a.studentId && x.activityId === a.activityId)) return false
    db.assignments.push(a)
    save(db)
    return true
  },
  async removeAssignment(id) {
    const db = load()
    db.assignments = db.assignments.filter((a) => a.id !== id)
    save(db)
  },
  async saveReward(reward) {
    const db = load()
    const i = db.rewards.findIndex((r) => r.id === reward.id)
    if (i >= 0) db.rewards[i] = reward
    else db.rewards.push(reward)
    save(db)
  },
  async _resetForTests() {
    localStorage.removeItem(KEY)
  },
}
