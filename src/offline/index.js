// Wires the engine to the real repository, IndexedDB store and browser connectivity events.
import { repository } from '../repositories'
import { evaluateRewards } from '../services/rewards/rewardService'
import { store } from './store'
import { outbox } from './outbox'
import { createSyncEngine } from './sync'

export { outbox }
// DEMO MODE NOTE: the demo "server" is browser storage, which never fails by itself, so connectivity is
// gated by navigator.onLine to make the queue observable. In Supabase mode real network errors also keep items queued.
export const syncEngine = createSyncEngine({
  outbox, store, repository, evaluateRewards,
  isOnline: () => (typeof navigator === 'undefined' ? true : navigator.onLine),
})

let started = false
export function startAutoSync() {
  if (started || typeof window === 'undefined') return
  started = true
  const kick = () => { syncEngine.setOnline(navigator.onLine); syncEngine.flush() }
  window.addEventListener('online', kick)
  window.addEventListener('offline', () => { syncEngine.setOnline(false); syncEngine.refreshCounts() })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick() })
  setInterval(() => { if (navigator.onLine) syncEngine.flush() }, 30_000) // retry after transient server errors
  kick()
}
