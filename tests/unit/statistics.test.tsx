import { beforeEach, describe, expect, test, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StatisticsPage } from '@/features/statistics/StatisticsPage'
import { parsePlaceIds } from '@/features/statistics/StatsFilters'
import { buildStatsCsv } from '@/features/statistics/ExportMenu'
import { kpiMetrics } from '@/features/statistics/KpiRow'
import {
  allowedColumns,
  defaultColumns,
  displayColumns,
  orderColumns,
} from '@/features/statistics/columns'
import {
  buildStatsQueryString,
  daysOf,
  defaultPeriod,
  parseStatsParams,
  previousRange,
} from '@/features/statistics/useStatsQuery'
import type { StatsLabels } from '@/features/statistics/useStatsLabels'
import { kpiDelta, deltaFormat } from '@/features/shared/kpi'
import { downloadCsv } from '@/lib/csv'
import { aggregate, generateFacts, totals, type StatRow } from '@/lib/data/stats'
import { createSeedState } from '@/lib/data/seed'
import { useDemo } from '@/lib/data/store'
import { fmtMoney } from '@/lib/format'
import { presetRange } from '@/lib/period'
import { msg, renderWithProviders } from './helpers/render'
import { resetNav, setNav } from './helpers/nav'
import { resetStore, TODAY } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)
// Recharts cannot draw in jsdom (no layout); the chart canvas is stubbed.
vi.mock('next/dynamic', () => ({ default: () => () => null }))
vi.mock('@/lib/csv', async (orig) => ({ ...(await orig<typeof import('@/lib/csv')>()), downloadCsv: vi.fn() }))

beforeEach(async () => {
  resetNav()
  vi.mocked(downloadCsv).mockClear()
  await resetStore()
})

const seed = () => createSeedState(TODAY)
const facts = () => generateFacts(seed(), TODAY)
const last30 = () => presetRange('last30', TODAY)

async function pageReady(type: Parameters<typeof StatisticsPage>[0]['type'], search = '') {
  setNav(`/en/advertiser/statistics/${type}/`, search)
  renderWithProviders(<StatisticsPage type={type} />)
  await waitFor(() => expect(screen.queryByRole('table') ?? screen.queryByText(msg('statistics.empty.title'))).not.toBeNull())
  await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull())
}

const pagerTotal = () => {
  const el = screen.getByText(/of \d+$/)
  return Number(/of (\d+)$/.exec(el.textContent ?? '')![1])
}

const headerNames = () => within(screen.getByRole('table')).getAllByRole('columnheader').map((h) => h.textContent?.trim())

describe('statistics page: grouping', () => {
  test('Summary without a type column has one row per date', async () => {
    await pageReady('summary')
    const expected = aggregate(facts(), { ...last30(), groupBy: ['date'] }).length
    expect(expected).toBeGreaterThan(10)
    expect(headerNames()).not.toContain('Type')
    expect(pagerTotal()).toBe(expected)
  })

  test('checking Campaign together with Date gives more rows with unique pairs', async () => {
    const user = userEvent.setup()
    await pageReady('summary')
    const byDate = pagerTotal()
    await user.click(screen.getByRole('button', { name: 'Columns' }))
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'Campaign' }))
    await user.keyboard('{Escape}')
    await waitFor(() => expect(headerNames()).toContain('Campaign'))
    const rows = aggregate(facts(), { ...last30(), groupBy: ['date', 'campaign'] })
    const pairs = new Set(rows.map((r) => `${r.key.date}|${r.key.campaign}`))
    expect(pairs.size).toBe(rows.length)
    expect(pagerTotal()).toBe(rows.length)
    expect(rows.length).toBeGreaterThan(byDate)
  })

  test('the Geo column shows an ISO code chip before the country name, no flag emoji', async () => {
    await pageReady('mobile-banner', '?cols=geo,costs')
    const table = screen.getByRole('table')
    const germanyCell = within(table)
      .getAllByRole('cell')
      .find((c) => c.textContent === 'DEGermany')
    expect(germanyCell).toBeDefined()
    expect(within(germanyCell!).getByText('DE')).toHaveAttribute('aria-hidden', 'true')
    expect(table.textContent).not.toMatch(/[\u{1F1E6}-\u{1F1FF}]/u)
  })

  test('the last checked metric cannot be unchecked', async () => {
    const user = userEvent.setup()
    await pageReady('summary', '?cols=date,costs')
    await user.click(screen.getByRole('button', { name: 'Columns' }))
    const costs = await screen.findByRole('menuitemcheckbox', { name: 'Costs' })
    expect(costs).toHaveAttribute('aria-disabled', 'true')
  })
})

