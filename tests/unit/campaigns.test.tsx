import { beforeEach, describe, expect, test, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CampaignList } from '@/features/campaigns/CampaignList'
import { CampaignAddPage, CampaignEditPage } from '@/features/campaigns/CampaignForm'
import { matchesFilters } from '@/features/campaigns/CampaignFilters'
import { parseLimits, validateLimits, limitsToStrings } from '@/features/campaigns/LimitsTabs'
import { useDemo } from '@/lib/data/store'
import { msg, renderWithProviders } from './helpers/render'
import { nav, resetNav, setNav } from './helpers/nav'
import { resetStore } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)

beforeEach(async () => {
  resetNav()
  await resetStore()
})

const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

async function listReady() {
  renderWithProviders(<CampaignList />)
  await waitFor(() => expect(bodyRows().length).toBeGreaterThan(0))
}

describe('campaign list', () => {
  test('shows all 7 seed campaigns', async () => {
    await listReady()
    expect(bodyRows()).toHaveLength(7)
  })

  test('filter Status=PAUSE leaves 1 row on the seed', async () => {
    const user = userEvent.setup()
    await listReady()
    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(await screen.findByRole('option', { name: 'Paused' }))
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(bodyRows()).toHaveLength(1)
    const paused = useDemo.getState().campaigns.find((c) => c.status === 'PAUSE')!
    expect(bodyRows()[0]).toHaveTextContent(paused.title)
  })

  test('Disable in the row menu switches the badge to DISABLE', async () => {
    const user = userEvent.setup()
    await listReady()
    const target = useDemo.getState().campaigns.find((c) => c.status === 'ACTIVE')!
    const row = bodyRows().find((r) => r.textContent?.includes(target.title))!
    expect(within(row).getByText('Active')).toBeInTheDocument()
    await user.click(within(row).getByRole('button', { name: `Actions for ${target.title}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Disable' }))
    const after = bodyRows().find((r) => r.textContent?.includes(target.title))!
    expect(within(after).getByText('Disabled')).toBeInTheDocument()
    expect(useDemo.getState().campaigns.find((c) => c.id === target.id)?.status).toBe('DISABLE')
    expect(await screen.findByText('Campaign disabled')).toBeInTheDocument()
  })

  test('Copy adds a "(copy)" row; Delete asks for confirmation', async () => {
    const user = userEvent.setup()
    await listReady()
    const target = useDemo.getState().campaigns[0]
    const row = bodyRows().find((r) => r.textContent?.includes(target.title))!
    await user.click(within(row).getByRole('button', { name: `Actions for ${target.title}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Copy' }))
    expect(bodyRows()).toHaveLength(8)
    expect(screen.getByText(`${target.title} (copy)`)).toBeInTheDocument()

    const row2 = bodyRows().find((r) => r.textContent?.includes(`${target.title} (copy)`))!
    await user.click(within(row2).getByRole('button', { name: `Actions for ${target.title} (copy)` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete campaign' }))
    await waitFor(() => expect(bodyRows()).toHaveLength(7))
  })

  test('matchesFilters', () => {
    const c = useDemo.getState().campaigns[0]
    expect(matchesFilters(c, '2026-11-01', { date: null, campaignIds: [], statuses: [] })).toBe(true)
    expect(matchesFilters(c, '2026-11-01', { date: null, campaignIds: [999], statuses: [] })).toBe(false)
    expect(
      matchesFilters(c, '2026-11-01', {
        date: { from: '2026-11-02', to: '2026-11-03', preset: 'custom' },
        campaignIds: [],
        statuses: [],
      }),
    ).toBe(false)
  })
})

describe('campaign form', () => {
  test('creating a campaign via the form adds a row to the list', async () => {
    const user = userEvent.setup()
    const first = renderWithProviders(<CampaignAddPage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create campaign' })).toBeEnabled())
    await user.type(screen.getByRole('textbox', { name: /Title/ }), 'Black Friday DE')
    await user.click(screen.getByRole('button', { name: 'Create campaign' }))
    expect(nav.push).toHaveBeenCalledWith('/advertiser/campaign/list/')
    expect(useDemo.getState().campaigns).toHaveLength(8)
    first.unmount()

    await listReady()
    expect(bodyRows()).toHaveLength(8)
    expect(screen.getByText('Black Friday DE')).toBeInTheDocument()
  })

  test('empty title shows the required error and saves nothing', async () => {
    const user = userEvent.setup()
    renderWithProviders(<CampaignAddPage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create campaign' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'Create campaign' }))
    expect(screen.getByText(msg('validation.required'))).toBeInTheDocument()
    expect(useDemo.getState().campaigns).toHaveLength(7)
    expect(nav.push).not.toHaveBeenCalled()
  })

  test('review focus 4: limit -5 gives validation.min and does not save', async () => {
    const user = userEvent.setup()
    renderWithProviders(<CampaignAddPage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create campaign' })).toBeEnabled())
    await user.type(screen.getByRole('textbox', { name: /Title/ }), 'Limited')
    await user.click(screen.getByRole('tab', { name: 'Budget' }))
    const daily = screen.getByRole('textbox', { name: 'Daily' })
    await user.clear(daily)
    await user.type(daily, '-5')
    await user.click(screen.getByRole('button', { name: 'Create campaign' }))
    expect(screen.getByText('Must be at least 0')).toBeInTheDocument()
    expect(useDemo.getState().campaigns).toHaveLength(7)
    expect(nav.push).not.toHaveBeenCalled()
  })

  test('review focus 4: empty limit saves as 0 and a decimal comma is accepted', async () => {
    const user = userEvent.setup()
    renderWithProviders(<CampaignAddPage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create campaign' })).toBeEnabled())
    await user.type(screen.getByRole('textbox', { name: /Title/ }), 'Commas')
    await user.click(screen.getByRole('tab', { name: 'Budget' }))
    const total = screen.getByRole('textbox', { name: 'Total' })
    await user.clear(total)
    await user.type(total, '12,5')
    await user.click(screen.getByRole('button', { name: 'Create campaign' }))
    const created = useDemo.getState().campaigns.find((c) => c.title === 'Commas')!
    expect(created.limits.totalMoney).toBe(12.5)
    expect(created.limits.dailyMoney).toBe(0)
    expect(created.limits.dailyClicks).toBe(0)
  })

  test('limits helpers', () => {
    const v = limitsToStrings({
      dailyClicks: 0,
      totalClicks: 0,
      dailyShows: 0,
      totalShows: 0,
      dailyMoney: 0,
      totalMoney: 0,
    })
    expect(validateLimits({ ...v, dailyClicks: '1.5' }).dailyClicks).toBe('integer')
    expect(validateLimits({ ...v, totalMoney: 'x' }).totalMoney).toBe('number')
    expect(validateLimits({ ...v, dailyShows: '' })).toEqual({})
    expect(parseLimits({ ...v, dailyMoney: '1,239', totalClicks: '' })).toMatchObject({
      dailyMoney: 1.24,
      totalClicks: 0,
    })
  })
})

describe('campaign edit (review focus 1)', () => {
  test('edit?id=999 shows the not-found state with a link to the list', async () => {
    setNav('/en/advertiser/campaign/edit/', '?id=999')
    renderWithProviders(<CampaignEditPage />)
    expect(await screen.findByText(msg('campaigns.notFound'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the list' })).toHaveAttribute('href', '/advertiser/campaign/list/')
  })

  test('a missing or malformed id is also not found', async () => {
    setNav('/en/advertiser/campaign/edit/', '?id=abc')
    const { unmount } = renderWithProviders(<CampaignEditPage />)
    expect(await screen.findByText(msg('campaigns.notFound'))).toBeInTheDocument()
    unmount()
    setNav('/en/advertiser/campaign/edit/', '')
    renderWithProviders(<CampaignEditPage />)
    expect(await screen.findByText(msg('campaigns.notFound'))).toBeInTheDocument()
  })

  test('a deleted campaign id is not found', async () => {
    useDemo.getState().deleteCampaign(3)
    setNav('/en/advertiser/campaign/edit/', '?id=3')
    renderWithProviders(<CampaignEditPage />)
    expect(await screen.findByText(msg('campaigns.notFound'))).toBeInTheDocument()
  })

  test('an existing id opens the prefilled form and saves changes', async () => {
    const user = userEvent.setup()
    const c = useDemo.getState().campaigns.find((x) => x.id === 2)!
    setNav('/en/advertiser/campaign/edit/', '?id=2')
    renderWithProviders(<CampaignEditPage />)
    const title = await screen.findByRole('textbox', { name: /Title/ })
    expect(title).toHaveValue(c.title)
    await user.clear(title)
    await user.type(title, 'Renamed campaign')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(useDemo.getState().campaigns.find((x) => x.id === 2)?.title).toBe('Renamed campaign')
    expect(nav.push).toHaveBeenCalledWith('/advertiser/campaign/list/')
  })
})
