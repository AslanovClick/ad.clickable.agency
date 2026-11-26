'use client'

import type { CSSProperties } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowRight, TriangleAlert, Wallet } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { useRecharge } from '@/components/shell/RechargeProvider'
import { Button, Card, Skeleton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import { useAccount, useDemo } from '@/lib/data/store'
import { fmtMoney } from '@/lib/format'
import { runwayDays } from './runway'
import links from './links.module.css'
import styles from './BalanceRunway.module.css'

/** The meter is full at this many days of runway. */
const METER_DAYS = 30
/** Below this many days the runway is flagged as short. */
const SHORT_DAYS = 7

export interface BalanceRunwayProps {
  /** Average daily spend of the last 7 days. */
  avgSpend: number
  hydrated: boolean
  className?: string
}

/** Balance, how long it lasts at the current spend, low-balance warning and Recharge. */
export function BalanceRunway({ avgSpend, hydrated, className }: BalanceRunwayProps) {
  const t = useTranslations('dashboard.runway')
  const tc = useTranslations('common')
  const ts = useTranslations('shell')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const recharge = useRecharge()
  const { balance } = useAccount()
  const alertEnabled = useDemo((s) => s.profile.balanceAlertEnabled)
  const alertAt = useDemo((s) => s.profile.balanceAlert)

  const days = runwayDays(balance, avgSpend)
  const low = hydrated && alertEnabled && balance < alertAt
  const short = days !== null && days < SHORT_DAYS
  const fill = days === null ? 0 : Math.min(Math.max(days, 0), METER_DAYS) / METER_DAYS

  return (
    <Card className={cx(styles.card, className)} eyebrow={t('title')} aria-label={t('title')}>
      <p className={cx(styles.balance, low && styles.balanceLow)}>
        {hydrated ? fmtMoney(balance, locale) : <Skeleton width={180} height={36} radius={10} />}
      </p>

      <div className={styles.runway}>
        <p className={styles.runwayText}>
          {!hydrated ? (
            <Skeleton width="80%" height={16} />
          ) : days === null ? (
            t('noSpend')
          ) : days < 1 ? (
            t('lessThanDay')
          ) : (
            t('enough', { count: days })
          )}
        </p>
        <div
          className={cx(styles.meter, short && styles.meterShort)}
          style={{ '--fill': hydrated ? fill : 0 } as CSSProperties}
          aria-hidden="true"
        >
          <span className={styles.meterFill} />
        </div>
        {hydrated && days !== null && (
          <p className={styles.avg}>{t('avg', { amount: fmtMoney(avgSpend, locale) })}</p>
        )}
      </div>

      {low ? (
        <p className={styles.alert} role="status">
          <TriangleAlert aria-hidden="true" />
          {ts('balanceLow', { amount: fmtMoney(alertAt, locale) })}
        </p>
      ) : (
        hydrated && short && <p className={styles.hint}>{t('soon')}</p>
      )}

      <div className={styles.footer}>
        <Button
          // Red only when the balance is below the alert threshold (QuickActions already has the red Recharge).
          variant={low ? 'primary' : 'dark'}
          fullWidth
          icon={<Wallet aria-hidden="true" />}
          onClick={recharge.open}
        >
          {tc('recharge')}
        </Button>
        <Link href="/advertiser/profile/balance/" className={links.more}>
          {t('history')}
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </Card>
  )
}
