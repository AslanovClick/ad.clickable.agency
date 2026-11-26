import { getTranslations, setRequestLocale } from 'next-intl/server'
import { PageHeader } from '@/components/shell/PageHeader'

// Placeholder so the shell can be viewed; the dashboard replaces it (Task 16).
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const tn = await getTranslations({ locale, namespace: 'nav' })
  const t = await getTranslations({ locale, namespace: 'dashboard' })
  return <PageHeader eyebrow={tn('dashboard')} title={t('title')} />
}
