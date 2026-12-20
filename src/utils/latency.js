// Interaction->feedback latency probe (QA4). start() at the input event, end() after the
// feedback has been committed and painted. Samples are exposed on window.__ppdkLatency
// so Playwright can read real measurements in Phase 7.
let t0 = null

export function startInteraction() {
  t0 = performance.now()
}

export function endInteraction(label = 'feedback') {
  if (t0 == null) return
  const started = t0
  t0 = null
  requestAnimationFrame(() => {
    const ms = performance.now() - started
    ;(window.__ppdkLatency ??= []).push({ label, ms })
  })
}
