// The outbox: every finished attempt is written here FIRST (before any network call),
// so a result can never be lost because Wi-Fi dropped. Status: pending -> (removed on success) | failed.
import { store as defaultStore } from './store'

export function createOutbox(store = defaultStore) {
  return {
    async enqueue(attempt) {
      const existing = await store.get(attempt.id)
      if (existing) return existing // enqueueing the same attempt twice is a no-op
      const item = { id: attempt.id, studentId: attempt.studentId, attempt, status: 'pending', tries: 0, lastError: null, queuedAt: Date.now() }
      await store.put(item)
      return item
    },
    async list() { return (await store.getAll()).sort((a, b) => a.queuedAt - b.queuedAt) },
    async forStudent(studentId) { return (await this.list()).filter((i) => i.studentId === studentId) },
    async counts() {
      const all = await this.list()
      return { pending: all.filter((i) => i.status === 'pending').length, failed: all.filter((i) => i.status === 'failed').length }
    },
    async retryFailed() {
      for (const i of await this.list()) if (i.status === 'failed') await store.put({ ...i, status: 'pending', lastError: null })
    },
  }
}

export const outbox = createOutbox()
