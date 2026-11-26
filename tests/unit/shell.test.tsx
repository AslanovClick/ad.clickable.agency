import { beforeEach, describe, expect, test, vi } from 'vitest'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Sidebar } from '@/components/shell/Sidebar'
import { LocaleSwitch } from '@/components/shell/LocaleSwitch'
import { RechargeModal, validateRechargeAmount } from '@/components/shell/RechargeModal'
import { findActiveNav, isHrefActive } from '@/components/shell/nav'
import { useDemo } from '@/lib/data/store'
import { renderWithProviders } from './helpers/render'
import { resetNav, setNav } from './helpers/nav'
import { resetStore } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)

beforeEach(async () => {
  resetNav()
  await resetStore()
})

describe('nav helpers', () => {
  test('section list pages own their add/edit pages', () => {
    expect(isHrefActive('/advertiser/clickunder/list/', '/en/advertiser/clickunder/edit/')).toBe(true)
    expect(isHrefActive('/advertiser/campaign/list/', '/uk/advertiser/campaign/traffic/')).toBe(true)
    expect(isHrefActive('/advertiser/statistics/video/', '/en/advertiser/statistics/clickunder/')).toBe(false)
    expect(findActiveNav('/en/advertiser/statistics/video/')?.group?.id).toBe('statistics')
  })
})

describe('Sidebar', () => {
  test('on /clickunder/list "Clickunder" inside "Ad blocks" is active and the group is expanded', () => {
    setNav('/en/advertiser/clickunder/list/')
    renderWithProviders(<Sidebar />)
    const group = screen.getByRole('button', { name: 'Ad blocks' })
    expect(group).toHaveAttribute('aria-expanded', 'true')
    const list = document.getElementById(group.getAttribute('aria-controls') as string) as HTMLElement
    const item = within(list).getByRole('link', { name: 'Clickunder' })
    expect(item).toHaveAttribute('aria-current', 'page')
    // the Statistics group stays collapsed
    expect(screen.getByRole('button', { name: 'Statistics' })).toHaveAttribute('aria-expanded', 'false')
  })

  test('groups toggle by hand', async () => {
    const user = userEvent.setup()
    setNav('/en/advertiser/home/')
    renderWithProviders(<Sidebar />)
    const group = screen.getByRole('button', { name: 'Statistics' })
    expect(group).toHaveAttribute('aria-expanded', 'false')
    await user.click(group)
    expect(group).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Summary' })).toBeInTheDocument()
  })

  test('the Messages badge shows 3 unread', async () => {
    renderWithProviders(<Sidebar />)
    const link = await screen.findByRole('link', { name: /Messages/ })
    expect(await within(link).findByText('3')).toBeInTheDocument()
  })

  test('the badge follows reading messages', async () => {
    renderWithProviders(<Sidebar />)
    const link = await screen.findByRole('link', { name: /Messages/ })
    await within(link).findByText('3')
    const first = useDemo.getState().messages.find((m) => !m.read)!
    act(() => useDemo.getState().markMessageRead(first.id))
    expect(await within(link).findByText('2')).toBeInTheDocument()
  })
})

describe('LocaleSwitch', () => {
  test('is a no-op for the current language', async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign, pathname: '/en/advertiser/home/', search: '' })
    renderWithProviders(<LocaleSwitch />)
    await user.click(screen.getByRole('button', { name: 'EN' }))
    expect(assign).not.toHaveBeenCalled()
    expect(useDemo.getState().profile.language).toBe('en')
    vi.unstubAllGlobals()
  })

  test('review focus 5: switching language keeps path and query and saves it to the profile', async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    vi.stubGlobal('location', {
      ...window.location,
      assign,
      pathname: '/en/advertiser/campaign/edit/',
      search: '?id=3',
    })
    renderWithProviders(<LocaleSwitch />)
    const uk = screen.getByRole('button', { name: /UK|УКР|Укр/i })
    await user.click(uk)
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/uk/advertiser/campaign/edit/?id=3'))
    expect(useDemo.getState().profile.language).toBe('uk')
    vi.unstubAllGlobals()
  })
})

describe('RechargeModal', () => {
  test('validateRechargeAmount', () => {
    expect(validateRechargeAmount('')).toBe('required')
    expect(validateRechargeAmount('abc')).toBe('number')
    expect(validateRechargeAmount('50')).toBe('min')
    expect(validateRechargeAmount('-5')).toBe('min')
    expect(validateRechargeAmount('2000000')).toBe('max')
    expect(validateRechargeAmount('1000')).toBeNull()
    expect(validateRechargeAmount('1000,50')).toBeNull()
  })

  async function openModal() {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithProviders(<RechargeModal open onClose={onClose} />)
    const dialog = await screen.findByRole('dialog')
    const submit = within(dialog).getByRole('button', { name: 'Request invoice' })
    await vi.waitFor(() => expect(submit).toBeEnabled())
    return { user, dialog, submit, onClose }
  }

  test('amount 50 shows validation.min and creates nothing', async () => {
    const { user, dialog, submit } = await openModal()
    const spy = vi.spyOn(useDemo.getState(), 'requestInvoice')
    await user.type(within(dialog).getByRole('textbox'), '50')
    await user.click(submit)
    expect(within(dialog).getByText('Must be at least $100')).toBeInTheDocument()
    expect(spy).not.toHaveBeenCalled()
  })

  test('amount 1000 calls requestInvoice(1000) and shows the success screen', async () => {
    const { user, dialog, submit } = await openModal()
    const spy = vi.spyOn(useDemo.getState(), 'requestInvoice')
    await user.type(within(dialog).getByRole('textbox'), '1000')
    await user.click(submit)
    expect(spy).toHaveBeenCalledWith(1000)
    const pending = useDemo.getState().payments.filter((p) => p.status === 'PENDING')
    expect(pending).toHaveLength(1)
    expect(pending[0].amount).toBe(1000)
    expect(await screen.findByText('$1,000.00')).toBeInTheDocument()
  })

  test('quick amount chips fill the field', async () => {
    const { user, dialog } = await openModal()
    await user.click(within(dialog).getByRole('button', { name: '$500' }))
    expect(within(dialog).getByRole('textbox')).toHaveValue('500')
  })
})
