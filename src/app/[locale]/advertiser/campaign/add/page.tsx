import { setRequestLocale } from 'next-intl/server'
import { CampaignAddPage } from '@/features/campaigns/CampaignForm'

export default async function CampaignAdd({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <CampaignAddPage />
}
