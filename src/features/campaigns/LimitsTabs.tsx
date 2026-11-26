'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Field, NumberInput, Tabs } from '@/components/ui'
import type { Limits } from '@/lib/data/types'
import {
  parseNumber,
  validateNonNegative,
  validateNonNegativeInteger,
  type FieldError,
} from '@/lib/validation'
import styles from './LimitsTabs.module.css'

export type LimitTab = 'clicks' | 'shows' | 'budget'
/** Raw input strings (so "1,5" and "-5" reach validation); empty = 0 on save. */
export type LimitsValue = Record<keyof Limits, string>

const FIELDS: Record<LimitTab, { daily: keyof Limits; total: keyof Limits }> = {
  clicks: { daily: 'dailyClicks', total: 'totalClicks' },
  shows: { daily: 'dailyShows', total: 'totalShows' },
  budget: { daily: 'dailyMoney', total: 'totalMoney' },
}

export interface LimitsTabsProps {
  tabs: LimitTab[]
  value: LimitsValue
  onChange: (next: LimitsValue) => void
  errors?: Partial<Record<keyof Limits, FieldError>>
  /** Read-only view: inputs disabled, tabs still switch. */
  disabled?: boolean
}

export function limitsToStrings(l: Limits): LimitsValue {
  return {
    dailyClicks: String(l.dailyClicks),
    totalClicks: String(l.totalClicks),
    dailyShows: String(l.dailyShows),
    totalShows: String(l.totalShows),
    dailyMoney: String(l.dailyMoney),
    totalMoney: String(l.totalMoney),
  }
}

/** Every limit key, in display order. */
export const LIMIT_KEYS: (keyof Limits)[] = [
  'dailyClicks',
  'totalClicks',
  'dailyShows',
  'totalShows',
  'dailyMoney',
  'totalMoney',
]

/**
 * Validates the fields of the given tabs: clicks and shows must be whole,
 * non-negative numbers ('integer' for 1.5); the budget may have cents.
 * Empty means 0 (no limit).
 */
export function validateLimits(
  value: LimitsValue,
  tabs: LimitTab[] = ['clicks', 'shows', 'budget'],
): Partial<Record<keyof Limits, FieldError>> {
  const out: Partial<Record<keyof Limits, FieldError>> = {}
  for (const tab of tabs) {
    const check = tab === 'budget' ? validateNonNegative : validateNonNegativeInteger
    for (const key of [FIELDS[tab].daily, FIELDS[tab].total]) {
      const e = check(value[key])
      if (e) out[key] = e
    }
  }
  return out
}

/** Raw strings to numbers (empty or malformed = 0); budget rounded to cents. */
export function parseLimits(value: LimitsValue): Limits {
  const out = {} as Limits
  for (const key of LIMIT_KEYS) {
    const n = parseNumber(value[key]) ?? 0
    out[key] = key === 'dailyMoney' || key === 'totalMoney' ? Math.round(n * 100) / 100 : n
  }
  return out
}

function tabHasError(tab: LimitTab, errors: LimitsTabsProps['errors']): boolean {
  return !!errors && (!!errors[FIELDS[tab].daily] || !!errors[FIELDS[tab].total])
}

/**
 * Limits editor: one tab per limit kind, each with a Daily and a Total field.
 * 0 (or empty) means "no limit". Budget fields are in USD.
 */
export function LimitsTabs({ tabs, value, onChange, errors, disabled = false }: LimitsTabsProps) {
  const t = useTranslations('form')
  const tv = useTranslations('validation')
  const base = useId()
  const [active, setActive] = useState<LimitTab>(tabs[0])
  const current = tabs.includes(active) ? active : tabs[0]

  // When errors appear, jump to the first tab that has one (unless the open tab already shows one).
  const hadErrors = useRef(false)
  useEffect(() => {
    const failing = tabs.find((x) => tabHasError(x, errors))
    if (failing && !hadErrors.current && !tabHasError(current, errors)) setActive(failing)
    hadErrors.current = !!failing
  }, [errors, tabs, current])

  const fields = FIELDS[current]
  const isMoney = current === 'budget'
  const errorText = (key: keyof Limits) => {
    const e = errors?.[key]
    return e ? tv(e, { min: '0' }) : undefined
  }
  const set = (key: keyof Limits) => (raw: string) => onChange({ ...value, [key]: raw })

  return (
    <div className={styles.root}>
      <Tabs
        items={tabs.map((x) => ({
          value: x,
          label: t(`tabs.${x}`),
          count: tabHasError(x, errors) ? <span className={styles.errDot} aria-hidden="true" /> : undefined,
        }))}
        value={current}
        onChange={setActive}
        idBase={base}
        aria-label={t('limitType')}
      />
      <div
        role="tabpanel"
        id={`${base}-panel-${current}`}
        aria-labelledby={`${base}-tab-${current}`}
        className={styles.panel}
      >
        <Field label={t('daily')} error={errorText(fields.daily)}>
          <NumberInput
            name={fields.daily}
            value={value[fields.daily]}
            onChange={(e) => set(fields.daily)(e.target.value)}
            prefix={isMoney ? '$' : undefined}
            suffix={isMoney ? t('currency') : undefined}
            placeholder="0"
            disabled={disabled}
          />
        </Field>
        <Field label={t('total')} error={errorText(fields.total)}>
          <NumberInput
            name={fields.total}
            value={value[fields.total]}
            onChange={(e) => set(fields.total)(e.target.value)}
            prefix={isMoney ? '$' : undefined}
            suffix={isMoney ? t('currency') : undefined}
            placeholder="0"
            disabled={disabled}
          />
        </Field>
      </div>
      <p className={styles.hint}>{t('zeroUnlimited')}</p>
    </div>
  )
}
