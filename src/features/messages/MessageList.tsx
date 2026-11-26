'use client'

import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { CheckCheck, Inbox } from 'lucide-react'
import { PageHeader } from '@/components/shell/PageHeader'
import { Button, DataTable, Drawer, EmptyState, Skeleton, type DataTableColumn } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { Locale } from '@/i18n/routing'
import { useDemo, useDemoHydrated } from '@/lib/data/store'
import type { Message } from '@/lib/data/types'
import { fmtDate, fmtDateTime } from '@/lib/format'
import { useMessageContent } from '../shared/seedText'
import styles from './MessageList.module.css'

/** Newest first; ties (same timestamp) by higher id. */
function byNewest(a: Message, b: Message): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1
  return b.id - a.id
}

function firstLine(text: string): string {
  return text.split('\n')[0] ?? ''
}

export function MessageList() {
  const t = useTranslations('messages')
  const tn = useTranslations('nav')
  const tc = useTranslations('common')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const hydrated = useDemoHydrated()
  const messages = useDemo((s) => s.messages)
  const markMessageRead = useDemo((s) => s.markMessageRead)
  const markAllRead = useDemo((s) => s.markAllRead)
  const contentOf = useMessageContent()
  // The id stays set while the drawer animates out, so the content does not vanish mid-close.
  const [openId, setOpenId] = useState<number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const rows = useMemo(() => [...messages].sort(byNewest), [messages])
  const unread = useMemo(() => messages.filter((m) => !m.read).length, [messages])
  const current = useMemo(() => messages.find((m) => m.id === openId) ?? null, [messages, openId])
  const currentContent = current ? contentOf(current) : null

  const open = (m: Message) => {
    setOpenId(m.id)
    setDrawerOpen(true)
    if (!m.read) markMessageRead(m.id)
  }

  const columns: DataTableColumn<Message>[] = [
    {
      key: 'id',
      header: t('columns.id'),
      width: 72,
      className: styles.hideSm,
      render: (m) => <span className={styles.id}>{m.id}</span>,
    },
    {
      key: 'createdAt',
      header: t('columns.createdAt'),
      className: styles.dateCol,
      render: (m) => <span className={styles.date}>{fmtDate(m.createdAt, locale)}</span>,
    },
    {
      key: 'message',
      header: t('columns.message'),
      render: (m) => {
        const { title, text } = contentOf(m)
        return (
          <div className={cx(styles.cell, !m.read && styles.unread)}>
            <span className={styles.dot} aria-hidden="true" />
            <div className={styles.text}>
              <span className={styles.title}>
                {!m.read && <span className={styles.srOnly}>{t('unreadMark')}: </span>}
                {title}
              </span>
              <span className={styles.preview}>{firstLine(text)}</span>
            </div>
          </div>
        )
      },
    },
  ]

  return (
    <>
      <PageHeader
        eyebrow={tn('messages')}
        title={t('title')}
        description={
          hydrated ? (
            unread > 0 ? (
              t('unreadCount', { count: unread })
            ) : (
              t('allRead')
            )
          ) : (
            <Skeleton width={120} height={14} />
          )
        }
        actions={
          <Button
            variant="secondary"
            icon={<CheckCheck aria-hidden="true" />}
            disabled={!hydrated || unread === 0}
            onClick={markAllRead}
          >
            {t('markAllRead')}
          </Button>
        }
      />

      <DataTable
        aria-label={t('list')}
        columns={columns}
        rows={hydrated ? rows : []}
        loading={!hydrated}
        className={styles.table}
        rowKey={(m) => m.id}
        onRowClick={open}
        empty={<EmptyState size="sm" icon={<Inbox />} title={t('empty.title')} text={t('empty.text')} />}
      />

      <Drawer
        open={drawerOpen && current !== null}
        onClose={() => setDrawerOpen(false)}
        eyebrow={t('drawerEyebrow')}
        title={currentContent?.title}
        aria-label={t('drawerEyebrow')}
      >
        {current && (
          <div className={styles.full}>
            <time className={styles.fullDate} dateTime={current.createdAt}>
              {fmtDateTime(current.createdAt, locale)}
            </time>
            <p className={styles.fullText}>{currentContent?.text}</p>
            <Button variant="secondary" size="sm" onClick={() => setDrawerOpen(false)}>
              {tc('close')}
            </Button>
          </div>
        )}
      </Drawer>
    </>
  )
}
