import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import type { FormatKey } from '@/lib/data/types'
import { routing, type Locale } from './routing'

/** Keys of the `meta` namespace that are plain page titles (no placeholders). */
export type PageTitleKey =
  | 'login'
  | 'signup'
  | 'forgotPassword'
  | 'dashboard'
  | 'campaigns'
  | 'campaignAdd'
  | 'campaignEdit'
  | 'campaignTraffic'
  | 'generalSettings'
  | 'messages'
  | 'balance'
  | 'profile'

type LocaleParams = { params: Promise<{ locale: string }> }

export function asLocale(locale: string): Locale {
  return (routing.locales as readonly string[]).includes(locale) ? (locale as Locale) : routing.defaultLocale
}

/** Translator for the `meta` namespace of the given route locale (usable in generateMetadata). */
export async function metaT(locale: string) {
  return getTranslations({ locale: asLocale(locale), namespace: 'meta' })
}

/**
 * `export const generateMetadata = pageTitle('balance')` gives the page a localized
 * `<title>`; the [locale] layout's template appends " · Clickable Ads".
 */
export function pageTitle(key: PageTitleKey) {
  return async ({ params }: LocaleParams): Promise<Metadata> => {
    const { locale } = await params
    const t = await metaT(locale)
    return { title: t(key) }
  }
}

type FormatParams = { params: Promise<{ locale: string; format: string }> }

/** Ad block pages: list → "Mobile", add/edit → "New ad block · Mobile" / "Edit ad block · Mobile". */
export function adBlockTitle(kind: 'list' | 'add' | 'edit') {
  return async ({ params }: FormatParams): Promise<Metadata> => {
    const { locale, format } = await params
    const tf = await getTranslations({ locale: asLocale(locale), namespace: 'formats' })
    const name = tf(format as FormatKey)
    if (kind === 'list') return { title: name }
    const t = await metaT(locale)
    return { title: t(kind === 'add' ? 'adBlockAdd' : 'adBlockEdit', { format: name }) }
  }
}

/** Statistics pages: "Statistics · Summary", "Statistics · Video", … */
export async function statisticsMetadata({
  params,
}: {
  params: Promise<{ locale: string; type: string }>
}): Promise<Metadata> {
  const { locale, type } = await params
  const ts = await getTranslations({ locale: asLocale(locale), namespace: 'statistics.titles' })
  const t = await metaT(locale)
  return { title: t('statistics', { type: ts(type as 'summary' | FormatKey) }) }
}
