import { beforeEach, describe, expect, test, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoginForm, DEMO_EMAIL } from '@/features/auth/LoginForm'
import { SignupForm, validateSignup } from '@/features/auth/SignupForm'
import { ForgotForm } from '@/features/auth/ForgotForm'
import { msg, renderWithProviders } from './helpers/render'
import { nav, resetNav } from './helpers/nav'

vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)

beforeEach(() => {
  resetNav()
})

const field = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!

describe('login', () => {
  test('the demo account is prefilled and logs in', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginForm />)
    expect(screen.getByRole('textbox', { name: /E-mail/ })).toHaveValue(DEMO_EMAIL)
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(nav.push).toHaveBeenCalledWith('/advertiser/home/')
  })

  test('a malformed e-mail or an empty password blocks the login', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginForm />)
    const email = screen.getByRole('textbox', { name: /E-mail/ })
    await user.clear(email)
    await user.type(email, 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByText(msg('validation.email'))).toBeInTheDocument()
    expect(nav.push).not.toHaveBeenCalled()

    await user.clear(email)
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByText(msg('validation.required'))).toBeInTheDocument()
  })

  test('the password can be revealed', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginForm />)
    const pw = field('password')
    expect(pw).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(pw).toHaveAttribute('type', 'text')
  })
})

describe('signup', () => {
  test('validateSignup', () => {
    expect(validateSignup({ email: 'a@b.co', password: '12345678', confirm: '12345678', consent: true })).toEqual({
      email: null,
      password: null,
      confirm: null,
      consent: null,
    })
    expect(validateSignup({ email: '', password: '1234567', confirm: 'x', consent: false })).toEqual({
      email: 'required',
      password: 'passwordLength',
      confirm: 'passwordMatch',
      consent: 'consent',
    })
  })

  test('a valid form opens the cabinet with the welcome flag', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SignupForm />)
    await user.type(screen.getByRole('textbox', { name: /E-mail/ }), 'new@user.io')
    await user.type(field('new-password'), '12345678')
    await user.type(field('confirm-password'), '12345678')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(nav.push).toHaveBeenCalledWith('/advertiser/home/?welcome=1')
  })

  test('an empty form shows all errors and does not navigate', async () => {
    const user = userEvent.setup()
    renderWithProviders(<SignupForm />)
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText(msg('validation.consent'))).toBeInTheDocument()
    expect(screen.getAllByText(msg('validation.required')).length).toBeGreaterThanOrEqual(2)
    expect(nav.push).not.toHaveBeenCalled()
  })
})

describe('forgot password', () => {
  test('a valid e-mail shows the confirmation, an invalid one an error', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ForgotForm />)
    await user.type(screen.getByRole('textbox', { name: /E-mail/ }), 'nope')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(screen.getByText(msg('validation.email'))).toBeInTheDocument()

    await user.clear(screen.getByRole('textbox', { name: /E-mail/ }))
    await user.type(screen.getByRole('textbox', { name: /E-mail/ }), 'me@site.com')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(screen.getByRole('heading', { name: 'Check your inbox' })).toBeInTheDocument()
    expect(screen.getByText('me@site.com')).toBeInTheDocument()
  })
})
