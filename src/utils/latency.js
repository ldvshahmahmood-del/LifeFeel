// Interaction -> feedback latency probe (QA4).
//   start: the timestamp of the INPUT EVENT itself (event.timeStamp), not of our handler,
//          so JavaScript queueing before the handler runs is included.
//   end:   after React committed the feedback AND the browser painted a frame (rAF + message-channel
//          callback, which runs after that frame's paint).
// Not included: touchscreen/OS input latency and audio-hardware output latency (see getAudioLatency()).
// Samples are exposed on window.__ppdkLatency for Playwright (tests/e2e/performance.spec.js).
let t0 = null
let audioAt = null

export function startInteraction(event) {
  t0 = event?.timeStamp > 0 ? event.timeStamp : performance.now()
  audioAt = null
}

export function markAudioScheduled() {
  audioAt = performance.now()
}

export function endInteraction(label = 'feedback') {
  if (t0 == null) return
  const started = t0
  const audio = audioAt
  t0 = null
  requestAnimationFrame(() => {
    const ch = new MessageChannel()
    ch.port1.onmessage = () => {
      ;(window.__ppdkLatency ??= []).push({
        label,
        ms: performance.now() - started,
        audioScheduledMs: audio == null ? null : audio - started,
      })
    }
    ch.port2.postMessage(0)
  })
}
