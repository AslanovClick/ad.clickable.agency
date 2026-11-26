import { setRequestLocale } from 'next-intl/server';
import { LoginRedirect } from './LoginRedirect';

export default async function LocaleIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LoginRedirect target={`/${locale}/site/login/`} />;
}
