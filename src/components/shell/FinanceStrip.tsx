'use client'

import { useLocale, useTranslations } from 'next-intl'
import { TriangleAlert } from 'lucide-react'
import type { Locale } from '@/i18n/routing'
import { fmtMoney } from '@/lib/format'
import { useAccount, useDemo, useDemoHydrated } from '@/lib/data/store'
import { Skeleton, Tooltip } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import styles from './FinanceStrip.module.css'

/** Balance / Paid / Spent in the top bar. Only Balance is shown on phones. */
export function FinanceStrip({ className }: { className?: string }) {
  const tc = useTranslations('common')
  const ts = useTranslations('shell')
  const locale = useLocale() as Locale
  const hydrated = useDemoHydrated()
  const { balance, paid, spent } = useAccount()
  const alertEnabled = useDemo((s) => s.profile.balanceAlertEnabled)
  const alertAt = useDemo((s) => s.profile.balanceAlert)
  const low = hydrated && alertEnabled && balance < alertAt

  const value = (v: number) => (hydrated ? fmtMoney(v, locale) : <Skeleton width={84} height={16} />)

  return (
    <dl className={cx(styles.strip, className)} aria-label={ts('finance')}>
      <div className={cx(styles.cell, styles.balance)} data-low={low || undefined}>
        <dt className={styles.label}>{tc('balance')}</dt>
        <dd className={styles.value}>
          {value(balance)}
          {low && (
            <Tooltip content={ts('balanceLow', { amount: fmtMoney(alertAt, locale) })} side="bottom">
              <span className={styles.alert} tabIndex={0} aria-label={ts('balanceLow', { amount: fmtMoney(alertAt, locale) })}>
                <TriangleAlert aria-hidden="true" />
              </span>
            </Tooltip>
          )}
        </dd>
      </div>
      <div className={cx(styles.cell, styles.secondary)}>
        <dt className={styles.label}>{tc('paid')}</dt>
        <dd className={styles.value}>{value(paid)}</dd>
      </div>
      <div className={cx(styles.cell, styles.secondary)}>
        <dt className={styles.label}>{tc('spent')}</dt>
        <dd className={styles.value}>{value(spent)}</dd>
      </div>
    </dl>
  )
}
