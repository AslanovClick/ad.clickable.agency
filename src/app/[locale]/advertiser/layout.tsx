import type { ReactNode } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { AppShell } from '@/components/shell/AppShell'

export default async function AdvertiserLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  return <AppShell>{children}</AppShell>
}
