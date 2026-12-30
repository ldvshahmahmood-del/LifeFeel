import { repository } from '../../repositories'

const MAX_FAILS = 5
const LOCK_MS = 30_000
const fails = new Map() // username -> {count, lockedUntil}  (client-side damping; the server also rate-limits)

export class AuthError extends Error {}

const GENERIC = 'That did not match. Please try again.' // same text for every failure: no account enumeration

export async function login(username, secret, expectedRole) {
  username = String(username ?? '').trim().toLowerCase()
  secret = String(secret ?? '')
  if (!username || !secret) throw new AuthError('Please fill in everything.')
  if (username.length > 64 || secret.length > 64) throw new AuthError(GENERIC)

  const f = fails.get(username)
  if (f?.lockedUntil > Date.now()) throw new AuthError('Too many tries. Please wait a moment and try again.')

  const user = await repository.authenticate(username, secret)
  if (user && expectedRole && user.role !== expectedRole) await repository.signOut() // wrong door: do not keep the session
  if (!user || (expectedRole && user.role !== expectedRole)) {
    const count = (f?.count ?? 0) + 1
    fails.set(username, { count, lockedUntil: count >= MAX_FAILS ? Date.now() + LOCK_MS : 0 })
    throw new AuthError(GENERIC)
  }
  fails.delete(username)
  return user
}

export const logout = () => repository.signOut()
export const restoreSession = () => repository.currentUser()
export function _resetFailures() { fails.clear() }
