import { Suspense } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { FormSkeleton } from '@/features/shared/FormSkeleton'
import { TrafficChooser } from '@/features/campaigns/TrafficChooser'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('campaignTraffic')

export default async function CampaignTraffic({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<FormSkeleton />}>
      <TrafficChooser />
    </Suspense>
  )
}
