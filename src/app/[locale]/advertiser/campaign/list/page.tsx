import { setRequestLocale } from 'next-intl/server'
import { CampaignList } from '@/features/campaigns/CampaignList'

export default async function CampaignListPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <CampaignList />
}
