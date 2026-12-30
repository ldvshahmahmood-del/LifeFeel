export async function studentLogin(page, name, pin) {
  await page.goto('/student/login')
  await page.getByRole('button', { name: new RegExp(name) }).click()
  for (const d of pin) await page.getByRole('button', { name: d, exact: true }).click()
  await page.getByRole('heading', { name: new RegExp(`Hello, ${name}`) }).waitFor()
}

export async function teacherLogin(page) {
  await page.goto('/teacher/login')
  await page.getByLabel('Username').fill('teacher.nadia')
  await page.getByLabel('Password').fill('Teach-2026')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByRole('heading', { name: 'Class overview' }).waitFor()
}

export const outboxItems = (page) =>
  page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('ppdk-offline')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const req = open.result.transaction('outbox').objectStore('outbox').getAll()
      req.onsuccess = () => resolve(req.result.map((i) => ({ id: i.id, status: i.status, tries: i.tries })))
    }
  }))

// Attempts the demo "server" (browser storage) has actually received.
export const serverAttempts = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('ppdk.demo.db.v1')).attempts.filter((a) => !a.isSample).map((a) => a.id))

export async function playNumeracyMore(page) {
  await page.getByRole('button', { name: /3 stars/ }).click()
  await page.getByRole('button', { name: /Next/ }).click()
  await page.getByRole('button', { name: /4 balls/ }).click()
  await page.getByRole('button', { name: /Finish/ }).click()
  await page.getByText(/You earned/).waitFor()
}
