import { setRequestLocale } from 'next-intl/server'
import { ForgotForm } from '@/features/auth/ForgotForm'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('forgotPassword')

export default async function ForgotPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <ForgotForm />
}
