import { format, subDays } from 'date-fns'
import { COUNTRIES } from './reference'
import { mulberry32, randFloat, randInt, round2, SEED } from './random'
import type { AdBlock, DemoState, Dimension, FormatKey, Region } from './types'

export interface StatFact {
  date: string
  adBlockId: number
  campaignId: number
  type: FormatKey
  format: string
  geo: string
  place: number
  shows: number
  clicks: number
  costs: number
  preLeads: number
  leads: number
}

export interface StatQuery {
  from: string
  to: string
  types?: FormatKey[]
  campaignIds?: number[]
  adBlockIds?: number[]
  places?: number[]
  regions?: Region[]
  groupBy: Dimension[]
}

export interface StatRow {
  key: Partial<Record<Dimension, string | number>>
  shows: number
  clicks: number
  costs: number
  preLeads: number
  leads: number
  ctr: number
  cpm: number
  cpc: number
}

export const FACT_DAYS = 90

const FACT_STATUSES = new Set<string>(['ACTIVE', 'PAUSE', 'DISABLE', 'ARCHIVE'])
const TAIL_EMPTY_STATUSES = new Set<string>(['PAUSE', 'DISABLE', 'ARCHIVE'])
const FALLBACK_GEO = ['US', 'DE', 'GB', 'BR', 'PL']
const KEY_SEPARATOR = '\u0001'

const REGION_BY_COUNTRY = new Map<string, Region>(COUNTRIES.map((c) => [c.code, c.region]))

/** Place ids (1-5, within 1000..9999) of an ad block; derived from its id so it works for any block. */
export function placesFor(adBlockId: number): number[] {
  const rng = mulberry32(SEED + adBlockId + 7919)
  const count = randInt(rng, 1, 5)
  const places = new Set<number>()
  while (places.size < count) places.add(randInt(rng, 1000, 9999))
  return [...places]
}

// For clickunder the range is the number of clicks (clickunder has no shows).
const VOLUME_RANGE: Record<FormatKey, [number, number]> = {
  'mobile-banner': [2000, 20000],
  video: [1000, 8000],
  'brand-logo': [3000, 25000],
  clickunder: [300, 3000],
}

// Clickunder has no CTR range: it has no shows, so its CTR draw below is burned.
const CTR_RANGE: Record<Exclude<FormatKey, 'clickunder'>, [number, number]> = {
  'mobile-banner': [0.3, 1.5],
  video: [0.5, 2.5],
  'brand-logo': [0.2, 0.8],
}

function factsForBlock(block: AdBlock, today: Date): StatFact[] {
  if (!FACT_STATUSES.has(block.status)) return []
  const rng = mulberry32(SEED + block.id)
  const emptyTail = TAIL_EMPTY_STATUSES.has(block.status) ? randInt(rng, 7, 14) : 0
  const createdDate = format(new Date(block.createdAt), 'yyyy-MM-dd')
  const geos = block.targeting.geo.length > 0 ? block.targeting.geo : FALLBACK_GEO
  const places = placesFor(block.id)
  const combos: { geo: string; place: number }[] = []
  for (const geo of geos) for (const place of places) combos.push({ geo, place })
  const formatLabel =
    block.format === 'mobile-banner' ? (block.mobileFormat ?? 'STICKER_BOTTOM') : ''
  const [volMin, volMax] = VOLUME_RANGE[block.format]
  const ctrRange = block.format === 'clickunder' ? null : CTR_RANGE[block.format]
  const out: StatFact[] = []

  for (let daysAgo = FACT_DAYS - 1; daysAgo >= emptyTail; daysAgo--) {
    const date = format(subDays(today, daysAgo), 'yyyy-MM-dd')
    // Draw the same randomness regardless of createdAt so the stream stays stable.
    const n = Math.min(randInt(rng, 2, 4), combos.length)
    const idx = combos.map((_, i) => i)
    for (let k = 0; k < n; k++) {
      const j = k + Math.floor(rng() * (idx.length - k))
      ;[idx[k], idx[j]] = [idx[j], idx[k]]
    }
    for (let k = 0; k < n; k++) {
      const combo = combos[idx[k]]
      const volume = randInt(rng, volMin, volMax)
      // Always consume one draw here (burned for clickunder) so other blocks'
      // data and the stream order stay stable.
      const ctrDraw = rng()
      const ctr = ctrRange ? ctrRange[0] + ctrDraw * (ctrRange[1] - ctrRange[0]) : 0
      const preRate = randFloat(rng, 0.02, 0.08)
      const leadRate = randFloat(rng, 0.1, 0.35)
      if (date < createdDate) continue

      let shows: number
      let clicks: number
      if (block.format === 'clickunder') {
        // The original cabinet shows no Shows/CTR/CPM for clickunder.
        clicks = volume
        shows = 0
      } else {
        shows = volume
        clicks = Math.round((shows * ctr) / 100)
      }
      const preLeads = Math.round(clicks * preRate)
      const leads = Math.round(preLeads * leadRate)
      let costs: number
      if (block.workType === 'CPM') costs = (shows / 1000) * block.price
      else if (block.workType === 'CPC_1000') costs = (clicks / 1000) * block.price
      else costs = leads * block.price

      out.push({
        date,
        adBlockId: block.id,
        campaignId: block.campaignId,
        type: block.format,
        format: formatLabel,
        geo: combo.geo,
        place: combo.place,
        shows,
        clicks,
        costs: round2(costs),
        preLeads,
        leads,
      })
    }
  }
  return out
}

