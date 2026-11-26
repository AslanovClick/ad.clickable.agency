import { setRequestLocale } from 'next-intl/server'
import { ProfileForm } from '@/features/profile/ProfileForm'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('profile')

export default async function ProfileRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ProfileForm />
}
