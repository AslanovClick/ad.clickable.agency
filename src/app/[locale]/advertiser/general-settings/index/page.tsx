import { setRequestLocale } from 'next-intl/server'
import { GeneralSettingsForm } from '@/features/general-settings/GeneralSettingsForm'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('generalSettings')

export default async function GeneralSettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <GeneralSettingsForm />
}
