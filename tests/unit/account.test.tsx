import { beforeEach, describe, expect, test, vi } from 'vitest'
import { act, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MessageList } from '@/features/messages/MessageList'
import { BalancePage } from '@/features/balance/BalancePage'
import { BALANCE_DAYS, buildBalanceSeries, spendByDate } from '@/features/balance/balanceSeries'
import { ProfileForm } from '@/features/profile/ProfileForm'
import { buildTimeZoneOptions, gmtOffsetLabel } from '@/features/profile/timeZones'
import { FinanceStrip } from '@/components/shell/FinanceStrip'
import { Sidebar } from '@/components/shell/Sidebar'
import { useDemo, useSeedFacts } from '@/lib/data/store'
import type { Payment } from '@/lib/data/types'
import { fmtMoney } from '@/lib/format'
import { msg, renderWithProviders } from './helpers/render'
import { resetNav, setNav } from './helpers/nav'
import { resetStore, TODAY } from './helpers/store'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)
// Recharts cannot draw in jsdom (no layout); the balance chart canvas is stubbed.
vi.mock('next/dynamic', () => ({ default: () => () => null }))

beforeEach(async () => {
  resetNav()
  await resetStore()
})

// ---------- Messages ----------

describe('messages', () => {
  const unreadBadge = async () => {
    const link = await screen.findByRole('link', { name: /Messages/ })
    return link
  }

  test('opening a message reduces the unread badge and marks it read', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <>
        <Sidebar />
        <MessageList />
      </>,
    )
    const link = await unreadBadge()
    expect(await within(link).findByText('3')).toBeInTheDocument()
    expect(await screen.findByText('3 unread')).toBeInTheDocument()

    const unread = useDemo.getState().messages.filter((m) => !m.read)
    const target = unread[0]
    await user.click(await screen.findByText(target.title))

    expect(await within(link).findByText('2')).toBeInTheDocument()
    expect(screen.getByText('2 unread')).toBeInTheDocument()
    expect(useDemo.getState().messages.find((m) => m.id === target.id)?.read).toBe(true)
    // the drawer shows the full text
    const drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByRole('heading', { name: target.title })).toBeInTheDocument()
  })

  test('opening an already read message does not change the counter', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MessageList />)
    const read = useDemo.getState().messages.find((m) => m.read)!
    await user.click(await screen.findByText(read.title))
    expect(screen.getByText('3 unread')).toBeInTheDocument()
  })

  test('Mark all as read clears the counter and disables the button', async () => {
    const user = userEvent.setup()
    renderWithProviders(<MessageList />)
    await screen.findByText('3 unread')
    await user.click(screen.getByRole('button', { name: 'Mark all as read' }))
    expect(await screen.findByText('All caught up')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeDisabled()
  })

  test('seed messages are translated in uk; messages without an i18n key keep their stored text', async () => {
    const user = userEvent.setup()
    useDemo.setState((s) => ({
      messages: [
        ...s.messages,
        { id: 1001, createdAt: '2026-11-26T11:00:00.000Z', title: 'Plain title', text: 'Plain text', read: true },
      ],
    }))
    renderWithProviders(<MessageList />, { locale: 'uk' })
    expect(await screen.findByText(msg('messages.seedMessages.welcome.title', 'uk'))).toBeInTheDocument()
    expect(screen.queryByText('Welcome to Clickable')).not.toBeInTheDocument()
    expect(screen.getByText('Plain title')).toBeInTheDocument()
    // params are interpolated
    expect(screen.getByText(/Кампанія «Poker Rakeback — UA» досягла денного ліміту/)).toBeInTheDocument()
    // the drawer shows the fallback text of a message without a key
    await user.click(screen.getByText('Plain title'))
    const drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByRole('heading', { name: 'Plain title' })).toBeInTheDocument()
    expect(within(drawer).getByText('Plain text')).toBeInTheDocument()
  })

  test('messages are listed newest first', async () => {
    renderWithProviders(<MessageList />)
    await screen.findByText('3 unread')
    const sorted = [...useDemo.getState().messages].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    const first = within(screen.getByRole('table')).getAllByRole('row')[1]
    expect(first).toHaveTextContent(sorted[0].title)
  })
})

// ---------- Balance ----------

