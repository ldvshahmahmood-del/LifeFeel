// QA2 evidence in the browser: the Sorting module (added without editing existing files) appears and is playable.
import { test, expect } from '@playwright/test'
import { studentLogin } from './helpers'

test('the newly added Sorting module appears in its category and can be completed end to end', async ({ page }) => {
  await studentLogin(page, 'Daniel', '2222')
  await page.goto('/student/learn/cognitive')
  await page.getByRole('link', { name: /Land or Water\?/ }).click()
  for (const [bin, last] of [['Land', 0], ['Water', 0], ['Land', 0], ['Water', 0], ['Water', 1]]) {
    await page.getByRole('button', { name: new RegExp(bin) }).click()
    await page.getByRole('button', { name: last ? /Finish/ : /Next/ }).click()
  }
  await expect(page.getByText(/You earned\s*50 points/)).toBeVisible()
})
