'use client'

import type { ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Card } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { Locale } from '@/i18n/routing'
import { FORMATS } from '@/lib/data/formats'
import { useDemo } from '@/lib/data/store'
import type { FormatKey, Limits } from '@/lib/data/types'
import { fmtDate, fmtMoney, fmtNumber } from '@/lib/format'
import { parseNumber } from '@/lib/validation'
import { categoryLabel } from './CategoryPicker'
import { DEVICE_ICON } from './devices'
import type { AdBlockDraft } from './useAdBlockDraft'
import styles from './SummaryPanel.module.css'

const LIMIT_FIELDS = {
  clicks: { daily: 'dailyClicks', total: 'totalClicks', money: false },
  shows: { daily: 'dailyShows', total: 'totalShows', money: false },
  budget: { daily: 'dailyMoney', total: 'totalMoney', money: true },
} as const satisfies Record<string, { daily: keyof Limits; total: keyof Limits; money: boolean }>

/** Hours switched on in a 7 × 24 schedule grid. */
export function scheduleHours(grid: boolean[][]): number {
  return grid.reduce((sum, row) => sum + row.filter(Boolean).length, 0)
}

function Row({ label, children, muted }: { label: string; children: ReactNode; muted?: boolean }) {
  return (
    <div className={styles.row}>
      <dt className={styles.term}>{label}</dt>
      <dd className={cx(styles.value, muted && styles.muted)}>{children}</dd>
    </div>
  )
}

/** Right-column recap of the draft: format, campaign, pricing, targeting, limits, schedule. */
export function SummaryPanel({ format, draft }: { format: FormatKey; draft: AdBlockDraft }) {
  const t = useTranslations('form')
  const ts = useTranslations('form.summary')
  const tf = useTranslations('formats')
  const ttab = useTranslations('form.tabs')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const campaign = useDemo((s) => s.campaigns.find((c) => c.id === draft.campaignId))
  const meta = FORMATS[format]
  const { targeting } = draft

  const price = parseNumber(draft.priceRaw)
  const hasPrice = draft.priceRaw.trim() !== '' && price !== null && price > 0

  const list = (values: string[], all: string) =>
    values.length === 0
      ? all
      : values.length <= 3
        ? values.join(', ')
        : ts('selectedCount', { count: values.length })

  const devices = meta.devices.filter((d) => targeting.devices.includes(d))
  const allDevices = devices.length === meta.devices.length

  const limitLines: string[] = []
  for (const tab of meta.limitTabs) {
    const f = LIMIT_FIELDS[tab]
    const daily = parseNumber(draft.limitsRaw[f.daily]) ?? 0
    const total = parseNumber(draft.limitsRaw[f.total]) ?? 0
    const fmt = (v: number) => (f.money ? fmtMoney(v, locale) : fmtNumber(v, locale))
    const parts: string[] = []
    if (daily > 0) parts.push(ts('perDay', { value: fmt(daily) }))
    if (total > 0) parts.push(ts('inTotal', { value: fmt(total) }))
    if (parts.length) limitLines.push(`${ttab(tab)}: ${parts.join(' · ')}`)
  }

  const hours = scheduleHours(draft.schedule.grid)
  const scheduleText =
    hours === 168
      ? `${ts('aroundTheClock')} · ${ts('hoursPerWeek', { count: hours })}`
      : hours === 0
        ? ts('noHours')
        : ts('hoursPerWeek', { count: hours })
  const dates = [
    draft.schedule.startAt ? ts('from', { date: fmtDate(draft.schedule.startAt, locale) }) : null,
    draft.schedule.finishAt ? ts('until', { date: fmtDate(draft.schedule.finishAt, locale) }) : null,
  ].filter(Boolean)

  return (
    <Card as="section" padding="md" eyebrow={ts('title')} className={styles.card} aria-label={ts('title')}>
      <dl className={styles.list}>
        <Row label={ts('format')}>
          <span className={styles.format}>
            <span className={styles.dot} style={{ background: meta.color }} aria-hidden="true" />
            {tf(format)}
          </span>
        </Row>
        <Row label={ts('campaign')} muted={!campaign}>
          {campaign ? campaign.title : ts('notSet')}
        </Row>
        <Row label={ts('pricing')} muted={!hasPrice}>
          {t(`workTypes.${draft.workType}`)} · {hasPrice ? fmtMoney(price, locale) : ts('notSet')}
        </Row>
        <Row label={ts('geo')}>
          {targeting.geo.length ? t('countriesCount', { count: targeting.geo.length }) : t('allCountries')}
        </Row>
        <Row label={ts('devices')} muted={devices.length === 0}>
          {devices.length === 0 ? (
            ts('notSet')
          ) : (
            <span className={styles.devices}>
              <span className={styles.icons} aria-hidden="true">
                {devices.map((d) => {
                  const Icon = DEVICE_ICON[d]
                  return <Icon key={d} />
                })}
              </span>
              {allDevices ? ts('all') : devices.map((d) => t(`device.${d}`)).join(', ')}
            </span>
          )}
        </Row>
        <Row label={ts('os')}>{list(targeting.os, ts('all'))}</Row>
        <Row label={ts('browsers')}>{list(targeting.browsers, ts('all'))}</Row>
        <Row label={ts('category')}>{list(targeting.categories.map(categoryLabel), ts('allCategories'))}</Row>
        <Row label={ts('limits')} muted={limitLines.length === 0}>
          {limitLines.length === 0 ? (
            ts('noLimits')
          ) : (
            <span className={styles.lines}>
              {limitLines.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </span>
          )}
        </Row>
        <Row label={ts('schedule')} muted={hours === 0}>
          <span className={styles.lines}>
            <span>{scheduleText}</span>
            {dates.length > 0 && <span className={styles.sub}>{dates.join(' · ')}</span>}
          </span>
        </Row>
      </dl>
    </Card>
  )
}