describe('balance', () => {
  test('Simulate payment on a PENDING row switches it to Paid and raises the balance in FinanceStrip', async () => {
    const user = userEvent.setup()
    const before = useDemo.getState().balance
    const id = useDemo.getState().requestInvoice(1000)
    renderWithProviders(
      <>
        <FinanceStrip />
        <BalancePage />
      </>,
    )
    await waitFor(() => expect(screen.getAllByText(fmtMoney(before, 'en')).length).toBeGreaterThan(0))

    const pendingRows = within(screen.getByRole('table')).getAllByRole('row').filter((r) => within(r).queryByText('Pending'))
    expect(pendingRows).toHaveLength(1)
    await user.click(within(pendingRows[0]).getByRole('button', { name: 'Simulate payment' }))

    const after = fmtMoney(before + 1000, 'en')
    await waitFor(() => expect(screen.getAllByText(after).length).toBeGreaterThanOrEqual(2)) // strip and card
    expect(within(screen.getByRole('table')).queryByText('Pending')).not.toBeInTheDocument()
    expect(useDemo.getState().payments.find((p) => p.id === id)).toMatchObject({ status: 'PAID' })
    expect(await screen.findByText(/Payment of \$1,000\.00 received/)).toBeInTheDocument()
    // the strip's Balance cell shows the new amount
    const balanceTerm = screen.getByText('Balance', { selector: 'dt' })
    expect(balanceTerm.nextElementSibling).toHaveTextContent(after)
  })

  test('PAID rows have no action button', async () => {
    renderWithProviders(<BalancePage />)
    await screen.findByText('Recharge history')
    await waitFor(() => expect(within(screen.getByRole('table')).getAllByRole('row').length).toBeGreaterThan(1))
    expect(screen.queryByRole('button', { name: 'Simulate payment' })).not.toBeInTheDocument()
  })

  test('buildBalanceSeries ends at the current balance and counts only PAID top-ups', () => {
    const today = new Date('2026-11-26T12:00:00')
    const payments: Payment[] = [
      { id: 1, createdAt: '2026-11-24T10:00:00', type: 'Wire (USD)', amount: 500, status: 'PAID', balanceAfter: null },
      { id: 2, createdAt: '2026-11-25T10:00:00', type: 'Wire (USD)', amount: 900, status: 'PENDING', balanceAfter: null },
    ]
    const spend = new Map([
      ['2026-11-25', 100],
      ['2026-11-26', 50],
    ])
    const s = buildBalanceSeries(payments, spend, 1000, today, 4)
    expect(s.map((p) => p.date)).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26'])
    expect(s.at(-1)!.balance).toBe(1000)
    expect(s[2].balance).toBe(1050)
    expect(s[1].topUp).toBe(500)
    expect(s[1].balance).toBe(1150)
    expect(s[0].balance).toBe(650)
    expect(buildBalanceSeries([], new Map(), 5, today)).toHaveLength(BALANCE_DAYS)
  })

  test('the seed balance series ends at the store balance', () => {
    const { payments, balance } = useDemo.getState()
    const s = buildBalanceSeries(payments, new Map(), balance, TODAY)
    expect(s.at(-1)!.balance).toBe(balance)
  })

  test('deleting a seed campaign keeps the balance series non-negative and ending at the balance', () => {
    act(() => useDemo.getState().deleteCampaign(2))
    const { result } = renderHook(() => useSeedFacts())
    const { payments, balance } = useDemo.getState()
    const s = buildBalanceSeries(payments, spendByDate(result.current, TODAY), balance, TODAY)
    expect(s).toHaveLength(BALANCE_DAYS)
    for (const p of s) expect(p.balance).toBeGreaterThanOrEqual(0)
    expect(s.at(-1)!.balance).toBe(balance)
  })
})

// ---------- Profile ----------

