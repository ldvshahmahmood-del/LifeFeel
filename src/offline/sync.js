// SYNC ENGINE (ADR-03). Pushes outbox items to the repository, oldest first.
//  - Idempotent: the attempt id is the primary key on the server, so a replay never duplicates.
//  - Single-flight: concurrent triggers (online event + timer + finish button) share one run.
//  - Network error  -> keep the item, stop, try again later.
//  - Permanent error (rejected by the server) -> mark `failed`, keep it visible, continue with the rest.

export const isNetworkError = (e) =>
  e instanceof TypeError || e?.name === 'AbortError' || e?.status === 0 ||
  /failed to fetch|network|load failed|offline|timeout/i.test(String(e?.message ?? ''))

export function createSyncEngine({ outbox, store, repository, isOnline, evaluateRewards, now = () => Date.now() }) {
  let running = null
  let dirty = false
  let state = { online: isOnline(), syncing: false, pending: 0, failed: 0, lastSyncedAt: null }
  const listeners = new Set()
  const emit = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }

  async function refreshCounts() { emit({ ...(await outbox.counts()), online: isOnline() }) }

  async function pass(result) {
    for (const item of (await outbox.list()).filter((i) => i.status === 'pending')) {
      if (!isOnline()) { result.offline = true; return }
      try {
        const saved = await repository.saveAttempt(item.attempt)
        const newRewards = repository.serverSideRewards
          ? (saved.newRewards ?? [])
          : await evaluateRewards(item.studentId)
        await store.remove(item.id)
        result.synced.push({ id: item.id, attempt: saved.attempt ?? item.attempt, newRewards, duplicate: !!saved.duplicate })
        emit({ lastSyncedAt: now() })
      } catch (e) {
        const lastError = String(e?.message ?? e)
        if (isNetworkError(e)) {
          await store.put({ ...item, tries: item.tries + 1, lastError })
          result.offline = true
          return
        }
        await store.put({ ...item, status: 'failed', tries: item.tries + 1, lastError })
        result.failed.push({ id: item.id, error: lastError })
      }
    }
  }

  async function flush() {
    if (running) { dirty = true; return running }
    running = (async () => {
      const result = { synced: [], failed: [], offline: false }
      emit({ syncing: true })
      try {
        do { dirty = false; await pass(result) } while (dirty && !result.offline)
      } finally {
        running = null
        emit({ syncing: false })
        await refreshCounts()
      }
      return result
    })()
    return running
  }

  return {
    flush,
    refreshCounts,
    getState: () => state,
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l) },
    setOnline: (v) => emit({ online: v }),
    async retryFailed() { await outbox.retryFailed(); return flush() },
  }
}
