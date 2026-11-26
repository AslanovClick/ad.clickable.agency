import { setRequestLocale } from 'next-intl/server'
import { CampaignList } from '@/features/campaigns/CampaignList'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('campaigns')

export default async function CampaignListPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <CampaignList />
}
