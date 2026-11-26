import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
} from 'date-fns'

export type PeriodPreset =
  | 'today'
  | 'yesterday'
  | 'currentWeek'
  | 'lastWeek'
  | 'last30'
  | 'thisMonth'
  | 'lastMonth'
  | 'custom'

const WEEK = { weekStartsOn: 1 } as const

export function toIsoDate(d: Date): string {
  return format(d, 'yyyy-MM-dd')
}

/** Inclusive YYYY-MM-DD range in local calendar terms; weeks start on Monday. */
export function presetRange(
  p: Exclude<PeriodPreset, 'custom'>,
  today: Date,
): { from: string; to: string } {
  switch (p) {
    case 'today':
      return { from: toIsoDate(today), to: toIsoDate(today) }
    case 'yesterday': {
      const y = toIsoDate(subDays(today, 1))
      return { from: y, to: y }
    }
    case 'currentWeek':
      return { from: toIsoDate(startOfWeek(today, WEEK)), to: toIsoDate(today) }
    case 'lastWeek': {
      const ref = subWeeks(today, 1)
      return { from: toIsoDate(startOfWeek(ref, WEEK)), to: toIsoDate(endOfWeek(ref, WEEK)) }
    }
    case 'last30':
      return { from: toIsoDate(subDays(today, 29)), to: toIsoDate(today) }
    case 'thisMonth':
      return { from: toIsoDate(startOfMonth(today)), to: toIsoDate(today) }
    case 'lastMonth': {
      const ref = subMonths(today, 1)
      return { from: toIsoDate(startOfMonth(ref)), to: toIsoDate(endOfMonth(ref)) }
    }
  }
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
