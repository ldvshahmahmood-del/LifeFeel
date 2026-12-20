// Audio support (A1 "Audio Support Module"). Speech uses the browser's built-in
// SpeechSynthesis (no network, works offline). Feedback tones use the Web Audio API
// so they start instantly (<100 ms budget, measured in Phase 7).
import { markAudioScheduled } from './latency'

let ctx

export function unlockAudio() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch { /* audio unavailable: UI still works visually */ }
}

export function speak(text, enabled = true) {
  if (!enabled || !('speechSynthesis' in window) || !text) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 0.85 // slower, clearer for learners
  u.lang = 'en-GB'
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

const NOTES = { correct: [523, 659, 784], retry: [392, 330], finish: [523, 659, 784, 1047] }

export function playTone(kind, enabled = true) {
  if (!enabled || !ctx) return
  markAudioScheduled()
  const t0 = ctx.currentTime
  NOTES[kind].forEach((f, i) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t0 + i * 0.12)
    g.gain.exponentialRampToValueAtTime(0.18, t0 + i * 0.12 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.12 + 0.22)
    o.connect(g).connect(ctx.destination)
    o.start(t0 + i * 0.12)
    o.stop(t0 + i * 0.12 + 0.25)
  })
}

// Hardware/driver delay the browser reports for the audio path (seconds -> ms). 0/undefined when unavailable.
export function getAudioLatency() {
  if (!ctx) return null
  return { baseMs: (ctx.baseLatency ?? 0) * 1000, outputMs: (ctx.outputLatency ?? 0) * 1000 }
}
