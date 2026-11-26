import { Suspense } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { CampaignEditPage } from '@/features/campaigns/CampaignForm'
import { FormSkeleton } from '@/features/shared/FormSkeleton'

export default async function CampaignEdit({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<FormSkeleton />}>
      <CampaignEditPage />
    </Suspense>
  )
}
