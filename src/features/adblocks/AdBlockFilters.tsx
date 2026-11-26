'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { DateRangePicker, FilterBar, FilterCell, MultiSelect, type DateRangeValue } from '@/components/ui'
import type { AdBlock, AdBlockStatus } from '@/lib/data/types'
import styles from './AdBlockFilters.module.css'

export interface AdBlockFilterValue {
  /** null = all time (no filter on the creation date). */
  date: DateRangeValue | null
  adBlockIds: number[]
  statuses: AdBlockStatus[]
}

export const EMPTY_FILTERS: AdBlockFilterValue = { date: null, adBlockIds: [], statuses: [] }

export const AD_BLOCK_STATUSES: AdBlockStatus[] = ['ACTIVE', 'REVIEW', 'REJECT', 'PAUSE', 'DISABLE', 'ARCHIVE']

/** `createdDate` is the local YYYY-MM-DD of `createdAt`. */
export function matchesFilters(b: AdBlock, createdDate: string, f: AdBlockFilterValue): boolean {
  if (f.statuses.length > 0 && !f.statuses.includes(b.status)) return false
  if (f.adBlockIds.length > 0 && !f.adBlockIds.includes(b.id)) return false
  if (f.date && (createdDate < f.date.from || createdDate > f.date.to)) return false
  return true
}

export interface AdBlockFiltersProps {
  /** Ad blocks of the current format (the options of the block picker). */
  adBlocks: AdBlock[]
  today: Date
  onApply: (f: AdBlockFilterValue) => void
  disabled?: boolean
}

export function AdBlockFilters({ adBlocks, today, onApply, disabled }: AdBlockFiltersProps) {
  const t = useTranslations('adblocks.filters')
  const ts = useTranslations('status')
  const tc = useTranslations('common')
  const [draft, setDraft] = useState<AdBlockFilterValue>(EMPTY_FILTERS)

  return (
    <FilterBar label={t('label')} applyLabel={tc('apply')} onSubmit={() => onApply(draft)} disabled={disabled}>
      <FilterCell label={t('created')}>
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
      </FilterCell>
      <FilterCell label={t('adBlock')}>
        <MultiSelect
          options={adBlocks.map((b) => ({ value: b.id, label: b.title, hint: `#${b.id}` }))}
          value={draft.adBlockIds}
          onChange={(adBlockIds) => setDraft((d) => ({ ...d, adBlockIds }))}
          placeholder={t('adBlockPlaceholder')}
          disabled={disabled}
          aria-label={t('adBlock')}
        />
      </FilterCell>
      <FilterCell label={t('status')}>
        <MultiSelect
          options={AD_BLOCK_STATUSES.map((s) => ({ value: s, label: ts(s) }))}
          value={draft.statuses}
          onChange={(statuses) => setDraft((d) => ({ ...d, statuses }))}
          placeholder={t('statusPlaceholder')}
          searchable={false}
          disabled={disabled}
          aria-label={t('status')}
        />
      </FilterCell>
    </FilterBar>
  )
}
