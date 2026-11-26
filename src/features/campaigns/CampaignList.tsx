'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { parseISO } from 'date-fns'
import { Plus } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { PageHeader } from '@/components/shell/PageHeader'
import {
  DataTable,
  EmptyState,
  StatusBadge,
  Tooltip,
  buttonClassName,
  type DataTableColumn,
} from '@/components/ui'
import { aggregate } from '@/lib/data/stats'
import { getToday, useDemo, useDemoHydrated, useFacts } from '@/lib/data/store'
import type { Campaign } from '@/lib/data/types'
import type { Locale } from '@/i18n/routing'
import { fmtDate, fmtMoney, fmtNumber } from '@/lib/format'
import { presetRange, toIsoDate } from '@/lib/period'
import { CampaignFilters, EMPTY_FILTERS, matchesFilters, type CampaignFilterValue } from './CampaignFilters'
import { CampaignRowActions } from './CampaignRowActions'
import styles from './CampaignList.module.css'

interface Row {
  campaign: Campaign
  createdDate: string
  blocks: number
  spent: number
  clicks: number
}

const FLASH_MS = 2600

export function CampaignList() {
  const t = useTranslations('campaigns')
  const tn = useTranslations('nav')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const hydrated = useDemoHydrated()
  const campaigns = useDemo((s) => s.campaigns)
  const adBlocks = useDemo((s) => s.adBlocks)
  const facts = useFacts()
  const today = useMemo(() => getToday(), [])
  const [filters, setFilters] = useState<CampaignFilterValue>(EMPTY_FILTERS)
  const [flashId, setFlashId] = useState<number | null>(null)
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(flashTimer.current), [])

  const onCopied = useCallback((id: number) => {
    setFlashId(id)
    clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setFlashId(null), FLASH_MS)
  }, [])

  // Spent / clicks for the last 30 days, one aggregation for all campaigns.
  const last30 = useMemo(() => {
    const { from, to } = presetRange('last30', today)
    const map = new Map<number, { spent: number; clicks: number }>()
    for (const r of aggregate(facts, { from, to, groupBy: ['campaign'] })) {
      map.set(Number(r.key.campaign), { spent: r.costs, clicks: r.clicks })
    }
    return map
  }, [facts, today])

  const blockCounts = useMemo(() => {
    const m = new Map<number, number>()
    for (const b of adBlocks) m.set(b.campaignId, (m.get(b.campaignId) ?? 0) + 1)
    return m
  }, [adBlocks])

  const allRows = useMemo<Row[]>(
    () =>
      campaigns.map((c) => {
        const stat = last30.get(c.id)
        return {
          campaign: c,
          createdDate: toIsoDate(parseISO(c.createdAt)),
          blocks: blockCounts.get(c.id) ?? 0,
          spent: stat?.spent ?? 0,
          clicks: stat?.clicks ?? 0,
        }
      }),
    [campaigns, last30, blockCounts],
  )

  const rows = useMemo(
    () => allRows.filter((r) => matchesFilters(r.campaign, r.createdDate, filters)),
    [allRows, filters],
  )

  const columns: DataTableColumn<Row>[] = [
    {
      key: 'id',
      header: t('columns.id'),
      sortable: true,
      sortValue: (r) => r.campaign.id,
      width: 80,
      render: (r) => <span className={styles.id}>{r.campaign.id}</span>,
    },
    {
      key: 'createdAt',
      header: t('columns.createdAt'),
      render: (r) => <span className={styles.date}>{fmtDate(r.campaign.createdAt, locale)}</span>,
    },
    {
      key: 'title',
      header: t('columns.title'),
      sortable: true,
      sortValue: (r) => r.campaign.title,
      render: (r) => (
        <div className={styles.titleCell}>
          <Link href={`/advertiser/campaign/edit/?id=${r.campaign.id}`} className={styles.titleLink}>
            {r.campaign.title}
          </Link>
          <span className={styles.sub}>{t('adBlocksCount', { count: r.blocks })}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('columns.status'),
      sortable: true,
      sortValue: (r) => r.campaign.status,
      render: (r) =>
        r.campaign.status === 'PAUSE' && r.campaign.pauseReason ? (
          <Tooltip content={t(`pauseReason.${r.campaign.pauseReason}`)}>
            <span className={styles.reason} tabIndex={0}>
              <StatusBadge status={r.campaign.status} />
            </span>
          </Tooltip>
        ) : (
          <StatusBadge status={r.campaign.status} />
        ),
    },
    {
      key: 'spent',
      header: t('columns.spent'),
      align: 'right',
      render: (r) => fmtMoney(r.spent, locale),
    },
    {
      key: 'clicks',
      header: t('columns.clicks'),
      align: 'right',
      render: (r) => fmtNumber(r.clicks, locale),
    },
    {
      key: 'action',
      header: t('columns.action'),
      align: 'right',
      width: 88,
      render: (r) => <CampaignRowActions campaign={r.campaign} adBlockCount={r.blocks} onCopied={onCopied} />,
    },
  ]

  const empty =
    allRows.length > 0 ? (
      <EmptyState size="sm" title={t('emptyFiltered.title')} text={t('emptyFiltered.text')} />
    ) : (
      <EmptyState
        size="sm"
        title={t('empty.title')}
        text={t('empty.text')}
        action={
          <Link href="/advertiser/campaign/add/" className={buttonClassName({ variant: 'dark', size: 'sm' })}>
            {t('add')}
          </Link>
        }
      />
    )

  return (
    <>
      <PageHeader
        eyebrow={tn('campaigns')}
        title={t('title')}
        actions={
          <Link href="/advertiser/campaign/add/" className={buttonClassName({ variant: 'dark' })}>
            <Plus className={styles.btnIcon} aria-hidden="true" />
            {t('add')}
          </Link>
        }
      />
      <CampaignFilters campaigns={campaigns} today={today} onApply={setFilters} disabled={!hydrated} />
      <DataTable
        aria-label={t('title')}
        columns={columns}
        rows={hydrated ? rows : []}
        loading={!hydrated}
        rowKey={(r) => r.campaign.id}
        rowClassName={(r) => (r.campaign.id === flashId ? styles.flash : undefined)}
        defaultSort={{ key: 'id', dir: 'desc' }}
        empty={empty}
      />
    </>
  )
}
