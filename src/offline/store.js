// Durable local storage for the offline outbox and a small read cache.
// Real implementation: IndexedDB (via `idb`). Fallback: in-memory (unit tests, or browsers where
// IndexedDB is blocked, e.g. some private modes) - the app then still works, just without durability.
import { openDB } from 'idb'

export function createIdbStore(name = 'ppdk-offline') {
  const dbp = openDB(name, 1, {
    upgrade(db) {
      db.createObjectStore('outbox', { keyPath: 'id' })
      db.createObjectStore('cache')
    },
  })
  return {
    kind: 'indexeddb',
    put: async (item) => (await dbp).put('outbox', item),
    get: async (id) => (await dbp).get('outbox', id),
    getAll: async () => (await dbp).getAll('outbox'),
    remove: async (id) => (await dbp).delete('outbox', id),
    cachePut: async (key, value) => (await dbp).put('cache', value, key),
    cacheGet: async (key) => (await dbp).get('cache', key),
    clear: async () => { const db = await dbp; await db.clear('outbox'); await db.clear('cache') },
  }
}

export function createMemoryStore() {
  const outbox = new Map()
  const cache = new Map()
  return {
    kind: 'memory',
    put: async (item) => { outbox.set(item.id, structuredClone(item)) },
    get: async (id) => structuredClone(outbox.get(id)),
    getAll: async () => [...outbox.values()].map((v) => structuredClone(v)),
    remove: async (id) => { outbox.delete(id) },
    cachePut: async (k, v) => { cache.set(k, structuredClone(v)) },
    cacheGet: async (k) => structuredClone(cache.get(k)),
    clear: async () => { outbox.clear(); cache.clear() },
  }
}

export const store = typeof indexedDB !== 'undefined' ? createIdbStore() : createMemoryStore()
