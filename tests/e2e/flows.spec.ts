import { expect, test, type Page } from '@playwright/test'
import { fmtUsd, headerBalance, parseMoney, waitForHydration, watchErrors } from './helpers'

// Every test gets a fresh browser context, so localStorage starts empty and the
// demo store starts from the seed. Nothing here depends on today's date.

let errors: string[] = []

test.beforeEach(({ page }) => {
  errors = watchErrors(page)
})

test.afterEach(() => {
  expect(errors, 'console errors / page errors').toEqual([])
})

async function createCampaign(page: Page, title: string) {
  await page.goto('/en/advertiser/campaign/add/')
  await page.getByLabel('Title').fill(title)
  // Disabled until the store hydrates; click() waits for it.
  await page.getByRole('button', { name: 'Create campaign' }).click()
  await expect(page).toHaveURL(/\/en\/advertiser\/campaign\/list\/$/)
  await expect(page.getByRole('row').filter({ hasText: title })).toBeVisible()
}

test('log in, create a campaign, it survives a reload', async ({ page }) => {
  await page.goto('/en/site/login/')
  // Demo credentials are prefilled.
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/en\/advertiser\/home\/$/)
  await waitForHydration(page)

  await page.getByRole('link', { name: 'New campaign' }).click()
  await expect(page).toHaveURL(/\/en\/advertiser\/campaign\/add\/$/)
  const title = 'E2E Spring promo'
  await page.getByLabel('Title').fill(title)
  await page.getByRole('button', { name: 'Create campaign' }).click()

  await expect(page).toHaveURL(/\/en\/advertiser\/campaign\/list\/$/)
  const row = page.getByRole('row').filter({ hasText: title })
  await expect(row).toBeVisible()
  await expect(row).toContainText('Active')

  await page.reload()
  await waitForHydration(page)
  await expect(page.getByRole('row').filter({ hasText: title })).toBeVisible()
})

test('create a mobile ad block with the promo wizard: REVIEW, then ACTIVE', async ({ page }) => {
  await page.goto('/en/advertiser/mobile-banner/add/?campaign=1')
  await waitForHydration(page)

  const title = 'E2E Sticker block'
  await page.getByLabel('Title').fill(title)
  await expect(page.locator('select[name="campaign"]')).toHaveValue('1')
  await page.getByRole('textbox', { name: 'Click URL' }).fill('https://example.com/landing')
  await page.locator('select[name="mobileFormat"]').selectOption('STICKER_BOTTOM')

  // Promo wizard: format → template → constructor → save.
  await page.getByRole('button', { name: 'Load new promo' }).first().click()
  const wizard = page.getByRole('dialog')
  await expect(wizard).toBeVisible()
  await wizard.getByRole('radio', { name: 'STICKER' }).click()
  await wizard.getByRole('button', { name: 'Next' }).click()
  await wizard.getByRole('radio', { name: 'Bonus' }).click()
  await wizard.getByRole('button', { name: 'Next' }).click()
  await expect(wizard.getByLabel('Headline')).not.toHaveValue('')
  await wizard.getByRole('button', { name: 'Next' }).click()
  await expect(wizard.getByText('Ready to save')).toBeVisible()
  await wizard.getByRole('button', { name: 'Save' }).click()
  await expect(wizard).toBeHidden()

  await page.getByLabel('Price').fill('1.5')
  await page.locator('form').getByRole('button', { name: 'Save', exact: true }).click()

  await expect(page).toHaveURL(/\/en\/advertiser\/mobile-banner\/list\/$/)
  const row = page.getByRole('row').filter({ hasText: title })
  await expect(row).toContainText('On review')
  // REVIEW_MS is 4 s and the review ticker runs every second.
  await expect(row).toContainText('Active', { timeout: 6_000 })
  await expect(row).not.toContainText('On review')
})

test('recharge $1,000: pending invoice, simulate payment, header balance grows by $1,000.00', async ({ page }) => {
  await page.goto('/en/advertiser/home/')
  await waitForHydration(page)
  const before = parseMoney((await headerBalance(page).textContent()) ?? '')
  expect(before).toBeGreaterThan(4500)
  expect(before).toBeLessThan(5500)

  await page.getByRole('button', { name: 'Recharge' }).first().click()
  const modal = page.getByRole('dialog')
  await modal.getByRole('button', { name: '$1,000' }).click()
  await modal.getByRole('button', { name: 'Request invoice' }).click()
  await expect(modal.getByText(/Invoice INV-\d+ requested/)).toBeVisible()
  await modal.getByRole('link', { name: 'Open Balance' }).click()

  await expect(page).toHaveURL(/\/en\/advertiser\/profile\/balance\/$/)
  const pending = page.getByRole('row').filter({ hasText: 'Pending' })
  await expect(pending).toHaveCount(1)
  await expect(pending).toContainText('$1,000.00')
  // Requesting an invoice does not change the balance.
  await expect(headerBalance(page)).toHaveText(fmtUsd(before))

  await pending.getByRole('button', { name: 'Simulate payment' }).click()
  await expect(page.getByRole('row').filter({ hasText: 'Pending' })).toHaveCount(0)
  await expect(headerBalance(page)).toHaveText(fmtUsd(Math.round((before + 1000) * 100) / 100))
})

test('switching EN → UK on campaign edit keeps the path and the query', async ({ page }) => {
  await page.goto('/en/advertiser/campaign/edit/?id=1')
  await waitForHydration(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Edit campaign')

  await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'UK' }).first().click()

  await expect(page).toHaveURL(/\/uk\/advertiser\/campaign\/edit\/\?id=1$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Редагування кампанії')
  await expect(page).toHaveTitle('Редагування кампанії · Clickable Ads')
})

test('Reset demo data removes a created campaign', async ({ page }) => {
  const title = 'E2E Campaign to reset'
  await createCampaign(page, title)

  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Reset demo data' }).click()
  const confirm = page.getByRole('alertdialog').or(page.getByRole('dialog'))
  await expect(confirm).toContainText('Reset demo data?')
  await confirm.getByRole('button', { name: 'Reset data' }).click()

  await expect(page.getByText('Demo data restored')).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: title })).toHaveCount(0)

  // Still gone after a reload (the reset is persisted).
  await page.reload()
  await waitForHydration(page)
  await expect(page.getByRole('row').filter({ hasText: 'Welcome' }).first()).toBeVisible()
  await expect(page.getByRole('row').filter({ hasText: title })).toHaveCount(0)
})
