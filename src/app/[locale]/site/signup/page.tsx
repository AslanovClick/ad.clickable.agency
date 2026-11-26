import { setRequestLocale } from 'next-intl/server'
import { SignupForm } from '@/features/auth/SignupForm'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('signup')

export default async function SignupPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <SignupForm />
}