describe('statistics page: filters', () => {
  test('?campaign=1 filters: Costs total equals the sum for campaign 1', async () => {
    await pageReady('summary', '?campaign=1')
    const expected = totals(aggregate(facts(), { ...last30(), campaignIds: [1], groupBy: [] })).costs
    const all = totals(aggregate(facts(), { ...last30(), groupBy: [] })).costs
    expect(expected).toBeGreaterThan(0)
    expect(expected).toBeLessThan(all)
    expect(screen.getAllByText(fmtMoney(expected, 'en')).length).toBeGreaterThan(0)
    expect(screen.queryByText(fmtMoney(all, 'en'))).not.toBeInTheDocument()
  })

  test('Place ID "12a" shows validation.number and does not apply', async () => {
    const user = userEvent.setup()
    await pageReady('summary')
    await user.click(screen.getByRole('button', { name: 'Filters' }))
    const drawer = await screen.findByRole('dialog')
    await user.type(within(drawer).getByRole('textbox', { name: 'Place ID' }), '12a')
    await user.click(within(drawer).getByRole('button', { name: 'Show' }))
    expect(within(drawer).getByText(msg('validation.number'))).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  test('a valid Place ID applies and closes the drawer', async () => {
    const user = userEvent.setup()
    const place = facts()[0].place
    await pageReady('summary')
    await user.click(screen.getByRole('button', { name: 'Filters' }))
    const drawer = await screen.findByRole('dialog')
    await user.type(within(drawer).getByRole('textbox', { name: 'Place ID' }), String(place))
    await user.click(within(drawer).getByRole('button', { name: 'Show' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.location.search).toContain(`place=${place}`)
  })

  test('parsePlaceIds', () => {
    expect(parsePlaceIds('')).toEqual([])
    expect(parsePlaceIds('1024, 2048')).toEqual([1024, 2048])
    expect(parsePlaceIds('1024 1024')).toEqual([1024])
    expect(parsePlaceIds('12a')).toBeNull()
    expect(parsePlaceIds('1.5')).toBeNull()
    expect(parsePlaceIds('-3')).toBeNull()
  })
})

describe('statistics page: columns and export', () => {
  test('clickunder ColumnsMenu has no Shows, CTR or CPM', async () => {
    const user = userEvent.setup()
    await pageReady('clickunder')
    await user.click(screen.getByRole('button', { name: 'Columns' }))
    const names = (await screen.findAllByRole('menuitemcheckbox')).map((i) => i.textContent)
    expect(names).toEqual(expect.arrayContaining(['Date', 'Costs', 'Clicks', 'CPC', 'Leads']))
    for (const absent of ['Shows', 'CTR, %', 'CPM']) expect(names).not.toContain(absent)
    expect(allowedColumns('clickunder')).not.toContain('shows')
    expect(headerNames()).not.toContain('Shows')
  })

  test('other formats keep Shows, CTR and CPM', () => {
    for (const type of ['mobile-banner', 'video', 'brand-logo'] as const) {
      expect(allowedColumns(type)).toEqual(expect.arrayContaining(['shows', 'ctr', 'cpm']))
    }
  })

  test('CSV export calls downloadCsv with a header matching the checked columns', async () => {
    const user = userEvent.setup()
    await pageReady('summary')
    await user.click(screen.getByRole('button', { name: 'Columns' }))
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'Shows' }))
    await user.keyboard('{Escape}')
    await waitFor(() => expect(headerNames()).not.toContain('Shows'))

    await user.click(screen.getByRole('button', { name: 'Export' }))
    await user.click(await screen.findByRole('menuitem', { name: 'CSV' }))
    expect(downloadCsv).toHaveBeenCalledTimes(1)
    const [filename, csv] = vi.mocked(downloadCsv).mock.calls[0]
    const { from, to } = last30()
    expect(filename).toBe(`statistics-summary-${from}-${to}.csv`)
    expect(csv.split('\r\n')[0]).toBe('﻿Date,Costs,Clicks,CPC,Leads')
    expect(csv.split('\r\n').at(-1)!.startsWith('Total,')).toBe(true)
    expect(csv).not.toMatch(/NaN|Infinity/)
  })

  test('non-CSV exports are full-version only', async () => {
    const user = userEvent.setup()
    await pageReady('summary')
    await user.click(screen.getByRole('button', { name: 'Export' }))
    await user.click(await screen.findByRole('menuitem', { name: /PDF/ }))
    expect(downloadCsv).not.toHaveBeenCalled()
    expect(await screen.findByText(msg('toast.fullVersionOnly'))).toBeInTheDocument()
  })
})

describe('statistics page: empty period (review focus 3)', () => {
  test('an empty period shows statistics.empty and no NaN anywhere in the DOM', async () => {
    await pageReady('summary', '?from=2030-01-01&to=2030-01-02')
    expect(await screen.findByText(msg('statistics.empty.title'))).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/NaN|Infinity|undefined/)
  })

  test('reset filters from the empty state restores the data', async () => {
    const user = userEvent.setup()
    await pageReady('summary', '?from=2030-01-01&to=2030-01-02')
    await user.click(await screen.findByRole('button', { name: 'Reset filters' }))
    await waitFor(() => expect(screen.queryByText(msg('statistics.empty.title'))).not.toBeInTheDocument())
  })

  test('a filter without matches shows the empty state without NaN', async () => {
    await pageReady('clickunder', '?place=1')
    expect(await screen.findByText(msg('statistics.empty.title'))).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/)
  })

  test('every format renders its table without NaN', async () => {
    for (const type of ['summary', 'mobile-banner', 'clickunder', 'video', 'brand-logo'] as const) {
      const { unmount } = renderWithProviders(<StatisticsPage type={type} />)
      await waitFor(() => expect(screen.queryByRole('table')).not.toBeNull())
      await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull())
      expect(document.body.textContent, type).not.toMatch(/NaN|Infinity/)
      unmount()
    }
  })

  test('buildStatsCsv: zero rows keep finite numbers', () => {
    const zero = totals([])
    const labels = {
      column: (c: string) => c,
      dimensionText: (_d: string, v: unknown) => String(v ?? ''),
      notApplicable: () => false,
      metricRaw: (_m: string, v: number) => (Number.isFinite(v) ? v : 0),
    } as unknown as StatsLabels
    const csv = buildStatsCsv(['date', 'costs', 'ctr', 'cpc'], [], zero, labels, 'Total')
    expect(csv).toBe('﻿date,costs,ctr,cpc')
    const row: StatRow = { ...zero, key: { date: '2026-11-26' } }
    const withRow = buildStatsCsv(['date', 'costs', 'ctr'], [row], zero, labels, 'Total')
    expect(withRow).toBe('﻿date,costs,ctr\r\n2026-11-26,0,0\r\nTotal,0,0')
  })
})

