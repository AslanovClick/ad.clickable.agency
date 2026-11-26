import { expect, type Page } from '@playwright/test'
import en from '../../messages/en.json'
import uk from '../../messages/uk.json'

/**
 * Collects real runtime errors: `console.error` and uncaught page errors.
 *
 * Ignored: "Failed to load resource" for RSC segment payloads (`*.txt`, the
 * client router's prefetch files) and favicons. Those are network 404s that
 * some static servers produce; navigation falls back to a full page load and
 * nothing breaks.
 */
export function watchErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    const url = msg.location().url ?? ''
    if (/Failed to load resource/.test(msg.text()) && (/\.txt(\?|$)/.test(url) || /favicon|icon\.svg/.test(url))) return
    errors.push(`console.error: ${msg.text()}${url ? ` (${url})` : ''}`)
  })
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  return errors
}

export type Locale = 'en' | 'uk'
export const messages = { en, uk }

/** Balance value in the top bar ("Account finances" strip). */
export const headerBalance = (page: Page, locale: Locale = 'en') =>
  page.locator(`dl[aria-label="${messages[locale].shell.finance}"] dd`).first()

/** Waits until the persisted demo store has hydrated (the top bar shows money instead of skeletons). */
export async function waitForHydration(page: Page, locale: Locale = 'en') {
  await expect(headerBalance(page, locale)).toContainText('$', { timeout: 10_000 })
}

/** "$4,626.09" / "4 626,09 $" → 4626.09 */
export function parseMoney(text: string, locale: Locale = 'en'): number {
  const cleaned = locale === 'en' ? text.replace(/[^0-9.-]/g, '') : text.replace(/[^0-9,-]/g, '').replace(',', '.')
  return Number(cleaned)
}

export const fmtUsd = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' }).format(n)

// ---- "raw message key" detection -------------------------------------------

// Lower-case first letter, then camelCase allowed: catches `generalSettings.title`
// (next-intl prints missing keys as `namespace.key`).
const KEY_RE = /\b[a-z][a-zA-Z]*\.[a-zA-Z]+\b/g

/** Second-level parts that make `word.word` a domain, not a message key. */
const DOMAIN_TLDS = new Set([
  'agency', 'com', 'net', 'org', 'io', 'ua', 'de', 'pl', 'kz', 'eu', 'at', 'ch', 'uk', 'co', 'app', 'info', 'biz',
  'tv', 'me', 'bet', 'casino', 'games', 'xyz', 'online', 'site', 'pro',
])

/** Abbreviations that look like `a.b`. */
const ABBREVIATIONS = new Set(['e.g', 'i.e'])

/**
 * Finds strings that look like untranslated message keys (`campaigns.title`,
 * `form.nav.basics`) in visible text. Domains (clickable.agency,
 * example-casino.com), e-mail addresses, URLs and file names are allowed.
 */
export function findRawKeys(text: string): string[] {
  const found: string[] = []
  for (const token of text.split(/\s+/)) {
    if (!token) continue
    if (token.includes('@') || /^[("«]?https?:\/\//.test(token)) continue // e-mail, URL
    if (/\.(mp4|webm|mov|png|jpe?g|webp|gif|svg|csv|pdf|xlsx?|txt|html)\b/i.test(token)) continue // file name
    // Drop host names (ad.clickable.agency, track.example-casino.com) before looking for keys.
    const rest = token.replace(/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.([a-z]{2,})\b/gi, (host: string, tld: string) =>
      DOMAIN_TLDS.has(tld.toLowerCase()) ? ' ' : host,
    )
    for (const m of rest.matchAll(KEY_RE)) {
      if (ABBREVIATIONS.has(m[0])) continue
      found.push(token)
    }
  }
  return found
}

/** Visible text problems: raw keys, NaN, undefined, Infinity. */
export async function visibleTextProblems(page: Page): Promise<string[]> {
  const text = await page.evaluate(() => document.body.innerText)
  const problems: string[] = []
  for (const k of findRawKeys(text)) problems.push(`raw key? "${k}"`)
  for (const bad of ['NaN', 'undefined', 'Infinity', 'null']) {
    if (new RegExp(`\\b${bad}\\b`).test(text)) problems.push(`"${bad}" in visible text`)
  }
  return problems
}
