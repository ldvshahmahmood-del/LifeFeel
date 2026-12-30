// Read-through cache: when the network is down, serve the last successful answer.
import { store as defaultStore } from './store'

export async function withCache(key, load, store = defaultStore) {
  try {
    const value = await load()
    await store.cachePut(key, value).catch(() => {})
    return value
  } catch (err) {
    const cached = await store.cacheGet(key).catch(() => undefined)
    if (cached !== undefined) return cached
    throw err
  }
}
