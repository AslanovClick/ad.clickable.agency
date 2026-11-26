import { FORMATS, SUMMARY_COLUMNS } from '@/lib/data/formats'
import type { Dimension, FormatKey, Metric, StatColumn } from '@/lib/data/types'

/** `summary` or one of the four formats (the `[type]` route segment). */
export type StatsType = 'summary' | FormatKey

const DIMENSIONS = new Set<StatColumn>(['date', 'type', 'format', 'campaign', 'adBlock', 'place', 'geo'])

export function isDimension(c: StatColumn): c is Dimension {
  return DIMENSIONS.has(c)
}

export function isMetric(c: StatColumn): c is Metric {
  return !DIMENSIONS.has(c)
}

/** Columns the page may show: SUMMARY_COLUMNS or the format's statColumns. */
export function allowedColumns(type: StatsType): StatColumn[] {
  return type === 'summary' ? SUMMARY_COLUMNS : FORMATS[type].statColumns
}

/** Wanted by default; intersected with the type's allowed columns. */
export const DEFAULT_COLUMNS: StatColumn[] = ['date', 'costs', 'shows', 'clicks', 'ctr', 'cpc', 'leads']

/**
 * Display order of all columns: dimensions from coarse to fine, then metrics
 * from spend through the funnel (shows -> clicks -> leads).
 */
const DISPLAY_ORDER: StatColumn[] = [
  'date',
  'type',
  'campaign',
  'adBlock',
  'format',
  'place',
  'geo',
  'costs',
  'shows',
  'clicks',
  'ctr',
  'cpm',
  'cpc',
  'preLeads',
  'leads',
]

/** Allowed columns of the type in display order (dimensions first, then metrics). */
export function displayColumns(type: StatsType): StatColumn[] {
  const allowed = new Set(allowedColumns(type))
  return DISPLAY_ORDER.filter((c) => allowed.has(c))
}

/** Keeps only the type's allowed columns, in display order. */
export function orderColumns(type: StatsType, cols: readonly StatColumn[]): StatColumn[] {
  const wanted = new Set(cols)
  return displayColumns(type).filter((c) => wanted.has(c))
}

export function defaultColumns(type: StatsType): StatColumn[] {
  return orderColumns(type, DEFAULT_COLUMNS)
}

/** Money metrics are formatted with fmtMoney. */
export const MONEY_METRICS = new Set<Metric>(['costs', 'cpc', 'cpm'])

/** Metrics that mean nothing for clickunder (it has no shows). */
export const SHOW_BASED_METRICS = new Set<Metric>(['shows', 'ctr', 'cpm'])
