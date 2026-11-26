import { setRequestLocale } from 'next-intl/server'
import { CampaignAddPage } from '@/features/campaigns/CampaignForm'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('campaignAdd')

export default async function CampaignAdd({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <CampaignAddPage />
}
