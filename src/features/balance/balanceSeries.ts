import { addDays, parseISO } from 'date-fns'
import { toIsoDate } from '@/lib/period'
import { aggregate, type StatFact } from '@/lib/data/stats'
import type { Payment } from '@/lib/data/types'

export const BALANCE_DAYS = 90

export interface BalancePoint {
  date: string
  /** Balance at the end of the day. */
  balance: number
  /** PAID top-ups credited that day. */
  topUp: number
  /** Spend of that day. */
  spent: number
}

/** Spend (costs) per ISO date for the last `days` days up to `today`. */
export function spendByDate(facts: StatFact[], today: Date, days: number = BALANCE_DAYS): Map<string, number> {
  const from = toIsoDate(addDays(today, -(days - 1)))
  const map = new Map<string, number>()
  for (const r of aggregate(facts, { from, to: toIsoDate(today), groupBy: ['date'] })) {
    map.set(String(r.key.date), r.costs)
  }
  return map
}

const round2 = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100

/**
 * Running balance for the last `days` days (inclusive of `today`).
 * Walks backwards from the current balance: the end balance of the previous day is
 * today's minus today's top-ups plus today's spend, so the last point always equals `balance`.
 * Only PAID payments count, at the date they were created.
 */
export function buildBalanceSeries(
  payments: Payment[],
  spendByDate: ReadonlyMap<string, number>,
  balance: number,
  today: Date,
  days: number = BALANCE_DAYS,
): BalancePoint[] {
  const topUps = new Map<string, number>()
  for (const p of payments) {
    if (p.status !== 'PAID') continue
    const d = toIsoDate(parseISO(p.createdAt))
    topUps.set(d, (topUps.get(d) ?? 0) + p.amount)
  }

  const points: BalancePoint[] = new Array(days)
  let running = balance
  for (let i = days - 1; i >= 0; i--) {
    const date = toIsoDate(addDays(today, i - (days - 1)))
    const topUp = topUps.get(date) ?? 0
    const spent = spendByDate.get(date) ?? 0
    points[i] = { date, balance: round2(running), topUp, spent: round2(spent) }
    running = running - topUp + spent
  }
  return points
}
