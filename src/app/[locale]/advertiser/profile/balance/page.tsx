import { setRequestLocale } from 'next-intl/server'
import { BalancePage } from '@/features/balance/BalancePage'

export default async function BalanceRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <BalancePage />
}
