// QA4 evidence: measure interaction -> visual feedback latency in a real browser and save the numbers.
import { test, expect } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import numeracy from '../../src/modules/numeracy/manifest.js'
import { studentLogin } from './helpers'

const activity = numeracy.activities.find((a) => a.id === 'numeracy-count')
const pct = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)] }
const round = (n) => Math.round(n * 10) / 10

async function measure(page, rounds) {
  await page.goto('/student/play/numeracy-count')
  await page.evaluate(() => { window.__ppdkLatency = [] })
  for (let r = 0; r < rounds; r++) {
    for (const q of activity.questions) {
      const wrong = q.options.find((o) => o.id !== q.answer)
      const right = q.options.find((o) => o.id === q.answer)
      await page.getByRole('button', { name: wrong.label, exact: true }).click()      // gentle "try again" feedback
      await page.getByRole('button', { name: right.label, exact: true }).click()      // "great job" feedback
      await page.getByRole('button', { name: /Next|Finish/ }).click()
    }
    if (r < rounds - 1) await page.getByRole('button', { name: 'Play again' }).click()
  }
  return page.evaluate(() => window.__ppdkLatency)
}

test('feedback latency is measured, recorded and under 100 ms', async ({ page, browser }, info) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await studentLogin(page, 'Daniel', '2222')
  const cdp = await page.context().newCDPSession(page)
  const out = { measuredAt: new Date().toISOString(), browser: `Chrome ${browser.version()}`, viewport: '1024x768', build: 'production (vite preview, localhost)', runs: {} }

  for (const [name, rate] of [['cpu-1x', 1], ['cpu-4x-throttle (slow tablet approximation)', 4]]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    const samples = await measure(page, 6)
    const ms = samples.map((s) => s.ms)
    out.runs[name] = {
      samples: samples.length, p50: round(pct(ms, 50)), p95: round(pct(ms, 95)), max: round(Math.max(...ms)),
      firstInteraction: round(ms[0]),
      correct: round(pct(samples.filter((s) => s.label === 'correct').map((s) => s.ms), 95)),
      retry: round(pct(samples.filter((s) => s.label === 'retry').map((s) => s.ms), 95)),
      audioScheduledP95: round(pct(samples.map((s) => s.audioScheduledMs ?? 0), 95)),
    }
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  out.notIncluded = 'Touchscreen/OS input latency and audio-device output latency are not measured by this test.'
  writeFileSync('docs/evidence/performance-latency.json', JSON.stringify(out, null, 2))
  info.annotations.push({ type: 'result', description: JSON.stringify(out.runs) })
  console.log(JSON.stringify(out.runs, null, 1))

  expect(out.runs['cpu-1x'].p95, 'p95 at normal CPU').toBeLessThan(100)
  expect(out.runs['cpu-1x'].max, 'worst case at normal CPU').toBeLessThan(100)
  expect(out.runs['cpu-4x-throttle (slow tablet approximation)'].p95, 'p95 at 4x CPU throttle').toBeLessThan(100)
})
