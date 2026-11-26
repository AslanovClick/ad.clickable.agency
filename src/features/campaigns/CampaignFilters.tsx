'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button, DateRangePicker, MultiSelect, type DateRangeValue } from '@/components/ui'
import type { Campaign, CampaignStatus } from '@/lib/data/types'
import styles from './CampaignFilters.module.css'

export interface CampaignFilterValue {
  /** null = all time (no filter on the creation date). */
  date: DateRangeValue | null
  campaignIds: number[]
  statuses: CampaignStatus[]
}

export const EMPTY_FILTERS: CampaignFilterValue = { date: null, campaignIds: [], statuses: [] }

export const CAMPAIGN_STATUSES: CampaignStatus[] = ['ACTIVE', 'PAUSE', 'DISABLE']

/** `createdDate` is the local YYYY-MM-DD of `createdAt`. */
export function matchesFilters(c: Campaign, createdDate: string, f: CampaignFilterValue): boolean {
  if (f.statuses.length > 0 && !f.statuses.includes(c.status)) return false
  if (f.campaignIds.length > 0 && !f.campaignIds.includes(c.id)) return false
  if (f.date && (createdDate < f.date.from || createdDate > f.date.to)) return false
  return true
}

export interface CampaignFiltersProps {
  campaigns: Campaign[]
  today: Date
  onApply: (f: CampaignFilterValue) => void
  disabled?: boolean
}

/** One filter row; nothing is filtered until Apply is pressed. */
export function CampaignFilters({ campaigns, today, onApply, disabled }: CampaignFiltersProps) {
  const t = useTranslations('campaigns.filters')
  const ts = useTranslations('status')
  const tc = useTranslations('common')
  const [draft, setDraft] = useState<CampaignFilterValue>(EMPTY_FILTERS)

  return (
    <form
      className={styles.row}
      role="search"
      aria-label={t('label')}
      onSubmit={(e) => {
        e.preventDefault()
        onApply(draft)
      }}
    >
      <div className={styles.cell}>
        <span className={styles.label}>{t('created')}</span>
        <DateRangePicker
          value={draft.date}
          onChange={(date) => setDraft((d) => ({ ...d, date }))}
          clearLabel={t('allTime')}
          onClear={() => setDraft((d) => ({ ...d, date: null }))}
          today={today}
          disabled={disabled}
          aria-label={t('created')}
          className={styles.date}
        />
      </div>
      <div className={styles.cell}>
        <span className={styles.label}>
          {t('campaign')}
        </span>
        <MultiSelect
          options={campaigns.map((c) => ({ value: c.id, label: c.title, hint: `#${c.id}` }))}
          value={draft.campaignIds}
          onChange={(campaignIds) => setDraft((d) => ({ ...d, campaignIds }))}
          placeholder={t('campaignPlaceholder')}
          disabled={disabled}
          aria-label={t('campaign')}
        />
      </div>
      <div className={styles.cell}>
        <span className={styles.label}>{t('status')}</span>
        <MultiSelect
          options={CAMPAIGN_STATUSES.map((s) => ({ value: s, label: ts(s) }))}
          value={draft.statuses}
          onChange={(statuses) => setDraft((d) => ({ ...d, statuses }))}
          placeholder={t('statusPlaceholder')}
          searchable={false}
          disabled={disabled}
          aria-label={t('status')}
        />
      </div>
      <Button type="submit" variant="dark" disabled={disabled} className={styles.apply}>
        {tc('apply')}
      </Button>
    </form>
  )
}
