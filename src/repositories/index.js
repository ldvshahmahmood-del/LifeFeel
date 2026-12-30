// ADAPTER SELECTION (ADR-04). No business logic changes between modes:
//   - VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY set  -> Supabase (real database, RLS enforced)
//   - otherwise                                        -> local DEMO adapter (browser storage, no remote sync)
// supabase-js is loaded lazily so demo mode (and the first page load) never downloads it.
import { localRepository } from './localRepository'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const isDemoMode = !(url && key)

const impl = isDemoMode
  ? Promise.resolve(localRepository)
  : Promise.all([import('@supabase/supabase-js'), import('./supabaseRepository')]).then(([{ createClient }, { createSupabaseRepository }]) =>
      createSupabaseRepository(createClient(url, key)))

const flags = { mode: isDemoMode ? 'demo-local' : 'supabase', serverSideRewards: !isDemoMode }

export const repository = new Proxy({}, {
  get: (_, name) => (name in flags ? flags[name] : (...args) => impl.then((r) => r[name](...args))),
})
