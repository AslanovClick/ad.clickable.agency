import { beforeEach, describe, expect, test, vi } from 'vitest'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AdBlockList } from '@/features/adblocks/AdBlockList'
import { matchesFilters } from '@/features/adblocks/AdBlockFilters'
import { useDemo } from '@/lib/data/store'
import { renderWithProviders } from './helpers/render'
import { nav, resetNav, setNav } from './helpers/nav'
import { resetStore } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)

beforeEach(async () => {
  resetNav()
  setNav('/en/advertiser/clickunder/list/')
  await resetStore()
})

const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)
const rowOf = (title: string) => bodyRows().find((r) => r.textContent?.includes(title))!

async function listReady(format: 'clickunder' | 'mobile-banner' | 'video' | 'brand-logo' = 'clickunder') {
  renderWithProviders(<AdBlockList format={format} />)
  await waitFor(() => expect(bodyRows().length).toBeGreaterThan(0))
}

describe('ad block list', () => {
  test('/clickunder/list shows 6 seed rows', async () => {
    await listReady()
    expect(bodyRows()).toHaveLength(6)
  })

  test.each([
    ['mobile-banner', 7],
    ['video', 4],
    ['brand-logo', 3],
  ] as const)('%s list shows its seed rows', async (format, n) => {
    await listReady(format)
    expect(bodyRows()).toHaveLength(n)
  })

  test('an ARCHIVE row has Restore and no Edit; Restore turns the badge into PAUSE', async () => {
    const user = userEvent.setup()
    const archived = useDemo.getState().adBlocks.find((b) => b.format === 'clickunder' && b.status === 'ARCHIVE')
    expect(archived).toBeDefined()
    await listReady()
    const row = rowOf(archived!.title)
    expect(within(row).getByText('Archived')).toBeInTheDocument()
    // archived blocks are not editable: the title is not a link
    expect(within(row).queryByRole('link', { name: archived!.title })).not.toBeInTheDocument()

    await user.click(within(row).getByRole('button', { name: `Actions for ${archived!.title}` }))
    expect(await screen.findByRole('menuitem', { name: 'Restore' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Edit' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: 'Restore' }))

    const after = rowOf(archived!.title)
    expect(within(after).getByText('Paused')).toBeInTheDocument()
    expect(useDemo.getState().adBlocks.find((b) => b.id === archived!.id)?.status).toBe('PAUSE')
  })

  test('an editable row has Edit in the menu and a link title', async () => {
    const user = userEvent.setup()
    const active = useDemo.getState().adBlocks.find((b) => b.format === 'clickunder' && b.status === 'ACTIVE')!
    await listReady()
    const row = rowOf(active.title)
    expect(within(row).getByRole('link', { name: active.title })).toHaveAttribute(
      'href',
      `/advertiser/clickunder/edit/?id=${active.id}`,
    )
    await user.click(within(row).getByRole('button', { name: `Actions for ${active.title}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Edit' }))
    expect(nav.push).toHaveBeenCalledWith(`/advertiser/clickunder/edit/?id=${active.id}`)
  })

  test('Pause then Activate; Archive asks for confirmation', async () => {
    const user = userEvent.setup()
    const active = useDemo.getState().adBlocks.find((b) => b.format === 'clickunder' && b.status === 'ACTIVE')!
    await listReady()
    await user.click(within(rowOf(active.title)).getByRole('button', { name: `Actions for ${active.title}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Pause' }))
    expect(within(rowOf(active.title)).getByText('Paused')).toBeInTheDocument()

    await user.click(within(rowOf(active.title)).getByRole('button', { name: `Actions for ${active.title}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Activate' }))
    expect(within(rowOf(active.title)).getByText('Active')).toBeInTheDocument()

    await user.click(within(rowOf(active.title)).getByRole('button', { name: `Actions for ${active.title}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    const dialog = await screen.findByRole('dialog')
    expect(useDemo.getState().adBlocks.find((b) => b.id === active.id)?.status).toBe('ACTIVE')
    await user.click(within(dialog).getByRole('button', { name: 'Archive' }))
    expect(within(rowOf(active.title)).getByText('Archived')).toBeInTheDocument()
  })

  test('a block of a DISABLE campaign shows the campaignDisabled caption', async () => {
    const block = useDemo.getState().adBlocks.find((b) => b.format === 'clickunder' && b.campaignId !== 5)!
    act(() => useDemo.getState().toggleCampaign(block.campaignId))
    expect(useDemo.getState().campaigns.find((c) => c.id === block.campaignId)?.status).toBe('DISABLE')
    await listReady()
    expect(within(rowOf(block.title)).getByText('Campaign disabled')).toBeInTheDocument()
  })

  test('filters narrow the rows by status', async () => {
    const user = userEvent.setup()
    await listReady()
    await user.click(screen.getByRole('combobox', { name: 'Status' }))
    await user.click(await screen.findByRole('option', { name: 'Archived' }))
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    const archivedCount = useDemo
      .getState()
      .adBlocks.filter((b) => b.format === 'clickunder' && b.status === 'ARCHIVE').length
    expect(bodyRows()).toHaveLength(archivedCount)
  })

  test('matchesFilters', () => {
    const b = useDemo.getState().adBlocks[0]
    expect(matchesFilters(b, '2026-11-01', { date: null, adBlockIds: [], statuses: [] })).toBe(true)
    expect(matchesFilters(b, '2026-11-01', { date: null, adBlockIds: [99999], statuses: [] })).toBe(false)
  })
})
