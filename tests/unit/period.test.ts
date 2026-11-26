import { describe, expect, test } from 'vitest'
import { daysOf, presetRange, previousRange } from '@/lib/period'

const today = new Date('2026-11-26T12:00:00') // Thursday

describe('presetRange', () => {
  test('presets for 2026-11-26', () => {
    expect(presetRange('today', today)).toEqual({ from: '2026-11-26', to: '2026-11-26' })
    expect(presetRange('yesterday', today)).toEqual({ from: '2026-11-25', to: '2026-11-25' })
    expect(presetRange('currentWeek', today)).toEqual({ from: '2026-11-23', to: '2026-11-26' })
    expect(presetRange('lastWeek', today)).toEqual({ from: '2026-11-16', to: '2026-11-22' })
    expect(presetRange('thisMonth', today)).toEqual({ from: '2026-11-01', to: '2026-11-26' })
    expect(presetRange('lastMonth', today)).toEqual({ from: '2026-10-01', to: '2026-10-31' })
    expect(presetRange('last30', today)).toEqual({ from: '2026-10-28', to: '2026-11-26' })
  })
})

describe('previousRange and daysOf', () => {
  test('previous equal-length period', () => {
    expect(previousRange({ from: '2026-11-20', to: '2026-11-26' })).toEqual({
      from: '2026-11-13',
      to: '2026-11-19',
    })
  })
  test('daysOf is inclusive', () => {
    expect(daysOf({ from: '2026-11-24', to: '2026-11-26' })).toEqual(['2026-11-24', '2026-11-25', '2026-11-26'])
  })
})
