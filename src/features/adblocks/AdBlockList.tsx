'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { parseISO } from 'date-fns'
import { LoaderCircle, Plus } from 'lucide-react'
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
import { FORMATS } from '@/lib/data/formats'
import { adBlockActions } from '@/lib/data/status'
import { aggregate } from '@/lib/data/stats'
import { getToday, useDemo, useDemoHydrated, useFacts } from '@/lib/data/store'
import type { AdBlock, Campaign, FormatKey } from '@/lib/data/types'
import type { Locale } from '@/i18n/routing'
import { fmtDate, fmtMoney } from '@/lib/format'
import { presetRange, toIsoDate } from '@/lib/period'
import { AdBlockFilters, EMPTY_FILTERS, matchesFilters, type AdBlockFilterValue } from './AdBlockFilters'
import { AdBlockRowActions } from './AdBlockRowActions'
import { AdBlockThumb } from './AdBlockThumb'
import styles from './AdBlockList.module.css'

interface Row {
  block: AdBlock
  createdDate: string
  campaign: Campaign | undefined
  spent: number
}

const FLASH_MS = 2600

export function AdBlockList({ format }: { format: FormatKey }) {
  const t = useTranslations('adblocks')
  const tf = useTranslations('formats')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const hydrated = useDemoHydrated()
  const allBlocks = useDemo((s) => s.adBlocks)
  const campaigns = useDemo((s) => s.campaigns)
  const facts = useFacts()
  const today = useMemo(() => getToday(), [])
  const [filters, setFilters] = useState<AdBlockFilterValue>(EMPTY_FILTERS)
  const [flashId, setFlashId] = useState<number | null>(null)
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(flashTimer.current), [])

  const onCopied = useCallback((id: number) => {
    setFlashId(id)
    clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setFlashId(null), FLASH_MS)
  }, [])

  const blocks = useMemo(() => allBlocks.filter((b) => b.format === format), [allBlocks, format])
  const campaignById = useMemo(() => new Map(campaigns.map((c) => [c.id, c])), [campaigns])

  // Spent for the last 30 days, one aggregation pass for the whole list.
  const spent30 = useMemo(() => {
    const { from, to } = presetRange('last30', today)
    const map = new Map<number, number>()
    for (const r of aggregate(facts, { from, to, types: [format], groupBy: ['adBlock'] })) {
      map.set(Number(r.key.adBlock), r.costs)
    }
    return map
  }, [facts, today, format])

  const allRows = useMemo<Row[]>(
    () =>
      blocks.map((b) => ({
        block: b,
        createdDate: toIsoDate(parseISO(b.createdAt)),
        campaign: campaignById.get(b.campaignId),
        spent: spent30.get(b.id) ?? 0,
      })),
    [blocks, campaignById, spent30],
  )

  const rows = useMemo(
    () => allRows.filter((r) => matchesFilters(r.block, r.createdDate, filters)),
    [allRows, filters],
  )

  const thumbLabels = useMemo(
    () => ({ logo: t('thumb.logo'), video: t('thumb.video'), none: t('thumb.none') }),
    [t],
  )
  const addHref = `/advertiser/${format}/add/`

  const columns: DataTableColumn<Row>[] = [
    {
      key: 'id',
      header: t('columns.id'),
      sortable: true,
      sortValue: (r) => r.block.id,
      width: 80,
      render: (r) => <span className={styles.id}>{r.block.id}</span>,
    },
    {
      key: 'createdAt',
      header: t('columns.createdAt'),
      render: (r) => <span className={styles.date}>{fmtDate(r.block.createdAt, locale)}</span>,
    },
    {
      key: 'title',
      header: t('columns.title'),
      sortable: true,
      sortValue: (r) => r.block.title,
      render: (r) => (
        <div className={styles.titleRow}>
          <AdBlockThumb adBlock={r.block} labels={thumbLabels} />
          {adBlockActions(r.block.status).includes('edit') ? (
            <Link href={`/advertiser/${format}/edit/?id=${r.block.id}`} className={styles.titleLink}>
              {r.block.title}
            </Link>
          ) : (
            <span className={styles.titleText}>{r.block.title}</span>
          )}
        </div>
      ),
    },
    {
      key: 'campaign',
      header: t('columns.campaign'),
      sortable: true,
      sortValue: (r) => r.campaign?.title ?? '',
      render: (r) =>
        r.campaign ? (
          <div className={styles.campaignCell}>
            <Link href={`/advertiser/campaign/edit/?id=${r.campaign.id}`} className={styles.campaignLink}>
              {r.campaign.title}
            </Link>
            {r.campaign.status === 'DISABLE' && <span className={styles.sub}>{t('campaignDisabled')}</span>}
          </div>
        ) : (
          <span className={styles.sub}>{t('campaignMissing')}</span>
        ),
    },
    {
      key: 'status',
      header: t('columns.status'),
      sortable: true,
      sortValue: (r) => r.block.status,
      render: (r) => {
        const { status, rejectReason } = r.block
        if (status === 'REJECT' && rejectReason) {
          return (
            <Tooltip content={rejectReason}>
              <span className={styles.reason} tabIndex={0}>
                <StatusBadge status={status} />
              </span>
            </Tooltip>
          )
        }
        if (status === 'REVIEW') {
          return (
            <span className={styles.review}>
              <StatusBadge status={status} />
              <LoaderCircle className={styles.spinner} aria-label={t('reviewing')} role="img" />
            </span>
          )
        }
        return <StatusBadge status={status} />
      },
    },
    {
      key: 'spent',
      header: t('columns.spent'),
      align: 'right',
      sortable: true,
      sortValue: (r) => r.spent,
      render: (r) => fmtMoney(r.spent, locale),
    },
    {
      key: 'action',
      header: t('columns.action'),
      align: 'right',
      width: 88,
      render: (r) => <AdBlockRowActions adBlock={r.block} onCopied={onCopied} />,
    },
  ]

  const empty =
    allRows.length > 0 ? (
      <EmptyState size="sm" title={t('emptyFiltered.title')} text={t('emptyFiltered.text')} />
    ) : (
      <EmptyState
        size="sm"
        title={t(`empty.title.${format}`)}
        text={t('empty.text')}
        action={
          <Link href={addHref} className={buttonClassName({ variant: 'dark', size: 'sm' })}>
            {t(`add.${format}`)}
          </Link>
        }
      />
    )

  return (
    <>
      <PageHeader
        eyebrow={tf(format)}
        eyebrowDotColor={FORMATS[format].color}
        title={t('title')}
        actions={
          <Link href={addHref} className={buttonClassName({ variant: 'dark' })}>
            <Plus className={styles.btnIcon} aria-hidden="true" />
            {t(`add.${format}`)}
          </Link>
        }
      />
      <AdBlockFilters adBlocks={blocks} today={today} onApply={setFilters} disabled={!hydrated} />
      <DataTable
        aria-label={t('title')}
        columns={columns}
        rows={hydrated ? rows : []}
        loading={!hydrated}
        rowKey={(r) => r.block.id}
        rowClassName={(r) => (r.block.id === flashId ? styles.flash : undefined)}
        defaultSort={{ key: 'id', dir: 'desc' }}
        empty={empty}
      />
    </>
  )
}
