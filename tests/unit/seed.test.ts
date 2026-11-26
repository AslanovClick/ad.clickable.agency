import { describe, expect, test } from 'vitest'
import { format } from 'date-fns'
import { aggregate, generateFacts, totals } from '@/lib/data/stats'
import { createSeedState } from '@/lib/data/seed'

const today = new Date('2026-11-26T12:00:00Z')
const round2 = (n: number) => Math.round(n * 100) / 100

describe('createSeedState', () => {
  test('deterministic', () => {
    expect(createSeedState(today)).toEqual(createSeedState(today))
  })

  test('counts and ids', () => {
    const s = createSeedState(today)
    expect(s.campaigns).toHaveLength(7)
    expect(s.adBlocks).toHaveLength(20)
    expect(s.messages.filter((m) => !m.read)).toHaveLength(3)
    expect(s.campaigns.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(s.adBlocks.map((b) => b.id)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    expect(s.messages.map((m) => m.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(s.payments.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(s.nextId).toBe(1000)
  })

  test('balance invariant', () => {
    const s = createSeedState(today)
    const spent = totals(
      aggregate(generateFacts(s, today), { from: '2000-01-01', to: '2100-01-01', groupBy: [] }),
    ).costs
    const paid = s.payments.filter((p) => p.status === 'PAID').reduce((a, p) => a + p.amount, 0)
    expect(s.balance).toBeGreaterThanOrEqual(4500)
    expect(s.balance).toBeLessThanOrEqual(5500)
    expect(round2(paid - spent)).toBe(s.balance)
    expect(s.payments.every((p) => p.amount % 500 === 0)).toBe(true)
    expect(s.payments.filter((p) => p.status === 'PAID')).toHaveLength(8)
  })

  test('no payment is dated today and the running balance never drops below 300', () => {
    const s = createSeedState(today)
    const todayKey = format(today, 'yyyy-MM-dd')
    expect(s.payments.some((p) => format(new Date(p.createdAt), 'yyyy-MM-dd') === todayKey)).toBe(false)

    const daily = aggregate(generateFacts(s, today), {
      from: '2000-01-01',
      to: '2100-01-01',
      groupBy: ['date'],
    })
    const spendByDay = new Map(daily.map((r) => [r.key.date as string, r.costs]))
    const payByDay = new Map<string, number>()
    for (const p of s.payments) {
      const k = format(new Date(p.createdAt), 'yyyy-MM-dd')
      payByDay.set(k, (payByDay.get(k) ?? 0) + p.amount)
    }
    const days = [...new Set([...spendByDay.keys(), ...payByDay.keys()])].sort()
    let running = 0
    let min = Infinity
    for (const d of days) {
      running += (payByDay.get(d) ?? 0) - (spendByDay.get(d) ?? 0)
      min = Math.min(min, running)
    }
    expect(min).toBeGreaterThanOrEqual(300)
  })

  test('seed limits are never exceeded by the generated statistics', () => {
    const s = createSeedState(today)
    const facts = generateFacts(s, today)
    const all = { from: '2000-01-01', to: '2100-01-01' }
    const checks = [
      ['campaign', s.campaigns],
      ['adBlock', s.adBlocks],
    ] as const
    for (const [dim, entities] of checks) {
      const daily = aggregate(facts, { ...all, groupBy: [dim, 'date'] })
      const total = aggregate(facts, { ...all, groupBy: [dim] })
      for (const e of entities) {
        const days = daily.filter((r) => r.key[dim] === e.id)
        const sum = total.find((r) => r.key[dim] === e.id) ?? { costs: 0, clicks: 0, shows: 0 }
        const maxOf = (k: 'costs' | 'clicks' | 'shows') => Math.max(0, ...days.map((r) => r[k]))
        const l = e.limits
        const label = `${dim} ${e.id}`
        if (l.dailyMoney) expect(maxOf('costs'), `${label} dailyMoney`).toBeLessThan(l.dailyMoney)
        if (l.dailyClicks) expect(maxOf('clicks'), `${label} dailyClicks`).toBeLessThan(l.dailyClicks)
        if (l.dailyShows) expect(maxOf('shows'), `${label} dailyShows`).toBeLessThan(l.dailyShows)
        if (l.totalMoney) expect(sum.costs, `${label} totalMoney`).toBeLessThan(l.totalMoney)
        if (l.totalClicks) expect(sum.clicks, `${label} totalClicks`).toBeLessThan(l.totalClicks)
        if (l.totalShows) expect(sum.shows, `${label} totalShows`).toBeLessThan(l.totalShows)
      }
    }
  })

  test('message dates follow the account history', () => {
    const s = createSeedState(today)
    const byId = new Map(s.messages.map((m) => [m.id, m.createdAt]))
    // the welcome message predates every campaign
    for (const c of s.campaigns) expect(byId.get(1)! < c.createdAt).toBe(true)
    // "Live Odds Sticker approved" comes after the block was created
    expect(byId.get(6)! > s.adBlocks.find((b) => b.id === 17)!.createdAt).toBe(true)
    // "paused until tomorrow" is from today
    expect(format(new Date(byId.get(7)!), 'yyyy-MM-dd')).toBe(format(today, 'yyyy-MM-dd'))
  })

  test('every adBlock references an existing campaign', () => {
    const s = createSeedState(today)
    for (const b of s.adBlocks) expect(s.campaigns.some((c) => c.id === b.campaignId)).toBe(true)
  })
})
