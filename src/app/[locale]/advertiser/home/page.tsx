import { setRequestLocale } from 'next-intl/server'
import { Dashboard } from '@/features/dashboard/Dashboard'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('dashboard')

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <Dashboard />
}
