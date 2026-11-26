import type { ReactElement, ReactNode } from 'react'
import { render, type RenderOptions } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import en from '../../../messages/en.json'
import uk from '../../../messages/uk.json'
import { ToastProvider } from '@/components/ui'

export type TestLocale = 'en' | 'uk'

const MESSAGES = { en, uk }

/** Look up a message in the English (or Ukrainian) catalogue by dotted key. */
export function msg(key: string, locale: TestLocale = 'en'): string {
  const v = key.split('.').reduce<unknown>((a, s) => (a as Record<string, unknown>)?.[s], MESSAGES[locale])
  if (typeof v !== 'string') throw new Error(`Missing test message: ${key}`)
  return v
}

export function Providers({ children, locale = 'en' }: { children: ReactNode; locale?: TestLocale }) {
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={MESSAGES[locale]}
      timeZone="UTC"
      onError={(e) => {
        throw e
      }}
    >
      <ToastProvider>{children}</ToastProvider>
    </NextIntlClientProvider>
  )
}

export function renderWithProviders(
  ui: ReactElement,
  { locale = 'en', ...options }: { locale?: TestLocale } & Omit<RenderOptions, 'wrapper'> = {},
) {
  return render(ui, {
    wrapper: ({ children }) => <Providers locale={locale}>{children}</Providers>,
    ...options,
  })
}
