import { useSyncExternalStore } from 'react'
import { syncEngine } from '../offline'

export function useSyncStatus() {
  const state = useSyncExternalStore(syncEngine.subscribe, syncEngine.getState)
  return { ...state, syncNow: syncEngine.flush, retryFailed: syncEngine.retryFailed }
}
