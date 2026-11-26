'use client'

import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { StatRow } from '@/lib/data/stats'
import { useDemo } from '@/lib/data/store'
import type { Dimension, FormatKey, Metric, StatColumn } from '@/lib/data/types'
import type { Locale } from '@/i18n/routing'
import { fmtMoney, fmtNumber } from '@/lib/format'
import { useCountryNames } from '../shared/geo'
import { MONEY_METRICS, SHOW_BASED_METRICS } from './columns'

const INTL_TAG: Record<Locale, string> = { en: 'en-US', uk: 'uk-UA' }

export interface StatsLabels {
  locale: Locale
  column: (c: StatColumn) => string
  /** Plain text of a dimension value (table sort, CSV, chips). */
  dimensionText: (d: Dimension, v: string | number | undefined) => string
  /** Formatted metric for the UI. */
  metricText: (m: Metric, v: number) => string
  /** Raw metric value for CSV (2 decimals for money and CTR). */
  metricRaw: (m: Metric, v: number) => number
  /** True when a show-based metric (Shows, CTR, CPM) means nothing for the row (clickunder row on Summary). */
  notApplicable: (m: Metric, row: StatRow) => boolean
  campaignName: (id: number) => string
  adBlockName: (id: number) => string
  countryName: (code: string) => string
  formatName: (type: FormatKey) => string
}

/** Column headers and value formatting shared by the table, KPIs, chart and CSV. */
export function useStatsLabels(): StatsLabels {
  const t = useTranslations('statistics')
  const tf = useTranslations('formats')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const campaigns = useDemo((s) => s.campaigns)
  const adBlocks = useDemo((s) => s.adBlocks)
  const countries = useCountryNames()

  return useMemo(() => {
    const campaignById = new Map(campaigns.map((c) => [c.id, c.title]))
    const blockById = new Map(adBlocks.map((b) => [b.id, b.title]))
    const pct = new Intl.NumberFormat(INTL_TAG[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const campaignName = (id: number) => campaignById.get(id) ?? `#${id}`
    const adBlockName = (id: number) => blockById.get(id) ?? `#${id}`
    const countryName = (code: string) => countries.get(code) ?? code
    const formatName = (type: FormatKey) => tf(type)

    const dimensionText = (d: Dimension, v: string | number | undefined): string => {
      if (v === undefined || v === '') return ''
      switch (d) {
        case 'date':
          return String(v)
        case 'type':
          return formatName(v as FormatKey)
        case 'format':
          return t.has(`mobileFormats.${v}`) ? t(`mobileFormats.${v}`) : String(v)
        case 'campaign':
          return campaignName(Number(v))
        case 'adBlock':
          return adBlockName(Number(v))
        case 'place':
          return String(v)
        case 'geo':
          return countryName(String(v))
      }
    }

    return {
      locale,
      column: (c) => t(`columns.${c}`),
      dimensionText,
      metricText: (m, v) => {
        if (MONEY_METRICS.has(m)) return fmtMoney(v, locale)
        if (m === 'ctr') return pct.format(Number.isFinite(v) ? v : 0)
        return fmtNumber(v, locale)
      },
      metricRaw: (m, v) => (Number.isFinite(v) ? (m === 'ctr' || MONEY_METRICS.has(m) ? Math.round(v * 100) / 100 : v) : 0),
      notApplicable: (m, row) => SHOW_BASED_METRICS.has(m) && row.key.type === 'clickunder',
      campaignName,
      adBlockName,
      countryName,
      formatName,
    }
  }, [t, tf, locale, campaigns, adBlocks, countries])
}
