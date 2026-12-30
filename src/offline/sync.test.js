import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryStore } from './store'
import { createOutbox } from './outbox'
import { createSyncEngine, isNetworkError } from './sync'
import { withCache } from './cache'

const attempt = (id, studentId = 's1') => ({ id, studentId, activityId: 'a', score: 10 })

// A fake "server" that stores attempts by id (like the primary key does) and can be told to fail.
function setup({ online = true } = {}) {
  const store = createMemoryStore()
  const outbox = createOutbox(store)
  const server = new Map()
  const net = { online, mode: 'ok' } // mode: ok | down | reject
  const repository = {
    serverSideRewards: false,
    saveAttempt: vi.fn(async (a) => {
      if (net.mode === 'down') throw new TypeError('Failed to fetch')
      if (net.mode === 'reject') throw Object.assign(new Error('permission denied'), { code: '42501' })
      const duplicate = server.has(a.id)
      server.set(a.id, a)
      return { duplicate, attempt: a }
    }),
  }
  const evaluateRewards = vi.fn(async () => [])
  const engine = createSyncEngine({ outbox, store, repository, evaluateRewards, isOnline: () => net.online })
  return { store, outbox, server, net, repository, engine, evaluateRewards }
}

describe('outbox', () => {
  it('stores an attempt durably and enqueueing twice is a no-op', async () => {
    const { outbox } = setup()
    await outbox.enqueue(attempt('1')); await outbox.enqueue(attempt('1'))
    expect((await outbox.list()).length).toBe(1)
  })
})

describe('sync engine', () => {
  it('offline: nothing is sent and the result stays queued', async () => {
    const { outbox, engine, server, repository } = setup({ online: false })
    await outbox.enqueue(attempt('1'))
    const r = await engine.flush()
    expect(r.offline).toBe(true)
    expect(repository.saveAttempt).not.toHaveBeenCalled()
    expect(server.size).toBe(0)
    expect((await outbox.counts()).pending).toBe(1)
    expect(engine.getState().pending).toBe(1)
  })
  it('reconnect: queued results are sent once, in order, and the outbox empties', async () => {
    const { outbox, engine, server, net } = setup({ online: false })
    await outbox.enqueue(attempt('1')); await new Promise((r) => setTimeout(r, 2)); await outbox.enqueue(attempt('2'))
    await engine.flush()
    net.online = true
    const r = await engine.flush()
    expect(r.synced.map((s) => s.id)).toEqual(['1', '2'])
    expect([...server.keys()]).toEqual(['1', '2'])
    expect((await outbox.counts()).pending).toBe(0)
    expect(engine.getState().lastSyncedAt).not.toBeNull()
  })
  it('replaying an already-saved attempt does not create a duplicate', async () => {
    const { outbox, engine, server, store } = setup()
    server.set('1', attempt('1')) // server already has it (e.g. response was lost last time)
    await outbox.enqueue(attempt('1'))
    const r = await engine.flush()
    expect(r.synced[0].duplicate).toBe(true)
    expect(server.size).toBe(1)
    expect(await store.getAll()).toEqual([])
  })
  it('concurrent flushes (online event + timer + button) cause one send per item', async () => {
    const { outbox, engine, repository, server } = setup()
    await outbox.enqueue(attempt('1')); await outbox.enqueue(attempt('2'))
    await Promise.all([engine.flush(), engine.flush(), engine.flush()])
    expect(repository.saveAttempt).toHaveBeenCalledTimes(2)
    expect(server.size).toBe(2)
  })
  it('an item queued while a flush is running is still sent', async () => {
    const { outbox, engine, server } = setup()
    await outbox.enqueue(attempt('1'))
    const first = engine.flush()
    await outbox.enqueue(attempt('2'))
    const second = engine.flush()
    await Promise.all([first, second])
    expect([...server.keys()].sort()).toEqual(['1', '2'])
  })
  it('a network error keeps the item, counts the try and stops; the next flush succeeds', async () => {
    const { outbox, engine, net, server, store } = setup()
    await outbox.enqueue(attempt('1'))
    net.mode = 'down'
    const r1 = await engine.flush()
    expect(r1.offline).toBe(true)
    const [item] = await store.getAll()
    expect(item).toMatchObject({ status: 'pending', tries: 1 })
    net.mode = 'ok'
    await engine.flush()
    expect(server.has('1')).toBe(true)
  })
  it('a server rejection marks the item failed, keeps it, and carries on with the others', async () => {
    const { outbox, engine, net, store, server } = setup()
    await outbox.enqueue(attempt('1')); await new Promise((r) => setTimeout(r, 2)); await outbox.enqueue(attempt('2'))
    net.mode = 'reject'
    const bad = await engine.flush()
    expect(bad.failed.map((f) => f.id)).toEqual(['1', '2'])
    expect(engine.getState().failed).toBe(2)
    expect((await store.get('1')).lastError).toMatch(/permission denied/)
    net.mode = 'ok'
    await engine.flush()
    expect(server.size).toBe(0) // failed items are not retried automatically
    await engine.retryFailed()
    expect(server.size).toBe(2) // ...but are retried on request
  })
  it('without server-side rewards, rewards are evaluated after each successful save', async () => {
    const { outbox, engine, evaluateRewards } = setup()
    evaluateRewards.mockResolvedValueOnce([{ id: 'r1' }])
    await outbox.enqueue(attempt('1'))
    const r = await engine.flush()
    expect(evaluateRewards).toHaveBeenCalledWith('s1')
    expect(r.synced[0].newRewards).toEqual([{ id: 'r1' }])
  })
  it('classifies network errors', () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true)
    expect(isNetworkError({ message: 'Network request failed' })).toBe(true)
    expect(isNetworkError({ code: '42501', message: 'permission denied' })).toBe(false)
  })
})

describe('read cache', () => {
  it('serves the last good value when the loader fails, and rethrows when nothing is cached', async () => {
    const store = createMemoryStore()
    expect(await withCache('k', async () => [1, 2], store)).toEqual([1, 2])
    expect(await withCache('k', async () => { throw new TypeError('Failed to fetch') }, store)).toEqual([1, 2])
    await expect(withCache('other', async () => { throw new Error('nope') }, store)).rejects.toThrow('nope')
  })
})
