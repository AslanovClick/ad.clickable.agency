import { describe, expect, test } from 'vitest'
import {
  parseNumber,
  validateDateOrder,
  validateEmail,
  validateNonNegative,
  validateNonNegativeInteger,
  validateUrl,
} from '@/lib/validation'
import { toCsv } from '@/lib/csv'
import { fmtDate, fmtDateTime, fmtMoney, fmtMoneyWhole, fmtNumber, fmtPercent } from '@/lib/format'

describe('validation (review focus 4)', () => {
  test('parseNumber', () => {
    expect(parseNumber('1,5')).toBe(1.5)
    expect(parseNumber('1.5')).toBe(1.5)
    expect(parseNumber('')).toBe(0)
    expect(parseNumber('  ')).toBe(0)
    expect(parseNumber('abc')).toBeNull()
    expect(parseNumber('1 234,5')).toBe(1234.5)
    expect(parseNumber('1,2,3')).toBeNull()
  })
  test('validateNonNegative', () => {
    expect(validateNonNegative('-1')).toBe('min')
    expect(validateNonNegative('x')).toBe('number')
    expect(validateNonNegative('')).toBeNull()
    expect(validateNonNegative('1,5')).toBeNull()
    expect(validateNonNegative('0')).toBeNull()
  })
  test('validateNonNegativeInteger', () => {
    expect(validateNonNegativeInteger('')).toBeNull()
    expect(validateNonNegativeInteger('10')).toBeNull()
    expect(validateNonNegativeInteger('1.5')).toBe('integer')
    expect(validateNonNegativeInteger('1,5')).toBe('integer')
    expect(validateNonNegativeInteger('-1')).toBe('min')
    expect(validateNonNegativeInteger('x')).toBe('number')
  })
  test('validateUrl', () => {
    expect(validateUrl('https://site.com/?cid={click_id}')).toBeNull()
    expect(validateUrl('site.com')).toBe('url')
    expect(validateUrl('')).toBe('required')
    expect(validateUrl('ftp://site.com')).toBe('url')
    expect(validateUrl('http://')).toBe('url')
  })
  test('validateDateOrder', () => {
    expect(validateDateOrder('2026-12-01T00:00', '2026-11-01T00:00')).toBe('dateOrder')
    expect(validateDateOrder('2026-11-01T00:00', '2026-12-01T00:00')).toBeNull()
    expect(validateDateOrder(null, '2026-12-01T00:00')).toBeNull()
  })
  test('validateEmail', () => {
    expect(validateEmail('')).toBe('required')
    expect(validateEmail('a@b')).toBe('email')
    expect(validateEmail('demo@clickable.agency')).toBeNull()
  })
})

describe('csv', () => {
  test('quotes and BOM', () => {
    expect(toCsv(['a', 'b'], [['x,y', 'he said "hi"']])).toBe('﻿a,b\r\n"x,y","he said ""hi"""')
  })
  test('non-finite numbers become 0', () => {
    expect(toCsv(['n'], [[NaN], [Infinity], [1.5]])).toBe('﻿n\r\n0\r\n0\r\n1.5')
  })
})

describe('format', () => {
  test('money', () => {
    expect(fmtMoney(1234.5, 'en')).toBe('$1,234.50')
    expect(fmtMoney(1234.5, 'uk')).toBe('1 234,50 $')
    expect(fmtMoneyWhole(1000, 'en')).toBe('$1,000')
  })
  test('non-finite values render as zero', () => {
    for (const loc of ['en', 'uk'] as const) {
      expect(fmtMoney(0 / 1, loc)).not.toContain('NaN')
      expect(fmtMoney(NaN, loc)).not.toMatch(/NaN|∞/)
      expect(fmtNumber(Infinity, loc)).toBe('0')
      expect(fmtPercent(NaN, loc)).toBe(loc === 'en' ? '0.00%' : '0,00%')
    }
    expect(fmtMoney(-0, 'en')).toBe('$0.00')
  })
  test('dates', () => {
    expect(fmtDate('2026-11-26', 'en')).toBe('Nov 26, 2026')
    expect(fmtDate('2026-11-26', 'uk')).toBe('26.11.2026')
    expect(fmtDateTime('2026-11-26T09:05:00', 'en')).toBe('Nov 26, 2026 09:05')
    expect(fmtDate('garbage', 'en')).toBe('')
  })
})
