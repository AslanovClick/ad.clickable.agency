import type { ReactNode } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { AuthLayout } from '@/features/auth/AuthLayout'

/** Auth screens (log in, sign up, forgot password): outside the AppShell, no sidebar. */
export default async function SiteLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  return <AuthLayout>{children}</AuthLayout>
}
