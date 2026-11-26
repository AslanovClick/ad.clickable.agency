import { setRequestLocale } from 'next-intl/server'
import { AdBlockList } from '@/features/adblocks/AdBlockList'
import { FORMAT_KEYS } from '@/lib/data/formats'
import type { FormatKey } from '@/lib/data/types'
import { routing } from '@/i18n/routing'
import { adBlockTitle } from '@/i18n/metadata'

export const generateMetadata = adBlockTitle('list')

export const dynamicParams = false

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => FORMAT_KEYS.map((format) => ({ locale, format })))
}

export default async function AdBlockListPage({
  params,
}: {
  params: Promise<{ locale: string; format: string }>
}) {
  const { locale, format } = await params
  setRequestLocale(locale)
  return <AdBlockList key={format} format={format as FormatKey} />
}
