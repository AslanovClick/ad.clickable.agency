import referenceLists from './reference-lists.json'
import type { Region } from './types'

export interface Country {
  code: string
  title: string
  region: Region
}

export const COUNTRIES: Country[] = referenceLists.countries as Country[]

export const REGIONS: Region[] = referenceLists.geoRegions as Region[]

export const OS_LIST: string[] = referenceLists.os

export const BROWSERS: string[] = referenceLists.browsers

export const CATEGORY_TREE: Record<string, string[]> = referenceLists.category

export const SYSTEM_MARKERS: string[] = [
  'ADULT',
  'GAMBLING',
  'BETTING',
  'ALCOHOL',
  'NOTIFY',
  'ANNOYING',
  'SOUND',
  'VIDEO',
  'VIDEO_AD_CODE',
  'INSTALLS',
  'PRODUCTS',
  'MEDICINE',
  'DATING',
  'CRYPTO',
  'NUTRA',
  'SWEEPSTAKES',
  'FINANCE',
  'OTHER',
]

export const CREATIVE_LANGUAGES: string[] = [
  'No text',
  'Azerbaijani',
  'Belarusian',
  'English',
  'French',
  'German',
  'Hungarian',
  'Kazakh',
  'Latvian',
  'Lithuanian',
  'Polish',
  'Portugal',
  'Romanian',
  'Russian',
  'Spanish',
  'Ukrainian',
]

export function countriesByRegion(): Record<Region, Country[]> {
  const out = {} as Record<Region, Country[]>
  for (const region of REGIONS) out[region] = []
  for (const country of COUNTRIES) {
    ;(out[country.region] ??= []).push(country)
  }
  return out
}
