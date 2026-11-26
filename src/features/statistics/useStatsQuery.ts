'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { addDays, differenceInCalendarDays, isValid, parseISO, subDays } from 'date-fns'
import { RANGE_PRESETS, type DateRangeValue, type RangePreset } from '@/components/ui'
import { REGIONS } from '@/lib/data/reference'
import { aggregate, totals, type StatQuery, type StatRow } from '@/lib/data/stats'
import { getToday, useDemoHydrated, useFacts } from '@/lib/data/store'
import type { Dimension, Region, StatColumn } from '@/lib/data/types'
import { presetRange, toIsoDate } from '@/lib/period'
import { defaultColumns, displayColumns, isDimension, isMetric, orderColumns, type StatsType } from './columns'

export interface StatsFilterValue {
  campaignIds: number[]
  adBlockIds: number[]
  places: number[]
  regions: Region[]
}

export const EMPTY_STATS_FILTERS: StatsFilterValue = { campaignIds: [], adBlockIds: [], places: [], regions: [] }

export interface StatsState {
  period: DateRangeValue
  filters: StatsFilterValue
  columns: StatColumn[]
}

/** Artificial "server" delay after the period or the filters change. */
export const STATS_LOADING_MS = 300

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function defaultPeriod(today: Date): DateRangeValue {
  return { ...presetRange('last30', today), preset: 'last30' }
}

function parseIds(raw: string | null): number[] {
  if (!raw) return []
  const out: number[] = []
  for (const part of raw.split(',')) {
    const s = part.trim()
    if (!/^\d+$/.test(s)) continue
    const n = Number(s)
    if (n > 0 && !out.includes(n)) out.push(n)
  }
  return out
}

function isIsoDate(s: string | null): s is string {
  return !!s && ISO_DATE.test(s) && isValid(parseISO(s))
}

/** Reads `?from=&to=&preset=&campaign=&adBlock=&place=&region=&cols=`; anything invalid falls back to defaults. */
export function parseStatsParams(params: URLSearchParams, type: StatsType, today: Date): StatsState {
  const preset = params.get('preset')
  const from = params.get('from')
  const to = params.get('to')
  let period: DateRangeValue
  if (preset && (RANGE_PRESETS as readonly string[]).includes(preset)) {
    period = { ...presetRange(preset as RangePreset, today), preset: preset as RangePreset }
  } else if (isIsoDate(from) && isIsoDate(to)) {
    period = from <= to ? { from, to, preset: 'custom' } : { from: to, to: from, preset: 'custom' }
  } else {
    period = defaultPeriod(today)
  }

  const regionParam = params.get('region')
  const regions = regionParam
    ? REGIONS.filter((r) => regionParam.split(',').some((p) => p.trim() === r))
    : []

  const filters: StatsFilterValue = {
    campaignIds: parseIds(params.get('campaign')),
    // Summary has no ad block filter.
    adBlockIds: type === 'summary' ? [] : parseIds(params.get('adBlock')),
    places: parseIds(params.get('place')),
    regions,
  }

  let columns = defaultColumns(type)
  const colsParam = params.get('cols')
  if (colsParam) {
    const picked = orderColumns(type, colsParam.split(',').map((c) => c.trim()) as StatColumn[])
    if (picked.some(isMetric)) columns = picked
  }
  return { period, filters, columns }
}

function encode(v: string): string {
  // Keep the separators readable: ?campaign=1,2&region=North%20America
  return encodeURIComponent(v).replace(/%2C/gi, ',')
}

/** Query string (without '?') for the state; empty lists and default columns are omitted. */
export function buildStatsQueryString(type: StatsType, s: StatsState): string {
  const parts: [string, string][] = []
  if (s.period.preset !== 'custom') parts.push(['preset', s.period.preset])
  parts.push(['from', s.period.from], ['to', s.period.to])
  if (s.filters.campaignIds.length) parts.push(['campaign', s.filters.campaignIds.join(',')])
  if (type !== 'summary' && s.filters.adBlockIds.length) parts.push(['adBlock', s.filters.adBlockIds.join(',')])
  if (s.filters.places.length) parts.push(['place', s.filters.places.join(',')])
  if (s.filters.regions.length) parts.push(['region', s.filters.regions.join(',')])
  if (s.columns.join(',') !== defaultColumns(type).join(',')) parts.push(['cols', s.columns.join(',')])
  return parts.map(([k, v]) => `${k}=${encode(v)}`).join('&')
}

/** Equal-length period right before `period` (for KPI deltas). */
export function previousRange(period: { from: string; to: string }): { from: string; to: string } {
  const from = parseISO(period.from)
  const len = differenceInCalendarDays(parseISO(period.to), from) + 1
  return { from: toIsoDate(subDays(from, len)), to: toIsoDate(subDays(from, 1)) }
}

/** Every day of the range, inclusive (chart x axis). */
export function daysOf(period: { from: string; to: string }): string[] {
  const out: string[] = []
  const end = parseISO(period.to)
  for (let d = parseISO(period.from); d <= end && out.length < 3700; d = addDays(d, 1)) out.push(toIsoDate(d))
  return out
}

function filtersKey(f: StatsFilterValue): string {
  return [f.campaignIds.join(','), f.adBlockIds.join(','), f.places.join(','), f.regions.join(',')].join('|')
}

