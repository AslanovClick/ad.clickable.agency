import { describe, expect, test } from 'vitest'
import { BROWSERS, COUNTRIES, REGIONS, countriesByRegion } from '@/lib/data/reference'
import { FORMATS } from '@/lib/data/formats'

describe('reference lists', () => {
  test('country list', () => {
    expect(COUNTRIES).toHaveLength(131)
    expect(COUNTRIES.find((c) => c.code === 'UA')?.region).toBe('CIS')
    expect(COUNTRIES.find((c) => c.code === 'RU')?.region).toBe('Russia')
    expect(COUNTRIES.find((c) => c.code === 'DE')?.region).toBe('Europe')
    expect(COUNTRIES.find((c) => c.code === 'BR')?.region).toBe('South America')
  })

  test('regions', () => {
    expect(REGIONS).toEqual([
      'Russia',
      'CIS',
      'Africa',
      'Asia',
      'Europe',
      'North America',
      'Oceania',
      'South America',
      'Other',
    ])
    expect(countriesByRegion().CIS).toHaveLength(9)
  })

  test('browsers', () => {
    expect(BROWSERS).toContain('MiuiBrowser')
    expect(BROWSERS).toHaveLength(10)
  })
})

describe('format metadata', () => {
  test('clickunder limit tabs are clicks and budget', () => {
    expect(FORMATS.clickunder.limitTabs).toEqual(['clicks', 'budget'])
  })
  test('brand-logo supports CLOCK devices', () => {
    expect(FORMATS['brand-logo'].devices).toContain('CLOCK')
  })
  test('video cannot be added from a campaign', () => {
    expect(FORMATS.video.canAddFromCampaign).toBe(false)
  })
})
