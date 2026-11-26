import { expect, test } from '@playwright/test'
import { findRawKeys, messages, visibleTextProblems, waitForHydration, watchErrors, type Locale } from './helpers'

/** First seed ad block of each format (seed ids 1–20 in a fixed order). */
const FIRST_ID = { 'mobile-banner': 1, clickunder: 3, video: 6, 'brand-logo': 9 } as const
const FORMATS = Object.keys(FIRST_ID) as (keyof typeof FIRST_ID)[]

const SITE_ROUTES = ['site/login/', 'site/signup/', 'site/forgot-password/']

const ADVERTISER_ROUTES = [
  'advertiser/home/',
  'advertiser/campaign/list/',
  'advertiser/campaign/add/',
  'advertiser/campaign/edit/?id=1',
  'advertiser/campaign/traffic/?id=1',
  ...FORMATS.flatMap((f) => [
    `advertiser/${f}/list/`,
    `advertiser/${f}/add/`,
    `advertiser/${f}/edit/?id=${FIRST_ID[f]}`,
  ]),
  'advertiser/general-settings/index/',
  ...['summary', ...FORMATS].map((type) => `advertiser/statistics/${type}/`),
  'advertiser/message/list/',
  'advertiser/profile/balance/',
  'advertiser/profile/index/',
]

test.describe('raw key detector', () => {
  test('flags message keys but not domains, e-mails, files or numbers', () => {
    expect(findRawKeys('Missing campaigns.title here and form.nav.basics')).toEqual(['campaigns.title', 'form.nav.basics'])
    expect(findRawKeys('generalSettings.title adblocks.add.mobile-banner')).toEqual([
      'generalSettings.title',
      'adblocks.add.mobile-banner',
    ])
    expect(
      findRawKeys(
        'demo@clickable.agency ad.clickable.agency example-casino.com https://example.com/landing?x=1 logo-casino.mp4 4,626.09 1.5 e.g. INV-1000',
      ),
    ).toEqual([])
  })
})

for (const locale of ['en', 'uk'] as Locale[]) {
  test.describe(`routes (${locale})`, () => {
    for (const route of [...SITE_ROUTES, ...ADVERTISER_ROUTES]) {
      test(`/${locale}/${route}`, async ({ page }) => {
        const errors = watchErrors(page)
        const response = await page.goto(`/${locale}/${route}`)
        expect(response?.status(), 'HTTP status').toBe(200)
        await expect(page.locator('html')).toHaveAttribute('lang', locale)
        await expect(page).toHaveTitle(/ · Clickable Ads$/)
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')

        if (route.startsWith('advertiser/')) await waitForHydration(page, locale)
        await page.waitForLoadState('networkidle')
        // Statistics and the dashboard show an artificial 300 ms skeleton after hydration.
        await page.waitForTimeout(500)

        await expect(page.locator('h1').first()).toBeVisible()
        expect(await visibleTextProblems(page)).toEqual([])
        if (route.includes('?id=')) {
          // The seed record must load, not the "not found" empty state.
          const m = messages[locale]
          const body = page.locator('body')
          for (const text of [m.campaigns.notFound, m.adblocks.notFound, m.common.notFound]) {
            await expect(body).not.toContainText(text)
          }
        }
        expect(errors).toEqual([])
      })
    }
  })
}

test('/ redirects to the English login page', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await expect(page).toHaveURL(/\/en\/site\/login\/$/)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  expect(errors).toEqual([])
})
