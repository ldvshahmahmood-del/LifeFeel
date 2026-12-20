// QA5 evidence (application layer). Database-level protection is proven separately by
// src/database/rls.test.js against real PostgreSQL. NOTE: in DEMO mode everything lives in the browser,
// so a user who edits browser storage by hand can still cheat; that is exactly why Supabase + RLS exist.
import { test, expect } from '@playwright/test'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { studentLogin, teacherLogin } from './helpers'

const evidence = {}
test.afterAll(() => writeFileSync('docs/evidence/security.json', JSON.stringify({ measuredAt: new Date().toISOString(), ...evidence }, null, 2)))

test('anonymous visitors cannot reach any protected page', async ({ page }) => {
  const attempts = {}
  for (const path of ['/student', '/student/play/numeracy-count', '/student/settings', '/teacher', '/teacher/students', '/teacher/students/u-student-1', '/teacher/reports', '/teacher/rewards']) {
    await page.goto(path)
    await page.waitForURL(/\/(student|teacher)\/login$/)
    attempts[path] = new URL(page.url()).pathname
  }
  evidence.anonymous = attempts
  expect(Object.values(attempts).every((p) => p.endsWith('/login'))).toBe(true)
})

test('a student is turned away from every teacher page, and sees no teacher content', async ({ page }) => {
  await studentLogin(page, 'Aisyah', '1111')
  const attempts = {}
  for (const path of ['/teacher', '/teacher/students', '/teacher/students/u-student-2', '/teacher/activities', '/teacher/rewards', '/teacher/reports']) {
    await page.goto(path)
    await page.waitForURL('**/student')
    attempts[path] = new URL(page.url()).pathname
    await expect(page.getByText(/Class overview|Progress report|Reward catalogue/)).toHaveCount(0)
  }
  evidence.studentToTeacherPages = attempts
  expect(Object.values(attempts).every((p) => p === '/student')).toBe(true)
})

test('a teacher cannot use the student portal; logout ends the session', async ({ page }) => {
  await teacherLogin(page)
  await page.goto('/student/play/numeracy-count')
  await page.waitForURL('**/teacher')
  await page.getByRole('button', { name: 'Log out' }).click()
  expect(await page.evaluate(() => sessionStorage.getItem('ppdk.session'))).toBeNull()
  await page.goto('/teacher/reports')
  await page.waitForURL('**/teacher/login')
})

test('wrong-door sign-in is rejected and leaves no session; repeated failures lock the account', async ({ page }) => {
  await page.goto('/teacher/login')
  await page.getByLabel('Username').fill('aisyah'); await page.getByLabel('Password').fill('1111')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toContainText('did not match')
  expect(await page.evaluate(() => sessionStorage.getItem('ppdk.session'))).toBeNull()

  await page.goto('/teacher/login')
  for (let i = 0; i < 5; i++) {
    await page.getByLabel('Username').fill('teacher.nadia'); await page.getByLabel('Password').fill('bad' + i)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
  }
  await page.getByLabel('Password').fill('Teach-2026')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toContainText('Too many tries')
  evidence.authentication = { wrongDoorRejected: true, sessionLeftBehind: false, lockoutAfterFailures: 5, genericErrorMessage: true }
})

test('hostile input is rendered as text, never executed; invalid input is refused', async ({ page }) => {
  const dialogs = []; page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss() })
  await teacherLogin(page)
  await page.goto('/teacher/rewards')
  await page.getByLabel('Title').fill('<img src=x onerror="window.__xss=1">')
  await page.getByLabel('Description').fill('<script>window.__xss=2</script>')
  await page.getByLabel('Points required').fill('5')
  await page.getByRole('button', { name: 'Add reward' }).click()
  await expect(page.getByText('<img src=x onerror="window.__xss=1">').first()).toBeVisible() // shown literally
  expect(await page.evaluate(() => window.__xss)).toBeUndefined()
  expect(dialogs).toEqual([])

  await page.getByLabel('Title').fill('Bad points'); await page.getByLabel('Points required').fill('-3')
  await page.getByRole('button', { name: 'Add reward' }).click()
  await expect(page.getByRole('alert')).toContainText('whole number')
  evidence.inputHandling = { htmlInTitleRenderedAsText: true, scriptExecuted: false, negativePointsRefused: true }
})

test('Content-Security-Policy blocks injected inline script and nothing legitimate is blocked', async ({ page }) => {
  const violations = []
  await page.exposeFunction('__report', (v) => violations.push(v))
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => window.__report(e.violatedDirective + ' ' + e.blockedURI)))
  const errors = []; page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

  await studentLogin(page, 'Daniel', '2222') // a normal flow first: must trigger no violation
  await page.goto('/student/play/numeracy-more'); await page.getByRole('heading', { name: /Which group/ }).waitFor()
  expect(violations).toEqual([])

  const csp = await page.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content)
  expect(csp).toContain("script-src 'self'")
  await page.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.__inline = 1'; document.head.appendChild(s) })
  expect(await page.evaluate(() => window.__inline)).toBeUndefined()
  await expect.poll(() => violations.some((v) => v.startsWith('script-src'))).toBe(true)
  expect(errors.filter((e) => !/Content Security Policy|Refused to execute inline script/.test(e))).toEqual([])
  evidence.csp = { policy: csp, legitimateViolations: 0, injectedInlineScriptBlocked: true }
})

test('no secrets are shipped in the built JavaScript', async () => {
  const dir = join(process.cwd(), 'dist', 'assets')
  const hits = []
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const src = readFileSync(join(dir, f), 'utf8')
    for (const needle of ['service_role', 'SERVICE_ROLE', 'sb_secret', 'eyJhbGciOi']) if (src.includes(needle)) hits.push(`${f}: ${needle}`)
  }
  evidence.secretsInBundle = { scannedFiles: readdirSync(dir).filter((n) => n.endsWith('.js')).length, hits }
  expect(hits).toEqual([])
})
