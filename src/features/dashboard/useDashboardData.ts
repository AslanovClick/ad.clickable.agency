'use client'

import { useEffect, useMemo, useState } from 'react'
import { subDays } from 'date-fns'
import { FORMAT_KEYS } from '@/lib/data/formats'
import { round2 } from '@/lib/data/random'
import { aggregate, totals, type StatFact, type StatRow } from '@/lib/data/stats'
import { getToday, useDemoHydrated, useFacts } from '@/lib/data/store'
import type { FormatKey } from '@/lib/data/types'
import { daysOf, previousRange, toIsoDate } from '@/lib/period'

export type DashboardPeriod = 7 | 30 | 90
export const DASHBOARD_PERIODS: readonly DashboardPeriod[] = [7, 30, 90]
export const DEFAULT_DASHBOARD_PERIOD: DashboardPeriod = 30

/** Artificial "server" delay after switching the period. */
export const DASHBOARD_LOADING_MS = 300

/** Formats that have shows (clickunder has none), used for Shows and CTR. */
export const DISPLAY_FORMATS: FormatKey[] = ['mobile-banner', 'video', 'brand-logo']

/** Days for the balance runway average. */
export const RUNWAY_AVG_DAYS = 7

export interface Range {
  from: string
  to: string
}

/** The last `days` days ending today (inclusive). */
export function lastDays(days: number, today: Date): Range {
  return { from: toIsoDate(subDays(today, days - 1)), to: toIsoDate(today) }
}

export interface DashboardKpis {
  costs: number
  /** Shows of display formats (clickunder has none). */
  shows: number
  clicks: number
  /** Clicks / shows × 100 of the display formats only. */
  ctr: number
  leads: number
  /** costs / leads; `null` without leads. */
  ecpa: number | null
}

export function dashboardKpis(facts: StatFact[], range: Range): DashboardKpis {
  const all = totals(aggregate(facts, { ...range, groupBy: [] }))
  const display = totals(aggregate(facts, { ...range, types: DISPLAY_FORMATS, groupBy: [] }))
  return {
    costs: all.costs,
    shows: display.shows,
    clicks: all.clicks,
    ctr: display.ctr,
    leads: all.leads,
    ecpa: all.leads > 0 ? round2(all.costs / all.leads) : null,
  }
}

export interface FormatShare {
  format: FormatKey
  costs: number
  /** 0..1 of the total spend. */
  share: number
}

/** Spend per format; all four formats, in FORMAT_KEYS order, zero spend included. */
export function formatSplit(facts: StatFact[], range: Range): { total: number; items: FormatShare[] } {
  const byType = new Map<string, number>()
  for (const r of aggregate(facts, { ...range, groupBy: ['type'] })) byType.set(String(r.key.type), r.costs)
  const total = round2(FORMAT_KEYS.reduce((s, f) => s + (byType.get(f) ?? 0), 0))
  return {
    total,
    items: FORMAT_KEYS.map((format) => {
      const costs = byType.get(format) ?? 0
      return { format, costs, share: total > 0 ? costs / total : 0 }
    }),
  }
}

/** Top `n` rows by spend for a dimension (aggregate already sorts by costs desc). */
export function topBy(facts: StatFact[], range: Range, dim: 'campaign' | 'adBlock', n = 5): StatRow[] {
  return aggregate(facts, { ...range, groupBy: [dim] })
    .filter((r) => r.costs > 0)
    .slice(0, n)
}

/** Average daily spend over the last `RUNWAY_AVG_DAYS` days (today included). */
export function avgDailySpend(facts: StatFact[], today: Date): number {
  const spent = totals(aggregate(facts, { ...lastDays(RUNWAY_AVG_DAYS, today), groupBy: [] })).costs
  return round2(spent / RUNWAY_AVG_DAYS)
}

/** Costs and clicks per day, zero-filled. */
export function dailySeries(facts: StatFact[], range: Range): { date: string; costs: number; clicks: number }[] {
  const byDate = new Map<string, StatRow>()
  for (const r of aggregate(facts, { ...range, groupBy: ['date'] })) byDate.set(String(r.key.date), r)
  return daysOf(range).map((date) => {
    const r = byDate.get(date)
    return { date, costs: r?.costs ?? 0, clicks: r?.clicks ?? 0 }
  })
}

const EMPTY_FACTS: StatFact[] = []

/**
 * Everything the dashboard shows for the picked period (7 / 30 / 90 days).
 * `loading` is true until the store is hydrated and for 300 ms after a period switch.
 */
export function useDashboardData() {
  const hydrated = useDemoHydrated()
  const storeFacts = useFacts()
  const facts = hydrated ? storeFacts : EMPTY_FACTS
  const today = useMemo(() => getToday(), [])
  const [days, setDays] = useState<DashboardPeriod>(DEFAULT_DASHBOARD_PERIOD)
  const [loadedDays, setLoadedDays] = useState<DashboardPeriod>(DEFAULT_DASHBOARD_PERIOD)

  useEffect(() => {
    if (loadedDays === days) return
    const id = window.setTimeout(() => setLoadedDays(days), DASHBOARD_LOADING_MS)
    return () => window.clearTimeout(id)
  }, [days, loadedDays])

  const range = useMemo(() => lastDays(days, today), [days, today])
  const previous = useMemo(() => previousRange(range), [range])

  const data = useMemo(
    () => ({
      kpis: dashboardKpis(facts, range),
      previousKpis: dashboardKpis(facts, previous),
      series: dailySeries(facts, range),
      split: formatSplit(facts, range),
      topCampaigns: topBy(facts, range, 'campaign'),
      topAdBlocks: topBy(facts, range, 'adBlock'),
    }),
    [facts, range, previous],
  )
  const avgSpend = useMemo(() => avgDailySpend(facts, today), [facts, today])
  // The 90-day tab has no earlier statistics: there is nothing to compare with.
  const hasPrevious = useMemo(
    () => aggregate(facts, { ...previous, groupBy: [] }).length > 0,
    [facts, previous],
  )

  return {
    hydrated,
    loading: !hydrated || loadedDays !== days,
    days,
    setDays,
    today,
    range,
    previous,
    hasPrevious,
    avgSpend,
    ...data,
  }
}
