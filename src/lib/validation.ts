export type FieldError =
  | 'required'
  | 'url'
  | 'number'
  | 'min'
  | 'integer'
  | 'dateOrder'
  | 'passwordMatch'
  | 'passwordLength'
  | 'email'

/**
 * Parses a user-entered number. Accepts surrounding spaces, a single ',' or '.'
 * as decimal separator, and spaces / NBSP as thousands separators.
 * Empty input is 0; anything malformed is null.
 */
export function parseNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  const normalized = trimmed.replace(/[\s\u00A0]/g, '').replace(',', '.')
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(normalized)) return null
  const n = Number(normalized)
  return Number.isFinite(n) ? n : null
}

/** Macros such as `{click_id}` are allowed; they are replaced before validation. */
const MACRO = /\{\w+\}/g

export function validateUrl(v: string): FieldError | null {
  const s = v.trim()
  if (s === '') return 'required'
  const probe = s.replace(MACRO, 'macro')
  if (!/^https?:\/\/[^\s/?#]+/i.test(probe)) return 'url'
  try {
    const u = new URL(probe)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return 'url'
    if (!u.hostname) return 'url'
  } catch {
    return 'url'
  }
  return null
}

export function validateNonNegative(raw: string): FieldError | null {
  if (raw.trim() === '') return null
  const n = parseNumber(raw)
  if (n === null) return 'number'
  if (n < 0) return 'min'
  return null
}

/**
 * Whole, non-negative numbers (click and show limits). Empty is fine (means 0);
 * '1.5' / '1,5' -> 'integer', '-1' -> 'min', 'x' -> 'number'.
 */
export function validateNonNegativeInteger(raw: string): FieldError | null {
  if (raw.trim() === '') return null
  const n = parseNumber(raw)
  if (n === null) return 'number'
  if (n < 0) return 'min'
  if (!Number.isInteger(n)) return 'integer'
  return null
}

/** Empty dates are not compared. Finish earlier than start is an error. */
export function validateDateOrder(start: string | null, finish: string | null): FieldError | null {
  if (!start || !finish) return null
  const s = Date.parse(start)
  const f = Date.parse(finish)
  if (Number.isNaN(s) || Number.isNaN(f)) return null
  return f < s ? 'dateOrder' : null
}

/** Loose e-mail check: something@domain.tld, no spaces. Empty is 'required'. */
export function validateEmail(v: string): FieldError | null {
  const s = v.trim()
  if (s === '') return 'required'
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? null : 'email'
}
