import { beforeEach, describe, expect, test, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { TrafficChooser } from '@/features/campaigns/TrafficChooser'
import { parseId } from '@/features/shared/parseId'
import { flagEmoji, regionKey } from '@/features/shared/geo'
import { msg, renderWithProviders } from './helpers/render'
import { resetNav, setNav } from './helpers/nav'
import { resetStore } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)

beforeEach(async () => {
  resetNav()
  await resetStore()
})

describe('shared helpers', () => {
  test('parseId accepts only positive whole numbers', () => {
    expect(parseId('3')).toBe(3)
    expect(parseId('0012')).toBe(12)
    for (const bad of [null, '', 'abc', '-1', '1.5', '1e3', '1234567890']) expect(parseId(bad)).toBeNull()
  })

  test('geo helpers', () => {
    expect(flagEmoji('UA')).toBe('\u{1F1FA}\u{1F1E6}')
    expect(flagEmoji('x')).toBe('')
    expect(regionKey('North America')).toBe('NorthAmerica')
  })
})

describe('traffic chooser', () => {
  test('offers only the formats that can be added from a campaign, prefilling ?campaign=', async () => {
    setNav('/en/advertiser/campaign/traffic/', '?id=2')
    renderWithProviders(<TrafficChooser />)
    const mobile = await screen.findByRole('link', { name: /Mobile/ })
    expect(mobile).toHaveAttribute('href', '/advertiser/mobile-banner/add/?campaign=2')
    expect(screen.getByRole('link', { name: /Clickunder/ })).toHaveAttribute(
      'href',
      '/advertiser/clickunder/add/?campaign=2',
    )
    expect(screen.queryByRole('link', { name: /Video/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Brand logo/ })).not.toBeInTheDocument()
  })

  test('an unknown campaign is not found', async () => {
    setNav('/en/advertiser/campaign/traffic/', '?id=999')
    renderWithProviders(<TrafficChooser />)
    expect(await screen.findByText(msg('campaigns.notFound'))).toBeInTheDocument()
  })
})
