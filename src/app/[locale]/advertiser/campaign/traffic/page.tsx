import { Suspense } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { CampaignFormSkeleton } from '@/features/campaigns/CampaignForm'
import { TrafficChooser } from '@/features/campaigns/TrafficChooser'

export default async function CampaignTraffic({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<CampaignFormSkeleton />}>
      <TrafficChooser />
    </Suspense>
  )
}
