import { format, parseISO, isValid } from 'date-fns'
import { enUS, uk } from 'date-fns/locale'
import type { Locale } from '../i18n/routing'

const INTL_TAG: Record<Locale, string> = { en: 'en-US', uk: 'uk-UA' }
const DATE_LOCALE = { en: enUS, uk } as const

/** Non-finite inputs (NaN, ±Infinity) render as 0; -0 renders as 0. */
function safe(v: number): number {
  return Number.isFinite(v) && v !== 0 ? v : 0
}

export function fmtMoney(v: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_TAG[locale], {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe(v))
}

/** Whole-dollar amounts without cents (quick amounts, limits in hints): `$1,000`. */
export function fmtMoneyWhole(v: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_TAG[locale], {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe(v))
}

export function fmtNumber(v: number, locale: Locale, digits = 0): string {
  return new Intl.NumberFormat(INTL_TAG[locale], {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(safe(v))
}

/** `v` is already expressed in percent (12.5 means 12.5%). */
export function fmtPercent(v: number, locale: Locale): string {
  const n = new Intl.NumberFormat(INTL_TAG[locale], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe(v))
  return `${n}%`
}

function fmtWithPattern(iso: string, locale: Locale, pattern: string): string {
  const d = parseISO(iso)
  if (!isValid(d)) return ''
  return format(d, pattern, { locale: DATE_LOCALE[locale] })
}

export function fmtDate(iso: string, locale: Locale): string {
  return fmtWithPattern(iso, locale, locale === 'uk' ? 'dd.MM.yyyy' : 'MMM d, yyyy')
}

export function fmtDateTime(iso: string, locale: Locale): string {
  return fmtWithPattern(iso, locale, locale === 'uk' ? 'dd.MM.yyyy HH:mm' : 'MMM d, yyyy HH:mm')
}
