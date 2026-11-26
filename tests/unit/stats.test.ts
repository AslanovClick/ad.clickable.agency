import { describe, expect, test } from 'vitest'
import { aggregate, derive, generateFacts, totals } from '@/lib/data/stats'
import { createSeedState } from '@/lib/data/seed'
import { COUNTRIES } from '@/lib/data/reference'

const today = new Date('2026-11-26T12:00:00Z')
const state = createSeedState(today)
const facts = generateFacts(state, today)
const wide = { from: '2000-01-01', to: '2100-01-01' }

describe('generateFacts', () => {
  test('REJECT blocks have no facts', () => {
    const rejected = state.adBlocks.filter((b) => b.status === 'REJECT').map((b) => b.id)
    expect(rejected.length).toBeGreaterThan(0)
    expect(facts.some((f) => rejected.includes(f.adBlockId))).toBe(false)
  })

  test('clickunder facts have no shows', () => {
    const cu = facts.filter((f) => f.type === 'clickunder')
    expect(cu.length).toBeGreaterThan(0)
    expect(cu.every((f) => f.shows === 0)).toBe(true)
  })
})

describe('aggregate', () => {
  test('groupBy date+geo yields one row per combination', () => {
    const rows = aggregate(facts, { ...wide, groupBy: ['date', 'geo'] })
    const keys = rows.map((r) => `${r.key.date}|${r.key.geo}`)
    expect(new Set(keys).size).toBe(rows.length)
    const sum = rows.reduce((a, r) => a + r.costs, 0)
    const all = totals(aggregate(facts, { ...wide, groupBy: [] }))
    expect(sum).toBeCloseTo(all.costs, 1)
  })

  test('filters: regions=[CIS] keeps only CIS geo', () => {
    const rows = aggregate(facts, { ...wide, regions: ['CIS'], groupBy: ['geo'] })
    expect(rows.length).toBeGreaterThan(0)
    const cis = new Set(COUNTRIES.filter((c) => c.region === 'CIS').map((c) => c.code))
    for (const r of rows) expect(cis.has(r.key.geo as string)).toBe(true)
  })

  test('filters by type, campaign, ad block and place', () => {
    const rows = aggregate(facts, { ...wide, types: ['video'], groupBy: ['type'] })
    expect(rows.map((r) => r.key.type)).toEqual(['video'])
    const byCampaign = aggregate(facts, { ...wide, campaignIds: [1], groupBy: ['campaign'] })
    expect(byCampaign.map((r) => r.key.campaign)).toEqual([1])
    const place = facts[0].place
    const byPlace = aggregate(facts, { ...wide, places: [place], groupBy: ['place'] })
    expect(byPlace.map((r) => r.key.place)).toEqual([place])
    const byBlock = aggregate(facts, { ...wide, adBlockIds: [facts[0].adBlockId], groupBy: ['adBlock'] })
    expect(byBlock).toHaveLength(1)
  })

  test('empty range returns []', () => {
    expect(aggregate(facts, { from: '2030-01-01', to: '2030-01-02', groupBy: ['date'] })).toEqual([])
  })

  test('review focus 3: empty period and no-match filter give zero totals without NaN', () => {
    const empty = totals(aggregate(facts, { from: '2030-01-01', to: '2030-01-02', groupBy: [] }))
    expect(empty).toMatchObject({ shows: 0, clicks: 0, costs: 0, ctr: 0, cpm: 0, cpc: 0 })
    const noMatch = totals(aggregate(facts, { ...wide, campaignIds: [999], groupBy: [] }))
    expect(noMatch).toMatchObject({ ctr: 0, cpm: 0, cpc: 0 })
    const grouped = [
      ...aggregate(facts, { ...wide, groupBy: ['date', 'adBlock', 'geo'] }),
      ...aggregate(facts, { ...wide, types: ['clickunder'], groupBy: ['date'] }),
    ]
    for (const r of grouped) {
      for (const v of [r.ctr, r.cpm, r.cpc, r.costs, r.shows, r.clicks]) expect(Number.isFinite(v)).toBe(true)
    }
  })

  test('aggregate 90 days under 100ms', () => {
    const t0 = performance.now()
    aggregate(facts, { ...wide, groupBy: ['date', 'adBlock', 'geo'] })
    expect(performance.now() - t0).toBeLessThan(100)
  })
})

describe('derive', () => {
  test('never returns NaN', () => {
    expect(derive({ key: {}, shows: 0, clicks: 0, costs: 0, preLeads: 0, leads: 0 })).toMatchObject({
      ctr: 0,
      cpm: 0,
      cpc: 0,
    })
    expect(derive({ key: {}, shows: 0, clicks: 5, costs: 3, preLeads: 0, leads: 0 })).toMatchObject({
      ctr: 0,
      cpm: 0,
    })
    expect(derive({ key: {}, shows: 100, clicks: 0, costs: 3, preLeads: 0, leads: 0 }).cpc).toBe(0)
  })

  test('math', () => {
    expect(derive({ key: {}, shows: 2000, clicks: 20, costs: 4, preLeads: 0, leads: 0 })).toMatchObject({
      ctr: 1,
      cpm: 2,
      cpc: 0.2,
    })
  })
})
