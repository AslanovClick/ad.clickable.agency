'use client'

import { useMemo } from 'react'
import { useLocale } from 'next-intl'
import { COUNTRIES } from '@/lib/data/reference'
import type { Region } from '@/lib/data/types'

/** `form.regions.*` key of a region ("North America" -> "NorthAmerica"). */
export const regionKey = (r: Region) => r.replace(/\s+/g, '')

/** Flag emoji of an ISO 3166-1 alpha-2 code ("US" -> regional indicators U+1F1FA U+1F1F8). */
export function flagEmoji(code: string): string {
  const cc = code.toUpperCase()
  if (!/^[A-Z]{2}$/.test(cc)) return ''
  return String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
}

/** Country names in the interface language (Intl), falling back to the English title. */
export function useCountryNames(): Map<string, string> {
  const locale = useLocale()
  return useMemo(() => {
    let names: Intl.DisplayNames | null = null
    try {
      names = new Intl.DisplayNames([locale === 'uk' ? 'uk' : 'en'], { type: 'region', fallback: 'none' })
    } catch {
      names = null
    }
    const map = new Map<string, string>()
    for (const c of COUNTRIES) {
      let label: string | undefined
      try {
        label = names?.of(c.code) ?? undefined
      } catch {
        label = undefined
      }
      map.set(c.code, locale === 'en' || !label ? c.title : label)
    }
    return map
  }, [locale])
}
