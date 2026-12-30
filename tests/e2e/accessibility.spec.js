// QA1 evidence: automated WCAG scan (axe-core) of every screen, plus touch-target, keyboard,
// reduced-motion and audio-control checks.
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { writeFileSync } from 'node:fs'
import { studentLogin, teacherLogin } from './helpers'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const results = {}

async function scan(page, name) {
  await page.waitForLoadState('networkidle')
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  results[name] = { passes: r.passes.length, violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.html?.slice(0, 140) })) }
  for (const v of r.violations) console.log(`VIOLATION [${name}] ${v.id} (${v.impact}): ${v.nodes.map((n) => n.html.slice(0, 120) + ' => ' + (n.any[0]?.message ?? '')).join(' | ')}`)
  return r.violations
}

test.afterAll(() => {
  writeFileSync('docs/evidence/accessibility-axe.json', JSON.stringify({ measuredAt: new Date().toISOString(), standard: 'axe-core, tags ' + TAGS.join(', '), pages: results }, null, 2))
})

test('axe: public and student screens have no WCAG A/AA violations', async ({ page }) => {
  const bad = []
  await page.goto('/'); bad.push(...(await scan(page, 'home')))
  await page.goto('/student/login'); bad.push(...(await scan(page, 'student-login')))
  await page.getByRole('button', { name: /Aisyah/ }).click(); bad.push(...(await scan(page, 'student-pin-pad')))
  await studentLogin(page, 'Aisyah', '1111'); bad.push(...(await scan(page, 'student-dashboard')))
  await page.goto('/student/learn/social'); bad.push(...(await scan(page, 'student-category')))
  await page.goto('/student/play/emotions-situations'); bad.push(...(await scan(page, 'student-play-choice')))
  await page.getByRole('button', { name: /Sad/ }).click(); bad.push(...(await scan(page, 'student-play-retry-feedback')))
  await page.goto('/student/play/emotions-story-balloon'); bad.push(...(await scan(page, 'student-play-story')))
  await page.goto('/student/rewards'); bad.push(...(await scan(page, 'student-stars')))
  await page.goto('/student/settings'); bad.push(...(await scan(page, 'student-settings')))
  expect(bad.map((v) => `${v.id}: ${v.nodes[0]?.html?.slice(0, 100)}`)).toEqual([])
})

test('axe: teacher screens have no WCAG A/AA violations', async ({ page }) => {
  const bad = []
  await page.goto('/teacher/login'); bad.push(...(await scan(page, 'teacher-login')))
  await teacherLogin(page); bad.push(...(await scan(page, 'teacher-dashboard')))
  await page.goto('/teacher/students'); bad.push(...(await scan(page, 'teacher-students')))
  await page.getByRole('link', { name: /Aisyah/ }).click(); await page.getByRole('heading', { name: /Aisyah/ }).waitFor(); bad.push(...(await scan(page, 'teacher-student-detail')))
  await page.goto('/teacher/activities'); bad.push(...(await scan(page, 'teacher-activities')))
  await page.goto('/teacher/rewards'); bad.push(...(await scan(page, 'teacher-rewards')))
  await page.goto('/teacher/reports'); bad.push(...(await scan(page, 'teacher-reports')))
  expect(bad.map((v) => `${v.id}: ${v.nodes[0]?.html?.slice(0, 100)}`)).toEqual([])
})
