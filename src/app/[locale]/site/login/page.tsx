import { setRequestLocale } from 'next-intl/server'
import { LoginForm } from '@/features/auth/LoginForm'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('login')

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <LoginForm />
}
