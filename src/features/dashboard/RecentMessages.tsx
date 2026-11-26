'use client'

import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { ArrowRight, Inbox } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import { useDemo } from '@/lib/data/store'
import { fmtDate } from '@/lib/format'
import { useMessageContent } from '../shared/seedText'
import links from './links.module.css'
import styles from './RecentMessages.module.css'

const MESSAGES_HREF = '/advertiser/message/list/'
const COUNT = 4

export interface RecentMessagesProps {
  hydrated: boolean
  today: Date
  className?: string
}

/** The 4 newest messages; unread ones are bold with a dot. Each row opens Messages. */
export function RecentMessages({ hydrated, today, className }: RecentMessagesProps) {
  const t = useTranslations('dashboard.messages')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const messages = useDemo((s) => s.messages)
  const contentOf = useMessageContent()
  const recent = useMemo(
    () => [...messages].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : b.id - a.id)).slice(0, COUNT),
    [messages],
  )
  const unread = useMemo(() => messages.filter((m) => !m.read).length, [messages])
  const rtf = useMemo(
    () => new Intl.RelativeTimeFormat(locale === 'uk' ? 'uk-UA' : 'en-US', { numeric: 'auto' }),
    [locale],
  )

  const when = (iso: string): string => {
    const days = differenceInCalendarDays(today, parseISO(iso))
    if (days <= 0) return t('today')
    if (days < 7) return rtf.format(-days, 'day')
    return fmtDate(iso, locale)
  }

  return (
    <Card
      className={cx(styles.card, className)}
      title={
        <span className={styles.title}>
          {t('title')}
          {hydrated && unread > 0 && (
            <Badge tone="accent" size="sm">
              {t('unread', { count: unread })}
            </Badge>
          )}
        </span>
      }
      actions={
        <Link href={MESSAGES_HREF} className={links.more}>
          {t('all')}
          <ArrowRight aria-hidden="true" />
        </Link>
      }
    >
      {!hydrated ? (
        <ul className={styles.list} aria-hidden="true">
          {Array.from({ length: COUNT }, (_, i) => (
            <li key={i} className={styles.skeletonRow}>
              <Skeleton width="40%" height={12} />
              <Skeleton width="75%" height={10} />
            </li>
          ))}
        </ul>
      ) : recent.length === 0 ? (
        <EmptyState size="sm" icon={<Inbox />} title={t('empty')} />
      ) : (
        <ul className={styles.list}>
          {recent.map((m) => {
            const { title, text } = contentOf(m)
            return (
              <li key={m.id}>
                <Link href={MESSAGES_HREF} className={cx(styles.row, !m.read && styles.unread)}>
                  <span className={styles.dot} aria-hidden="true" />
                  <span className={styles.body}>
                    <span className={styles.subject}>
                      {!m.read && <span className={styles.srOnly}>{t('unreadMark')}: </span>}
                      {title}
                    </span>
                    <span className={styles.text}>{text}</span>
                  </span>
                  <time className={styles.date} dateTime={m.createdAt}>
                    {when(m.createdAt)}
                  </time>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
