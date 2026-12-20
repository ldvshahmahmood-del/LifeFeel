// QA3 evidence: open the app, disconnect, complete an activity, verify it is stored locally,
// reconnect, verify it synchronises exactly once and the teacher can see it.
import { test, expect } from '@playwright/test'
import { studentLogin, teacherLogin, outboxItems, serverAttempts, playNumeracyMore } from './helpers'

test('offline resilience: finish an activity with no network, then sync exactly once on reconnect', async ({ page, context }) => {
  // 1. Open the application online and let the service worker take control.
  await studentLogin(page, 'Mei Ling', '3333')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const pointsBefore = Number((await page.getByText(/ points$/).first().innerText()).split(' ')[0])
  expect(await serverAttempts(page)).toEqual([])

  // 2. Disconnect the network.
  await context.setOffline(true)
  await expect(page.getByTestId('connection-banner')).toHaveAttribute('data-online', 'false')
  await expect(page.getByText(/No internet/)).toBeVisible()

  // The shell and the lazy-loaded activity chunk must come from the service-worker cache:
  // a full page load of a deep link while offline.
  await page.goto('/student/play/numeracy-more')
  await expect(page.getByRole('heading', { name: 'Which Has More?' })).toBeVisible()

  // 3. Complete an activity.
  await playNumeracyMore(page)
  await expect(page.getByText(/Saved on this device/)).toBeVisible()

  // 4. The result is stored locally (IndexedDB outbox) and has NOT reached the server.
  const queued = await outboxItems(page)
  expect(queued).toHaveLength(1)
  expect(queued[0].status).toBe('pending')
  expect(await serverAttempts(page)).toEqual([])
  await expect(page.getByTestId('connection-banner')).toHaveAttribute('data-pending', '1')

  // The dashboard already shows the new points (merged from the outbox), still offline.
  await page.getByRole('link', { name: 'Home' }).first().click()
  await expect(page.getByText(`${pointsBefore + 20} points`, { exact: true })).toBeVisible()

  // Durability: a reload while offline must not lose the queued result.
  await page.reload()
  await expect(page.getByRole('heading', { name: /Hello, Mei Ling/ })).toBeVisible()
  expect(await outboxItems(page)).toHaveLength(1)

  // 5. Reconnect. (Extra 'online' events simulate flaky Wi-Fi: they must not create duplicates.)
  await context.setOffline(false)
  await page.evaluate(() => { for (let i = 0; i < 4; i++) window.dispatchEvent(new Event('online')) })

  // 6. The result synchronises exactly once.
  await expect(page.getByTestId('connection-banner')).toHaveAttribute('data-pending', '0', { timeout: 15_000 })
  await expect.poll(() => outboxItems(page)).toEqual([])
  const received = await serverAttempts(page)
  expect(received).toEqual([queued[0].id])

  // 7. The teacher sees the synchronised result as a real (non-sample) record.
  await page.getByRole('button', { name: /Bye/ }).click()
  await teacherLogin(page)
  await page.getByLabel('Include sample data').uncheck()
  await expect(page.getByLabel('Key figures')).toContainText('Completed activities')
  await expect(page.getByLabel('Key figures').getByText('1', { exact: true }).first()).toBeVisible()
  await expect(page.getByText(/Mei Ling finished Which Has More\?/)).toBeVisible()
})

