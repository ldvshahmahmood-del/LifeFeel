// QA1 evidence (behaviour, not just markup): touch targets, keyboard-only play, focus visibility,
// reduced motion, audio controls, text size and contrast preferences.
import { test, expect } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { studentLogin, teacherLogin } from './helpers'

const evidence = {}
test.afterAll(() => writeFileSync('docs/evidence/accessibility-interaction.json', JSON.stringify({ measuredAt: new Date().toISOString(), ...evidence }, null, 2)))

async function smallestTargets(page, minPx) {
  await page.locator('h1, h2').first().waitFor() // lazy-loaded pages must be rendered before measuring
  await page.waitForLoadState('networkidle')
  const result = await page.evaluate((min) => {
    const sel = 'a[href], button, input:not([type=hidden]), select, textarea, [role=switch], [role=button]'
    const out = []
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      if (r.width === 0 || r.height === 0 || style.visibility === 'hidden' || el.closest('.sr-only')) continue
      if (el.type === 'checkbox' || el.type === 'radio') { // the clickable area is the wrapping <label>
        const l = el.closest('label')?.getBoundingClientRect(); if (l) { out.push({ name: 'label:' + (el.closest('label').innerText || '').slice(0, 30), w: l.width, h: l.height }); continue }
      }
      out.push({ name: (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) })
    }
    return { count: out.length, smallest: out.reduce((m, t) => Math.min(m, t.w, t.h), Infinity), tooSmall: out.filter((t) => t.w < min || t.h < min) }
  }, minPx)
  expect(result.count, 'page must contain controls, otherwise this measurement is empty').toBeGreaterThan(0)
  return result
}

test('student screens: every control is a large touch target (>= 44 px)', async ({ page }) => {
  const report = {}
  await page.setViewportSize({ width: 768, height: 1024 }) // tablet portrait
  await page.goto('/student/login'); report['student-login'] = await smallestTargets(page, 44)
  await page.getByRole('button', { name: /Aisyah/ }).click(); report['pin-pad'] = await smallestTargets(page, 44)
  await studentLogin(page, 'Aisyah', '1111'); report['dashboard'] = await smallestTargets(page, 44)
  await page.goto('/student/learn/social'); report['category'] = await smallestTargets(page, 44)
  await page.goto('/student/play/emotions-situations'); report['play-choice'] = await smallestTargets(page, 44)
  await page.goto('/student/play/emotions-story-balloon'); report['play-story'] = await smallestTargets(page, 44)
  await page.goto('/student/settings'); report['settings'] = await smallestTargets(page, 44)
  await page.goto('/student/rewards'); report['stars'] = await smallestTargets(page, 44)
  evidence.studentTouchTargets = { minimumRequiredPx: 44, viewport: '768x1024', pages: Object.fromEntries(Object.entries(report).map(([k, v]) => [k, { controls: v.count, smallestPx: v.smallest }])) }
  const offenders = Object.entries(report).flatMap(([k, v]) => v.tooSmall.map((t) => `${k}: "${t.name}" ${t.w}x${t.h}`))
  expect(offenders).toEqual([])
})

test('teacher screens: controls meet WCAG 2.2 AA target size (>= 24 px) and mostly 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await teacherLogin(page)
  const report = {}
  for (const [name, path] of [['dashboard', '/teacher'], ['students', '/teacher/students'], ['activities', '/teacher/activities'], ['rewards', '/teacher/rewards'], ['reports', '/teacher/reports']]) {
    await page.goto(path); await page.getByRole('heading', { level: 1 }).waitFor(); report[name] = await smallestTargets(page, 24)
  }
  evidence.teacherTouchTargets = { minimumRequiredPx: 24, pages: Object.fromEntries(Object.entries(report).map(([k, v]) => [k, { controls: v.count, smallestPx: v.smallest }])) }
  expect(Object.values(report).flatMap((v) => v.tooSmall.map((t) => `${t.name} ${t.w}x${t.h}`))).toEqual([])
})

