import { setRequestLocale } from 'next-intl/server'
import { MessageList } from '@/features/messages/MessageList'
import { pageTitle } from '@/i18n/metadata'

export const generateMetadata = pageTitle('messages')

export default async function MessagesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <MessageList />
}
