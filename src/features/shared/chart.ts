import type { Locale } from '@/i18n/routing'

export interface ChartTokens {
  accent: string
  ink: string
  line: string
  faint: string
}

const FALLBACK: ChartTokens = { accent: '#ff1923', ink: '#0a0a0a', line: 'rgba(10,10,10,.10)', faint: 'rgba(10,10,10,.38)' }

/** Reads the colour tokens once (SVG attributes cannot use CSS variables reliably). */
export function readChartTokens(): ChartTokens {
  if (typeof window === 'undefined') return FALLBACK
  const cs = getComputedStyle(document.documentElement)
  const v = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb
  return {
    accent: v('--color-accent', FALLBACK.accent),
    ink: v('--color-text', FALLBACK.ink),
    line: v('--color-line', FALLBACK.line),
    faint: v('--color-text-faint', FALLBACK.faint),
  }
}

export function intlTag(locale: Locale): string {
  return locale === 'uk' ? 'uk-UA' : 'en-US'
}

/** Short day label for the x axis: `Nov 26` / `26 лист.`. */
export function tickDateFormat(locale: Locale): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(intlTag(locale), { day: 'numeric', month: 'short' })
}

/** Compact y-axis numbers: `$2.8K` / `2,8 тис. $` for money, `12K` otherwise. */
export function compactFormat(locale: Locale, money: boolean): Intl.NumberFormat {
  return money
    ? new Intl.NumberFormat(intlTag(locale), {
        style: 'currency',
        currency: 'USD',
        currencyDisplay: 'narrowSymbol',
        notation: 'compact',
        maximumFractionDigits: 1,
      })
    : new Intl.NumberFormat(intlTag(locale), { notation: 'compact', maximumFractionDigits: 1 })
}

/** Y-axis width that fits compact labels (uk labels are longer). */
export function axisWidth(locale: Locale): number {
  return locale === 'uk' ? 78 : 56
}
