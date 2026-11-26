import { Suspense } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { CampaignEditPage, CampaignFormSkeleton } from '@/features/campaigns/CampaignForm'

export default async function CampaignEdit({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<CampaignFormSkeleton />}>
      <CampaignEditPage />
    </Suspense>
  )
}