describe('profile', () => {
  const cardOf = (heading: string) => screen.getByRole('heading', { name: heading }).closest('section')! as HTMLElement

  async function ready() {
    renderWithProviders(<ProfileForm />)
    await screen.findByRole('heading', { name: 'Password' })
  }

  test('a 7-character new password shows validation.passwordLength', async () => {
    const user = userEvent.setup()
    await ready()
    const card = within(cardOf('Password'))
    await user.type(card.getByLabelText('Current password'), 'oldpass')
    await user.type(card.getByLabelText('New password'), '1234567')
    await user.type(card.getByLabelText('Confirm new password'), '1234567')
    await user.click(card.getByRole('button', { name: 'Change password' }))
    // the card description says the same, so the error makes it appear twice
    expect(card.getAllByText('Use at least 8 characters')).toHaveLength(2)
    expect(card.getByLabelText('New password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText(msg('toast.passwordChanged'))).not.toBeInTheDocument()
  })

  test('mismatching passwords show validation.passwordMatch', async () => {
    const user = userEvent.setup()
    await ready()
    const card = within(cardOf('Password'))
    await user.type(card.getByLabelText('Current password'), 'oldpass')
    await user.type(card.getByLabelText('New password'), '12345678')
    await user.type(card.getByLabelText('Confirm new password'), '12345679')
    await user.click(card.getByRole('button', { name: 'Change password' }))
    expect(card.getByText(msg('validation.passwordMatch'))).toBeInTheDocument()
  })

  test('the current password is required', async () => {
    const user = userEvent.setup()
    await ready()
    const card = within(cardOf('Password'))
    await user.type(card.getByLabelText('New password'), '12345678')
    await user.type(card.getByLabelText('Confirm new password'), '12345678')
    await user.click(card.getByRole('button', { name: 'Change password' }))
    expect(card.getByText(msg('validation.required'))).toBeInTheDocument()
  })

  test('valid passwords show a toast and clear the form', async () => {
    const user = userEvent.setup()
    await ready()
    const card = within(cardOf('Password'))
    await user.type(card.getByLabelText('Current password'), 'oldpass')
    await user.type(card.getByLabelText('New password'), '12345678')
    await user.type(card.getByLabelText('Confirm new password'), '12345678')
    await user.click(card.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByText(msg('toast.passwordChanged'))).toBeInTheDocument()
    expect(card.getByLabelText('New password')).toHaveValue('')
  })

  test('switching language to Українська navigates to the uk path (window.location.assign)', async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    vi.stubGlobal('location', {
      ...window.location,
      assign,
      pathname: '/en/advertiser/profile/index/',
      search: '',
    })
    setNav('/en/advertiser/profile/index/')
    await ready()
    const card = within(cardOf('Preferences'))
    await user.selectOptions(card.getByRole('combobox', { name: 'Default language' }), 'uk')
    await user.click(card.getByRole('button', { name: 'Save' }))
    expect(assign).toHaveBeenCalledWith('/uk/advertiser/profile/index/')
    expect(useDemo.getState().profile.language).toBe('uk')
    vi.unstubAllGlobals()
  })

  test('Default language starts from the active locale, not the stored profile', async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign, pathname: '/uk/advertiser/profile/index/', search: '' })
    setNav('/uk/advertiser/profile/index/')
    expect(useDemo.getState().profile.language).toBe('en')
    renderWithProviders(<ProfileForm />, { locale: 'uk' })
    await screen.findByRole('heading', { name: msg('profile.preferences.title', 'uk') })
    const card = within(cardOf(msg('profile.preferences.title', 'uk')))
    expect(card.getByRole('combobox', { name: msg('profile.preferences.language', 'uk') })).toHaveValue('uk')
    // saving without a change stays on the page and syncs the profile with the interface language
    await user.click(card.getByRole('button', { name: msg('profile.preferences.save', 'uk') }))
    expect(assign).not.toHaveBeenCalled()
    expect(useDemo.getState().profile.language).toBe('uk')
    vi.unstubAllGlobals()
  })

  test('saving preferences without a language change only shows a toast', async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign, pathname: '/en/advertiser/profile/index/', search: '' })
    await ready()
    const card = within(cardOf('Preferences'))
    await user.click(card.getByRole('button', { name: 'Save' }))
    expect(assign).not.toHaveBeenCalled()
    expect(await screen.findByText(msg('toast.profileSaved'))).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  test('balance alert: a negative amount is rejected, a decimal comma is accepted', async () => {
    const user = userEvent.setup()
    await ready()
    const card = within(cardOf('Notifications'))
    const field = card.getByRole('textbox', { name: /Balance alert/ })
    await user.clear(field)
    await user.type(field, '-5')
    await user.click(card.getByRole('button', { name: 'Save' }))
    expect(card.getByText('Must be at least $0')).toBeInTheDocument()

    await user.clear(field)
    await user.type(field, '250,5')
    await user.click(card.getByRole('button', { name: 'Save' }))
    expect(useDemo.getState().profile.balanceAlert).toBe(250.5)
  })

  test('disabling the alert keeps the previous threshold', async () => {
    const user = userEvent.setup()
    const before = useDemo.getState().profile.balanceAlert
    await ready()
    const card = within(cardOf('Notifications'))
    await user.click(card.getByRole('switch'))
    await user.click(card.getByRole('button', { name: 'Save' }))
    expect(useDemo.getState().profile.balanceAlertEnabled).toBe(false)
    expect(useDemo.getState().profile.balanceAlert).toBe(before)
  })

  test('the account e-mail is read-only', async () => {
    await ready()
    expect(within(cardOf('Account')).getByRole('textbox')).toHaveAttribute('readonly')
  })

  test('time zone helpers', () => {
    expect(gmtOffsetLabel('UTC', TODAY)).toBe('GMT+00:00')
    expect(gmtOffsetLabel('Europe/Kyiv', new Date('2026-11-26T12:00:00Z'))).toBe('GMT+02:00')
    // the saved zone is always offered, even when the engine names it differently (Europe/Kiev)
    const options = buildTimeZoneOptions(new Date('2026-11-26T12:00:00Z'), ['Europe/Kyiv'])
    expect(options.some((o) => o.value === 'UTC')).toBe(true)
    expect(options.find((o) => o.value === 'Europe/Kyiv')?.label).toBe('Europe/Kyiv (GMT+02:00)')
  })
})