/** 90 days ending at `today` (inclusive), deterministic per ad block. */
export function generateFacts(
  state: Pick<DemoState, 'campaigns' | 'adBlocks'>,
  today: Date,
): StatFact[] {
  const out: StatFact[] = []
  for (const block of state.adBlocks) {
    for (const fact of factsForBlock(block, today)) out.push(fact)
  }
  return out
}

export function derive(r: Omit<StatRow, 'ctr' | 'cpm' | 'cpc'>): StatRow {
  return {
    ...r,
    ctr: r.shows > 0 ? round2((r.clicks / r.shows) * 100) : 0,
    cpm: r.shows > 0 ? round2((r.costs / r.shows) * 1000) : 0,
    cpc: r.clicks > 0 ? round2(r.costs / r.clicks) : 0,
  }
}

type Acc = Omit<StatRow, 'ctr' | 'cpm' | 'cpc'>

function dimensionValue(f: StatFact, d: Dimension): string | number {
  switch (d) {
    case 'date':
      return f.date
    case 'type':
      return f.type
    case 'format':
      return f.format
    case 'campaign':
      return f.campaignId
    case 'adBlock':
      return f.adBlockId
    case 'place':
      return f.place
    case 'geo':
      return f.geo
  }
}

export function aggregate(facts: StatFact[], q: StatQuery): StatRow[] {
  const types = q.types?.length ? new Set<FormatKey>(q.types) : null
  const campaigns = q.campaignIds?.length ? new Set(q.campaignIds) : null
  const blocks = q.adBlockIds?.length ? new Set(q.adBlockIds) : null
  const places = q.places?.length ? new Set(q.places) : null
  const regions = q.regions?.length ? new Set<Region>(q.regions) : null
  const dims = q.groupBy
  const acc = new Map<string, Acc>()

  for (const f of facts) {
    if (f.date < q.from || f.date > q.to) continue
    if (types && !types.has(f.type)) continue
    if (campaigns && !campaigns.has(f.campaignId)) continue
    if (blocks && !blocks.has(f.adBlockId)) continue
    if (places && !places.has(f.place)) continue
    if (regions) {
      const region = REGION_BY_COUNTRY.get(f.geo)
      if (!region || !regions.has(region)) continue
    }

    let id = ''
    for (let i = 0; i < dims.length; i++) {
      id += (i ? KEY_SEPARATOR : '') + dimensionValue(f, dims[i])
    }
    let row = acc.get(id)
    if (!row) {
      const key: StatRow['key'] = {}
      for (const d of dims) key[d] = dimensionValue(f, d)
      row = { key, shows: 0, clicks: 0, costs: 0, preLeads: 0, leads: 0 }
      acc.set(id, row)
    }
    row.shows += f.shows
    row.clicks += f.clicks
    row.costs += f.costs
    row.preLeads += f.preLeads
    row.leads += f.leads
  }

  const rows = [...acc.values()].map((r) => derive({ ...r, costs: round2(r.costs) }))
  const byDate = dims.includes('date')
  rows.sort((a, b) => {
    if (byDate) {
      const da = a.key.date as string
      const db = b.key.date as string
      if (da !== db) return da < db ? -1 : 1
    }
    return b.costs - a.costs
  })
  return rows
}

export function totals(rows: StatRow[]): StatRow {
  const sum: Acc = { key: {}, shows: 0, clicks: 0, costs: 0, preLeads: 0, leads: 0 }
  for (const r of rows) {
    sum.shows += r.shows
    sum.clicks += r.clicks
    sum.costs += r.costs
    sum.preLeads += r.preLeads
    sum.leads += r.leads
  }
  sum.costs = round2(sum.costs)
  return derive(sum)
}
