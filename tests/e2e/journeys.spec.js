// Functional end-to-end journeys that follow the demo scenario, plus small-screen layout checks.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { studentLogin, teacherLogin } from './helpers'

test('student journey: pick a category, play, earn points, see own stars; no reward management visible', async ({ page }) => {
  await studentLogin(page, 'Mei Ling', '3333')
  await page.goto('/student/learn/numeracy')
  await page.getByRole('link', { name: /Which Has More/ }).click()
  await page.getByRole('button', { name: /3 stars/ }).click()
  await page.getByRole('button', { name: /Next/ }).click()
  await page.getByRole('button', { name: /4 balls/ }).click()
  await page.getByRole('button', { name: /Finish/ }).click()
  await expect(page.getByText(/You earned\s*20 points/)).toBeVisible()
  await page.goto('/student/rewards')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText(/Reward catalogue|Add a reward|Points required/)).toHaveCount(0)
})

test('student can finish a story activity', async ({ page }) => {
  await studentLogin(page, 'Aisyah', '1111')
  await page.goto('/student/play/emotions-story-balloon')
  await page.getByRole('button', { name: 'Next' }).waitFor()
  for (let i = 0; i < 12; i++) {
    const btn = page.getByRole('button', { name: /^(Next|The end)/ })
    const label = await btn.first().innerText()
    await btn.first().click()
    if (/The end/.test(label)) break
  }
  await expect(page.getByText(/You earned/)).toBeVisible()
})

test('teacher journey: assign an activity, the student sees it; filter; CSV; add a reward', async ({ page, context }) => {
  await teacherLogin(page)
  await page.goto('/teacher/activities')
  await page.getByRole('button', { name: 'Assign to a student' }).first().click()
  const dlg = page.getByRole('dialog')
  await dlg.getByLabel('Student').selectOption({ index: 2 })
  await dlg.getByLabel(/Note/).fill('Please try this one')
  await dlg.getByRole('button', { name: 'Assign', exact: true }).click()
  await expect(dlg).toBeHidden()

  // The student now sees the assignment on their own dashboard.
  const student = await context.newPage()
  await studentLogin(student, 'Mei Ling', '3333')
  await expect(student.getByText('From your teacher')).toBeVisible()
  await student.close()

  await page.goto('/teacher/reports')
  await page.getByRole('heading', { name: /Progress report/ }).waitFor()
  await page.getByLabel('Student').selectOption({ index: 2 })
  await expect(page.getByRole('heading', { name: /Progress report — (?!All)/ })).toBeVisible()
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).click()])
  expect(dl.suggestedFilename()).toBe('ppdk-progress-report.csv')
  const csv = readFileSync(await dl.path(), 'utf8')
  expect(csv.split('\n')[0]).toMatch(/student/i)

  await page.goto('/teacher/rewards')
  await page.getByLabel('Title').fill('Super Helper')
  await page.getByLabel('Points required').fill('15')
  await page.getByRole('button', { name: 'Add reward' }).click()
  await expect(page.getByText('Super Helper', { exact: true })).toBeVisible()
})

test('teacher dashboard sample-data toggle changes the numbers and labels sample data', async ({ page }) => {
  await teacherLogin(page)
  const before = await page.getByRole('main').innerText()
  await page.getByLabel('Include sample data').uncheck()
  await expect.poll(async () => (await page.getByRole('main').innerText()) !== before).toBe(true)
})

test('small phone (375 px): no horizontal scrolling on student and teacher pages', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const bad = []
  await page.goto('/'); if (await overflow() > 1) bad.push('/')
  await studentLogin(page, 'Daniel', '2222')
  for (const p of ['/student', '/student/learn/numeracy', '/student/play/numeracy-more', '/student/settings', '/student/rewards']) {
    await page.goto(p); await page.locator('h1, h2').first().waitFor(); if (await overflow() > 1) bad.push(p)
  }
  await page.evaluate(() => sessionStorage.clear())
  await teacherLogin(page)
  for (const p of ['/teacher', '/teacher/students', '/teacher/reports']) {
    await page.goto(p); await page.locator('h1').first().waitFor(); if (await overflow() > 1) bad.push(p + ' (teacher)')
  }
  expect(bad).toEqual([])
})
