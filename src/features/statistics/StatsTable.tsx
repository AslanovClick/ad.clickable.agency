'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { DataTable, type DataTableColumn } from '@/components/ui'
import { FORMATS } from '@/lib/data/formats'
import type { StatRow } from '@/lib/data/stats'
import type { Dimension, FormatKey, StatColumn } from '@/lib/data/types'
import { fmtDate } from '@/lib/format'
import { flagEmoji } from '../shared/geo'
import { isDimension } from './columns'
import type { StatsLabels } from './useStatsLabels'
import styles from './StatsTable.module.css'

export interface StatsTableProps {
  columns: StatColumn[]
  rows: StatRow[]
  total: StatRow
  labels: StatsLabels
  loading: boolean
  empty: ReactNode
}

function rowId(r: StatRow): string {
  return Object.values(r.key).join('\u0001') || 'total'
}

/** Sortable report table; one column per visible column, totals in the sticky footer. */
export function StatsTable({ columns, rows, total, labels, loading, empty }: StatsTableProps) {
  const t = useTranslations('statistics')
  const hasDims = columns.some(isDimension)

  const dimCell = (d: Dimension, r: StatRow): ReactNode => {
    const v = r.key[d]
    if (v === undefined || v === '') return <span className={styles.muted}>—</span>
    switch (d) {
      case 'date':
        return <span className={styles.date}>{fmtDate(String(v), labels.locale)}</span>
      case 'type':
        return (
          <span className={styles.type}>
            <span className={styles.dot} style={{ background: FORMATS[v as FormatKey]?.color }} aria-hidden="true" />
            {labels.formatName(v as FormatKey)}
          </span>
        )
      case 'geo':
        return (
          <span className={styles.geo}>
            <span className={styles.flag} aria-hidden="true">
              {flagEmoji(String(v))}
            </span>
            {labels.countryName(String(v))}
          </span>
        )
      case 'campaign':
      case 'adBlock':
        return (
          <span className={styles.entity}>
            <span className={styles.name}>{labels.dimensionText(d, v)}</span>
            <span className={styles.id}>#{v}</span>
          </span>
        )
      case 'place':
        return <span className={styles.place}>{v}</span>
      default:
        return labels.dimensionText(d, v)
    }
  }

  const tableColumns: DataTableColumn<StatRow>[] = columns.map((c) =>
    isDimension(c)
      ? {
          key: c,
          header: labels.column(c),
          sortable: true,
          sortValue: (r) => (c === 'place' ? Number(r.key[c] ?? 0) : labels.dimensionText(c, r.key[c])),
          render: (r) => dimCell(c, r),
        }
      : {
          key: c,
          header: labels.column(c),
          align: 'right',
          sortable: true,
          sortValue: (r) => r[c],
          className: c === 'costs' ? styles.costs : undefined,
          render: (r) =>
            labels.notApplicable(c, r) ? (
              <span className={styles.muted} title={t('notApplicable')}>
                —
              </span>
            ) : (
              labels.metricText(c, r[c])
            ),
        },
  )

  if (!hasDims) {
    tableColumns.unshift({
      key: '__total',
      header: '',
      render: () => <span className={styles.totalLabel}>{t('total')}</span>,
    })
  }

  // With dimensions: "Total" in the first cell, metric totals under their columns.
  const footer = hasDims
    ? tableColumns.map((col, i) =>
        isDimension(col.key as StatColumn) ? (
          <td key={col.key}>{i === 0 ? <span className={styles.totalLabel}>{t('total')}</span> : null}</td>
        ) : (
          <td key={col.key} data-align="right" className={col.key === 'costs' ? styles.costs : undefined}>
            {labels.metricText(col.key as Exclude<StatColumn, Dimension>, total[col.key as Exclude<StatColumn, Dimension>])}
          </td>
        ),
      )
    : undefined

  return (
    <DataTable
      aria-label={t('table.label')}
      columns={tableColumns}
      rows={rows}
      footer={footer}
      loading={loading}
      rowKey={rowId}
      defaultSort={{ key: 'date', dir: 'desc' }}
      empty={empty}
      className={styles.table}
    />
  )
}
