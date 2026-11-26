import { setRequestLocale } from 'next-intl/server'
import { MessageList } from '@/features/messages/MessageList'

export default async function MessagesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <MessageList />
}