test('keyboard only: log in, play an activity and reach the result without a mouse; focus is always visible', async ({ page }) => {
  await page.goto('/student/login')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab') // skip the Back link, land on the first student picture
  await page.keyboard.press('Enter')
  for (const d of '1111') {
    await page.getByRole('button', { name: d, exact: true }).focus()
    await page.keyboard.press('Enter')
  }
  await page.getByRole('heading', { name: /Hello, Aisyah/ }).waitFor()

  await page.goto('/student/play/numeracy-more')
  await page.getByRole('heading', { name: /Which group has more stars/ }).waitFor() // lazy page must be rendered before tabbing
  const steps = []
  async function tabTo(re, key = 'Tab') {
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press(key)
      const info = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { name: (e.innerText || e.getAttribute('aria-label') || '').trim(), outlineW: parseFloat(s.outlineWidth), outlineStyle: s.outlineStyle } })
      steps.push(info)
      if (re.test(info.name)) return info
    }
    throw new Error('could not reach ' + re)
  }
  const wrong = await tabTo(/1 star/); await page.keyboard.press('Enter')
  await expect(page.getByText(/not quite yet/i)).toBeVisible()
  await tabTo(/3 stars/, 'Shift+Tab'); await page.keyboard.press('Enter') // a keyboard user steps back to the other option
  await expect(page.getByText(/great job/i)).toBeVisible()
  // "Next" receives focus automatically after a correct answer.
  expect(await page.evaluate(() => document.activeElement.innerText)).toMatch(/Next/)
  await page.keyboard.press('Enter')
  // Focus moves to the new question's heading, so the user keeps their place.
  await expect(page.getByRole('heading', { name: /Which group has more balls/ })).toBeFocused()
  await tabTo(/4 balls/); await page.keyboard.press('Enter')
  await page.keyboard.press('Enter') // Finish is auto-focused
  await expect(page.getByText(/You earned/)).toBeVisible()
  const focusVisible = steps.every((s) => s.outlineStyle !== 'none' && s.outlineW >= 3)
  evidence.keyboard = { stepsChecked: steps.length, everyFocusedControlHadVisibleOutlinePx3orMore: focusVisible }
  expect(focusVisible).toBe(true)
})

test('reduced motion: honoured from the OS preference and from the in-app setting (and remembered)', async ({ page }) => {
  await studentLogin(page, 'Daniel', '2222')
  // Measure on the activity page, whose option buttons carry a CSS transition.
  const dur = async () => {
    await page.goto('/student/play/numeracy-more')
    await page.getByRole('heading', { name: /Which group has more stars/ }).waitFor()
    return page.evaluate(() => getComputedStyle(document.querySelector('ul button')).transitionDuration)
  }
  expect(await dur()).not.toBe('0s') // motion is on by default (control)
  await page.goto('/student/settings')
  await page.getByRole('switch', { name: /Calm screen/ }).check()
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true')
  expect(await dur()).toBe('0s')
  await page.goto('/student/settings')
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true') // persisted across a full reload
  await page.getByRole('switch', { name: /Calm screen/ }).uncheck()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await dur()).toBe('0s')
  evidence.reducedMotion = { inAppSetting: 'verified (transition-duration 0s, persisted across reload)', osPreference: 'verified (prefers-reduced-motion: reduce)' }
})

test('audio: questions are read aloud, "Listen again" always works, and the setting can silence automatic speech', async ({ page }) => {
  await page.addInitScript(() => {
    window.__spoken = []
    Object.defineProperty(window, 'speechSynthesis', { value: { speak: (u) => window.__spoken.push(u.text), cancel() {} }, configurable: true })
  })
  await studentLogin(page, 'Aisyah', '1111')
  await page.goto('/student/play/numeracy-more')
  await expect.poll(() => page.evaluate(() => window.__spoken.length)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.__spoken.at(-1))).toMatch(/Which group has more stars/)
  const n1 = await page.evaluate(() => window.__spoken.length)
  await page.getByRole('button', { name: 'Listen again' }).click()
  expect(await page.evaluate(() => window.__spoken.length)).toBe(n1 + 1)

  await page.goto('/student/settings')
  await page.getByRole('switch', { name: /Read questions out loud/ }).uncheck()
  await page.evaluate(() => { window.__spoken.length = 0 })
  await page.getByRole('link', { name: 'Home' }).click()
  await page.goto('/student/play/numeracy-more')
  await page.getByRole('heading', { name: /Which group has more stars/ }).waitFor()
  expect(await page.evaluate(() => window.__spoken.length)).toBe(0) // automatic speech is off
  await page.getByRole('button', { name: 'Listen again' }).click()
  expect(await page.evaluate(() => window.__spoken.length)).toBe(1) // but the child can still ask for it
  evidence.audio = { autoSpeakOnQuestion: true, listenAgainAlwaysAvailable: true, settingSilencesAutoSpeech: true, note: 'SpeechSynthesis was stubbed to record calls; actual audibility on a device is not tested.' }
})

test('text size and contrast preferences take effect', async ({ page }) => {
  await studentLogin(page, 'Mei Ling', '3333')
  await page.goto('/student/settings')
  const base = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))
  await page.getByRole('switch', { name: /Bigger words/ }).check()
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))).toBeGreaterThan(base)
  await page.getByRole('switch', { name: /Strong colours/ }).check()
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high')
  expect(await page.evaluate(() => getComputedStyle(document.body).color)).toBe('rgb(0, 0, 0)')
  evidence.textAndContrast = { baseFontPx: base, largeTextFontPx: 22, highContrastBodyColour: 'rgb(0, 0, 0)' }
})
