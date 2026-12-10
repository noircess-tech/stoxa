import { expect, test } from '@playwright/test'

test('Username sign-in sends either the username or registered email to the live API route', async ({ page }) => {
  await page.route('**/api/auth/organisation/session', route => route.fulfill({ status: 401 }))
  const submitted = []
  await page.route('**/api/auth/organisation/login', route => {
    submitted.push(route.request().postDataJSON())
    return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ code: 'INVALID_CREDENTIALS' }) })
  })
  await page.goto('/auth/login')

  for (const identifier of ['Store.Owner', 'Owner@Example.com']) {
    await page.getByLabel('Username').fill(identifier)
    await page.getByLabel('Password', { exact: true }).fill('WrongPassword1!')
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()
    await expect(page.getByText('Check your username or email and password, then try again.')).toBeVisible()
  }

  expect(submitted).toEqual([
    { username: 'store.owner', password: 'WrongPassword1!', signInAsAdmin: false },
    { username: 'owner@example.com', password: 'WrongPassword1!', signInAsAdmin: false },
  ])
})
