import { setRequestLocale } from 'next-intl/server'
import { BalancePage } from '@/features/balance/BalancePage'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('balance')

export default async function BalanceRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <BalancePage />
}
