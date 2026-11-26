import { beforeEach, describe, expect, test, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dashboard } from '@/features/dashboard/Dashboard'
import { runwayDays } from '@/features/dashboard/runway'
import { dayPart } from '@/features/dashboard/greeting'
import {
  avgDailySpend,
  dailySeries,
  dashboardKpis,
  formatSplit,
  lastDays,
  topBy,
} from '@/features/dashboard/useDashboardData'
import { FORMAT_KEYS } from '@/lib/data/formats'
import { generateFacts } from '@/lib/data/stats'
import { createSeedState } from '@/lib/data/seed'
import { fmtMoney } from '@/lib/format'
import { renderWithProviders } from './helpers/render'
import { resetNav } from './helpers/nav'
import { resetStore, TODAY } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)
// Recharts cannot draw in jsdom (no layout); the spend chart canvas is stubbed.
vi.mock('next/dynamic', () => ({ default: () => () => null }))

beforeEach(async () => {
  resetNav()
  await resetStore()
})

const facts = () => generateFacts(createSeedState(TODAY), TODAY)

describe('runwayDays', () => {
  test('no spend gives null', () => {
    expect(runwayDays(1000, 0)).toBeNull()
    expect(runwayDays(1000, -5)).toBeNull()
    expect(runwayDays(1000, Number.NaN)).toBeNull()
    expect(runwayDays(1000, Number.POSITIVE_INFINITY)).toBeNull()
  })
  test('whole days, rounded down', () => {
    expect(runwayDays(1000, 300)).toBe(3)
    expect(runwayDays(100, 300)).toBe(0)
  })
})

describe('dashboard data', () => {
  test('dayPart', () => {
    expect(dayPart(new Date('2026-11-26T09:00:00'))).toBe('morning')
    expect(dayPart(new Date('2026-11-26T12:00:00'))).toBe('afternoon')
    expect(dayPart(new Date('2026-11-26T18:00:00'))).toBe('evening')
  })

  test('lastDays is inclusive of today', () => {
    expect(lastDays(7, TODAY)).toEqual({ from: '2026-11-20', to: '2026-11-26' })
    expect(lastDays(1, TODAY)).toEqual({ from: '2026-11-26', to: '2026-11-26' })
  })

  test('KPIs are finite; CTR comes from display formats only; eCPA is null without leads', () => {
    const k = dashboardKpis(facts(), lastDays(30, TODAY))
    for (const v of [k.costs, k.shows, k.clicks, k.ctr, k.leads]) expect(Number.isFinite(v)).toBe(true)
    expect(k.ctr).toBeLessThan(100)
    expect(k.ecpa === null || Number.isFinite(k.ecpa)).toBe(true)
    const empty = dashboardKpis(facts(), { from: '2030-01-01', to: '2030-01-07' })
    expect(empty).toEqual({ costs: 0, shows: 0, clicks: 0, ctr: 0, leads: 0, ecpa: null })
  })

  test('formatSplit lists all four formats and shares add up to 1', () => {
    const split = formatSplit(facts(), lastDays(30, TODAY))
    expect(split.items.map((i) => i.format)).toEqual(FORMAT_KEYS)
    expect(split.items.reduce((s, i) => s + i.share, 0)).toBeCloseTo(1, 6)
    expect(formatSplit(facts(), { from: '2030-01-01', to: '2030-01-07' }).items.every((i) => i.share === 0)).toBe(true)
  })

  test('topBy, dailySeries and avgDailySpend', () => {
    const top = topBy(facts(), lastDays(30, TODAY), 'campaign')
    expect(top.length).toBeLessThanOrEqual(5)
    expect(top.map((r) => r.costs)).toEqual([...top.map((r) => r.costs)].sort((a, b) => b - a))
    const series = dailySeries(facts(), lastDays(7, TODAY))
    expect(series).toHaveLength(7)
    expect(avgDailySpend(facts(), TODAY)).toBeGreaterThan(0)
  })
})

describe('Dashboard', () => {
  async function ready() {
    renderWithProviders(<Dashboard />)
    await screen.findByRole('region', { name: 'Key figures' })
    await waitFor(() => expect(document.querySelector('[aria-busy="true"]')).toBeNull())
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Good (morning|afternoon|evening), Demo Advertiser/))
  }

  const kpiTiles = () => within(screen.getByRole('region', { name: 'Key figures' })).getAllByRole('listitem')

  test('shows 6 KPI cards on the seed', async () => {
    await ready()
    const tiles = kpiTiles()
    expect(tiles).toHaveLength(6)
    const labels = tiles.map((t) => t.querySelector('p')!.textContent)
    expect(labels).toEqual([
      expect.stringContaining('Spent'),
      expect.stringContaining('Shows'),
      expect.stringContaining('Clicks'),
      expect.stringContaining('CTR'),
      expect.stringContaining('Leads'),
      expect.stringContaining('eCPA'),
    ])
  })

  test('the greeting uses the fixed clock (afternoon at 12:00)', async () => {
    await ready()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Good afternoon, Demo Advertiser')
  })

  test('the donut has 4 segments', async () => {
    await ready()
    await waitFor(() => expect(document.querySelectorAll('circle[data-segment]')).toHaveLength(4))
    const formats = Array.from(document.querySelectorAll('circle[data-segment]')).map((c) => c.getAttribute('data-segment'))
    expect(formats).toEqual(FORMAT_KEYS)
  })

  test('switching 7 to 90 days changes the Spent value', async () => {
    const user = userEvent.setup()
    await ready()
    const spent = () => kpiTiles()[0].querySelector('p:nth-of-type(2)')!.textContent
    const seven = fmtMoney(dashboardKpis(facts(), lastDays(7, TODAY)).costs, 'en')
    const ninety = fmtMoney(dashboardKpis(facts(), lastDays(90, TODAY)).costs, 'en')
    const thirty = fmtMoney(dashboardKpis(facts(), lastDays(30, TODAY)).costs, 'en')
    expect(spent()).toContain(thirty)

    await user.click(screen.getByRole('tab', { name: '7 days' }))
    await waitFor(() => expect(spent()).toContain(seven))
    await user.click(screen.getByRole('tab', { name: '90 days' }))
    await waitFor(() => expect(spent()).toContain(ninety))
    expect(seven).not.toBe(ninety)
  })

  test('the 90-day tab says there is no earlier data instead of a comparison range', async () => {
    const user = userEvent.setup()
    await ready()
    expect(screen.getByText(/^Last 30 days · compared with /)).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: '90 days' }))
    expect(await screen.findByText('Last 90 days · no earlier data to compare with')).toBeInTheDocument()
    expect(screen.queryByText(/compared with/)).not.toBeInTheDocument()
  })

  test('shows a skeleton while switching the period', async () => {
    const user = userEvent.setup()
    await ready()
    await user.click(screen.getByRole('tab', { name: '7 days' }))
    expect(kpiTiles()[0].querySelector('p:nth-of-type(2)')?.textContent ?? '').not.toMatch(/\$/)
    await waitFor(() => expect(kpiTiles()[0].textContent).toMatch(/\$/))
  })

  test('no NaN or Infinity on the page', async () => {
    await ready()
    expect(document.body.textContent).not.toMatch(/NaN|Infinity/)
  })

  test('the balance card shows the runway text', async () => {
    await ready()
    expect(screen.getByText(/Enough for ~\d+ days? at current spend|Enough for less than a day/)).toBeInTheDocument()
  })
})
