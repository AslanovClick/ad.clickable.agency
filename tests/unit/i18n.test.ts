import { describe, expect, test } from 'vitest'
import en from '../../messages/en.json'
import uk from '../../messages/uk.json'
import { switchLocalePath } from '@/i18n/switchLocale'

type Tree = { [k: string]: string | Tree }

const keys = (o: Tree, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, p + k + '.') : [p + k]))
const valueAt = (m: Tree, key: string): unknown =>
  key.split('.').reduce<unknown>((a, s) => (a as Tree)[s], m)

describe('messages', () => {
  test('en and uk have identical keys', () => {
    expect(keys(uk as Tree).sort()).toEqual(keys(en as Tree).sort())
  })

  test('no empty strings', () => {
    for (const m of [en, uk] as Tree[]) for (const k of keys(m)) expect(valueAt(m, k), k).not.toBe('')
  })
})

describe('switchLocalePath', () => {
  test('keeps path and query', () => {
    expect(switchLocalePath('/en/advertiser/campaign/edit/', '?id=3', 'uk')).toBe(
      '/uk/advertiser/campaign/edit/?id=3',
    )
    expect(switchLocalePath('/uk/advertiser/home/', '', 'en')).toBe('/en/advertiser/home/')
    expect(switchLocalePath('/en/', '', 'uk')).toBe('/uk/')
  })

  test('review focus 5: query without leading question mark is normalised', () => {
    expect(switchLocalePath('/en/advertiser/campaign/edit/', 'id=3', 'uk')).toBe(
      '/uk/advertiser/campaign/edit/?id=3',
    )
    expect(switchLocalePath('/en/advertiser/campaign/edit/', '?', 'uk')).toBe('/uk/advertiser/campaign/edit/')
  })
})
