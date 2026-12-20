// Only active in the sandboxed "artifact" build (VITE_ARTIFACT_BUILD=1). A sandboxed frame may make
// localStorage / sessionStorage unavailable (they can throw). If so, replace them with in-memory
// versions so the demo still runs (data then lasts only until the page is closed).
function usable(name) {
  try { const s = window[name]; s.setItem('__t', '1'); s.removeItem('__t'); return true } catch { return false }
}
function memoryStorage() {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)) },
    removeItem: (k) => { m.delete(k) }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size },
  }
}
if (import.meta.env.VITE_ARTIFACT_BUILD === '1') {
  for (const name of ['localStorage', 'sessionStorage']) {
    if (!usable(name)) Object.defineProperty(window, name, { value: memoryStorage(), configurable: true })
  }
}