export interface StatsQueryResult {
  period: DateRangeValue
  setPeriod: (p: DateRangeValue) => void
  filters: StatsFilterValue
  setFilters: (f: StatsFilterValue) => void
  /** Visible columns in display order (dimensions first). */
  columns: StatColumn[]
  setColumns: (c: StatColumn[]) => void
  /** Table rows grouped by the visible dimension columns (one row when none). */
  rows: StatRow[]
  /** Totals of `rows` (table footer, CSV). */
  total: StatRow
  /** True before the store is hydrated and for 300 ms after the period or filters change. */
  loading: boolean
  /** Period + filters reset to defaults (columns kept). */
  resetFilters: () => void
  allowed: StatColumn[]
  groupBy: Dimension[]
  /** KPI totals of the current and the previous equal-length period. */
  current: StatRow
  previous: StatRow
  previousPeriod: { from: string; to: string }
  /** One row per day of the period (missing days are zero), for the chart. */
  series: StatRow[]
  hydrated: boolean
  today: Date
}

export function useStatsQuery(type: StatsType): StatsQueryResult {
  const params = useSearchParams()
  const qs = params.toString()
  const today = useMemo(() => getToday(), [])
  const hydrated = useDemoHydrated()
  const facts = useFacts()

  const [state, setState] = useState<StatsState>(() => parseStatsParams(new URLSearchParams(qs), type, today))
  // The query string we wrote ourselves vs. the one seen last: a different one
  // (sidebar link, back/forward) re-reads the state from the URL.
  const [seenQs, setSeenQs] = useState(qs)
  const [ownQs, setOwnQs] = useState(qs)
  if (qs !== seenQs) {
    setSeenQs(qs)
    if (qs !== ownQs) {
      setOwnQs(qs)
      setState(parseStatsParams(new URLSearchParams(qs), type, today))
    }
  }

  const commit = useCallback(
    (next: StatsState) => {
      setState(next)
      const nextQs = buildStatsQueryString(type, next)
      setOwnQs(new URLSearchParams(nextQs).toString())
      if (typeof window !== 'undefined') {
        const url = window.location.pathname + (nextQs ? `?${nextQs}` : '')
        window.history.replaceState(null, '', url)
      }
    },
    [type],
  )

  const setPeriod = useCallback((period: DateRangeValue) => commit({ ...state, period }), [commit, state])
  const setFilters = useCallback(
    (filters: StatsFilterValue) =>
      commit({ ...state, filters: type === 'summary' ? { ...filters, adBlockIds: [] } : filters }),
    [commit, state, type],
  )
  const setColumns = useCallback(
    (columns: StatColumn[]) => {
      const ordered = orderColumns(type, columns)
      if (!ordered.some(isMetric)) return
      commit({ ...state, columns: ordered })
    },
    [commit, state, type],
  )
  const resetFilters = useCallback(
    () => commit({ ...state, period: defaultPeriod(today), filters: EMPTY_STATS_FILTERS }),
    [commit, state, today],
  )

  // Artificial loading: the data key changes at once, the "loaded" key follows 300 ms later.
  const { period, filters, columns } = state
  const dataKey = `${period.from}|${period.to}|${filtersKey(filters)}`
  const [loadedKey, setLoadedKey] = useState(dataKey)
  useEffect(() => {
    if (loadedKey === dataKey) return
    const id = window.setTimeout(() => setLoadedKey(dataKey), STATS_LOADING_MS)
    return () => window.clearTimeout(id)
  }, [dataKey, loadedKey])
  const loading = !hydrated || loadedKey !== dataKey

  const base = useMemo<Omit<StatQuery, 'groupBy'>>(
    () => ({
      from: period.from,
      to: period.to,
      types: type === 'summary' ? undefined : [type],
      campaignIds: filters.campaignIds,
      adBlockIds: filters.adBlockIds,
      places: filters.places,
      regions: filters.regions,
    }),
    [period.from, period.to, type, filters],
  )

  const groupKey = columns.filter(isDimension).join(',')
  const groupBy = useMemo(() => (groupKey ? (groupKey.split(',') as Dimension[]) : []), [groupKey])

  const rows = useMemo(() => (hydrated ? aggregate(facts, { ...base, groupBy }) : []), [hydrated, facts, base, groupBy])
  const total = useMemo(() => totals(rows), [rows])

  const previousPeriod = useMemo(() => previousRange(period), [period])
  const current = useMemo(() => totals(hydrated ? aggregate(facts, { ...base, groupBy: [] }) : []), [hydrated, facts, base])
  const previous = useMemo(
    () => totals(hydrated ? aggregate(facts, { ...base, ...previousPeriod, groupBy: [] }) : []),
    [hydrated, facts, base, previousPeriod],
  )

  const series = useMemo(() => {
    const byDate = new Map<string, StatRow>()
    if (hydrated) for (const r of aggregate(facts, { ...base, groupBy: ['date'] })) byDate.set(String(r.key.date), r)
    return daysOf(period).map(
      (date) => byDate.get(date) ?? { ...totals([]), key: { date } },
    )
  }, [hydrated, facts, base, period])

  const allowed = useMemo(() => displayColumns(type), [type])

  return {
    period,
    setPeriod,
    filters,
    setFilters,
    columns,
    setColumns,
    rows,
    total,
    loading,
    resetFilters,
    allowed,
    groupBy,
    current,
    previous,
    previousPeriod,
    series,
    hydrated,
    today,
  }
}
