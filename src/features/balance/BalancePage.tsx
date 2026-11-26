'use client'

import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Inbox, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/shell/PageHeader'
import { useRecharge } from '@/components/shell/RechargeProvider'
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Tooltip,
  useToast,
  type DataTableColumn,
} from '@/components/ui'
import type { Locale } from '@/i18n/routing'
import { aggregate } from '@/lib/data/stats'
import { getToday, useAccount, useDemo, useDemoHydrated, useFacts } from '@/lib/data/store'
import type { Payment } from '@/lib/data/types'
import { fmtDateTime, fmtMoney } from '@/lib/format'
import { toIsoDate } from '@/lib/period'
import { KpiTile } from '../shared/KpiTile'
import { useRowFlash } from '../shared/useRowFlash'
import { BalanceChart } from './BalanceChart'
import { BALANCE_DAYS, buildBalanceSeries } from './balanceSeries'
import { addDays } from 'date-fns'
import styles from './BalancePage.module.css'

/** Newest first; ties by higher id. */
function byNewest(a: Payment, b: Payment): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1
  return b.id - a.id
}

export function BalancePage() {
  const t = useTranslations('balance')
  const tn = useTranslations('nav')
  const tc = useTranslations('common')
  const ts = useTranslations('shell')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const hydrated = useDemoHydrated()
  const recharge = useRecharge()
  const toast = useToast()
  const { balance, paid, spent } = useAccount()
  const payments = useDemo((s) => s.payments)
  const simulatePayment = useDemo((s) => s.simulatePayment)
  const facts = useFacts()
  const today = useMemo(() => getToday(), [])
  const { flash, rowClassName } = useRowFlash()

  const spendByDate = useMemo(() => {
    const from = toIsoDate(addDays(today, -(BALANCE_DAYS - 1)))
    const map = new Map<string, number>()
    for (const r of aggregate(facts, { from, to: toIsoDate(today), groupBy: ['date'] })) {
      map.set(String(r.key.date), r.costs)
    }
    return map
  }, [facts, today])

  const series = useMemo(
    () => buildBalanceSeries(payments, spendByDate, balance, today),
    [payments, spendByDate, balance, today],
  )
  const rows = useMemo(() => [...payments].sort(byNewest), [payments])

  const simulate = (p: Payment) => {
    simulatePayment(p.id)
    flash(p.id)
    toast.show({ kind: 'success', text: t('history.simulated', { amount: fmtMoney(p.amount, locale) }) })
  }

  const columns: DataTableColumn<Payment>[] = [
    {
      key: 'createdAt',
      header: t('history.columns.createdAt'),
      render: (p) => <span className={styles.date}>{fmtDateTime(p.createdAt, locale)}</span>,
    },
    {
      key: 'type',
      header: t('history.columns.type'),
      render: () => <span className={styles.money}>{ts('recharge.wire')}</span>,
    },
    {
      key: 'amount',
      header: t('history.columns.amount'),
      align: 'right',
      render: (p) => <span className={styles.money}>{fmtMoney(p.amount, locale)}</span>,
    },
    {
      key: 'balance',
      header: t('history.columns.balance'),
      align: 'right',
      render: (p) =>
        p.balanceAfter === null ? (
          <span className={styles.muted}>—</span>
        ) : (
          <span className={styles.money}>{fmtMoney(p.balanceAfter, locale)}</span>
        ),
    },
    {
      key: 'status',
      header: t('history.columns.status'),
      render: (p) => (
        <Badge tone={p.status === 'PAID' ? 'success' : 'warning'} dot>
          {t(`history.status.${p.status}`)}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: t('history.columns.action'),
      align: 'right',
      width: 240,
      render: (p) =>
        p.status === 'PENDING' ? (
          <span className={styles.action}>
            <Tooltip content={t('history.simulateHint')}>
              <Button size="sm" variant="secondary" onClick={() => simulate(p)}>
                {t('history.simulate')}
              </Button>
            </Tooltip>
            <Badge tone="outline" size="sm">
              {t('history.demoBadge')}
            </Badge>
          </span>
        ) : null,
    },
  ]

  return (
    <>
      <PageHeader
        eyebrow={tn('balance')}
        title={t('title')}
        actions={
          <Button variant="primary" icon={<Wallet aria-hidden="true" />} onClick={recharge.open}>
            {tc('recharge')}
          </Button>
        }
      />

      <div className={styles.stack}>
        <ul className={styles.cards} aria-label={t('title')}>
          <KpiTile
            primary
            label={tc('balance')}
            value={fmtMoney(balance, locale)}
            footnote={t('cards.balanceNote')}
            loading={!hydrated}
          />
          <KpiTile label={tc('paid')} value={fmtMoney(paid, locale)} footnote={t('cards.paidNote')} loading={!hydrated} />
          <KpiTile
            label={tc('spent')}
            value={fmtMoney(spent, locale)}
            footnote={t('cards.spentNote')}
            loading={!hydrated}
          />
        </ul>

        <BalanceChart series={series} loading={!hydrated} />

        <Card padding="none" title={t('history.title')}>
          <DataTable
            framed={false}
            aria-label={t('history.title')}
            columns={columns}
            rows={hydrated ? rows : []}
            loading={!hydrated}
            rowKey={(p) => p.id}
            rowClassName={(p) => rowClassName(p.id)}
            empty={<EmptyState size="sm" icon={<Inbox />} title={t('history.empty.title')} text={t('history.empty.text')} />}
          />
        </Card>
      </div>
    </>
  )
}