describe('statistics helpers', () => {
  const today = TODAY

  test('parseStatsParams falls back to defaults on junk', () => {
    const s = parseStatsParams(new URLSearchParams('from=garbage&to=2026-13-40&campaign=x,2,2,-1&cols=zzz'), 'summary', today)
    expect(s.period).toEqual(defaultPeriod(today))
    expect(s.filters.campaignIds).toEqual([2])
    expect(s.columns).toEqual(defaultColumns('summary'))
  })

  test('parseStatsParams reads presets, ranges and swaps reversed dates', () => {
    expect(parseStatsParams(new URLSearchParams('preset=lastMonth'), 'summary', today).period).toEqual({
      from: '2026-10-01',
      to: '2026-10-31',
      preset: 'lastMonth',
    })
    expect(parseStatsParams(new URLSearchParams('from=2026-11-10&to=2026-11-01'), 'video', today).period).toEqual({
      from: '2026-11-01',
      to: '2026-11-10',
      preset: 'custom',
    })
  })

  test('the Summary page has no ad block filter', () => {
    expect(parseStatsParams(new URLSearchParams('adBlock=3'), 'summary', today).filters.adBlockIds).toEqual([])
    expect(parseStatsParams(new URLSearchParams('adBlock=3'), 'video', today).filters.adBlockIds).toEqual([3])
  })

  test('buildStatsQueryString round-trips', () => {
    const state = parseStatsParams(
      new URLSearchParams('preset=last30&campaign=1,2&region=North%20America&place=1024&cols=date,geo,costs'),
      'mobile-banner',
      today,
    )
    const qs = buildStatsQueryString('mobile-banner', state)
    expect(qs).toContain('campaign=1,2')
    expect(qs).toContain('region=North%20America')
    expect(parseStatsParams(new URLSearchParams(qs), 'mobile-banner', today)).toEqual(state)
  })

  test('default columns are omitted from the query string', () => {
    const qs = buildStatsQueryString('summary', parseStatsParams(new URLSearchParams(''), 'summary', today))
    expect(qs).not.toContain('cols=')
  })

  test('column helpers', () => {
    expect(displayColumns('clickunder')[0]).toBe('date')
    expect(orderColumns('clickunder', ['clicks', 'date', 'shows'])).toEqual(['date', 'clicks'])
    expect(defaultColumns('clickunder')).toEqual(['date', 'costs', 'clicks', 'cpc', 'leads'])
  })

  test('kpiMetrics', () => {
    expect(kpiMetrics('summary', allowedColumns('summary'))).toEqual(['costs', 'shows', 'clicks', 'cpc', 'leads'])
    expect(kpiMetrics('clickunder', allowedColumns('clickunder'))).toEqual(['costs', 'clicks', 'cpc', 'leads'])
    expect(kpiMetrics('video', allowedColumns('video'))).toEqual(['costs', 'shows', 'clicks', 'ctr', 'cpc', 'leads'])
  })

  test('previousRange and daysOf', () => {
    expect(previousRange({ from: '2026-11-20', to: '2026-11-26' })).toEqual({ from: '2026-11-13', to: '2026-11-19' })
    expect(daysOf({ from: '2026-11-25', to: '2026-11-26' })).toHaveLength(2)
  })

  test('kpiDelta: no previous value, direction, tone and cap', () => {
    const pct = deltaFormat('en')
    expect(kpiDelta(5, 0, 'higher', pct).hasPrev).toBe(false)
    expect(kpiDelta(null, 5, 'higher', pct).hasPrev).toBe(false)
    expect(kpiDelta(12, 10, 'higher', pct)).toMatchObject({ direction: 'up', tone: 'good', text: '20%' })
    expect(kpiDelta(12, 10, 'lower', pct)).toMatchObject({ direction: 'up', tone: 'bad' })
    expect(kpiDelta(8, 10, 'neutral', pct)).toMatchObject({ direction: 'down', tone: 'neutral' })
    expect(kpiDelta(10, 10, 'higher', pct)).toMatchObject({ direction: 'flat' })
    expect(kpiDelta(100000, 1, 'higher', pct).text).toMatch(/^> /)
  })

  test('the store seed is untouched by the page tests', () => {
    expect(useDemo.getState().campaigns).toHaveLength(7)
  })
})
