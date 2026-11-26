import { Suspense } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { AdBlockAddPage } from '@/features/adblocks/form/AdBlockForm'
import { FormSkeleton } from '@/features/shared/FormSkeleton'
import { FORMAT_KEYS } from '@/lib/data/formats'
import type { FormatKey } from '@/lib/data/types'
import { routing } from '@/i18n/routing'
import { adBlockTitle } from '@/i18n/metadata'

export const generateMetadata = adBlockTitle('add')

export const dynamicParams = false

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => FORMAT_KEYS.map((format) => ({ locale, format })))
}

export default async function AdBlockAdd({ params }: { params: Promise<{ locale: string; format: string }> }) {
  const { locale, format } = await params
  setRequestLocale(locale)
  return (
    <Suspense fallback={<FormSkeleton layout="split" />}>
      <AdBlockAddPage key={format} format={format as FormatKey} />
    </Suspense>
  )
}
