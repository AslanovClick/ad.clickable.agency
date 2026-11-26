'use client'

import { useTranslations } from 'next-intl'
import { Download, FileSpreadsheet, FileText, FileType, Lock } from 'lucide-react'
import { Button, Menu, useToast, type MenuItem } from '@/components/ui'
import { downloadCsv, toCsv } from '@/lib/csv'
import type { StatRow } from '@/lib/data/stats'
import type { StatColumn } from '@/lib/data/types'
import { isDimension } from './columns'
import type { StatsType } from './columns'
import type { StatsLabels } from './useStatsLabels'
import styles from './StatisticsPage.module.css'

/** CSV body: header = visible column labels, one line per row, then a totals line (when grouped). */
export function buildStatsCsv(
  columns: StatColumn[],
  rows: StatRow[],
  total: StatRow,
  labels: StatsLabels,
  totalLabel: string,
): string {
  const headers = columns.map((c) => labels.column(c))
  const line = (r: StatRow) =>
    columns.map((c) => {
      if (isDimension(c)) return labels.dimensionText(c, r.key[c])
      if (labels.notApplicable(c, r)) return ''
      return labels.metricRaw(c, r[c])
    })
  const body = rows.map(line)
  const firstDim = columns.findIndex(isDimension)
  if (firstDim >= 0 && rows.length > 0) {
    body.push(
      columns.map((c, i) => {
        if (isDimension(c)) return i === firstDim ? totalLabel : ''
        return labels.metricRaw(c, total[c])
      }),
    )
  }
  return toCsv(headers, body)
}

export interface ExportMenuProps {
  type: StatsType
  period: { from: string; to: string }
  columns: StatColumn[]
  rows: StatRow[]
  total: StatRow
  labels: StatsLabels
  disabled?: boolean
}

/** CSV downloads for real; the other formats are part of the full version (toast). */
export function ExportMenu({ type, period, columns, rows, total, labels, disabled }: ExportMenuProps) {
  const t = useTranslations('statistics')
  const tt = useTranslations('toast')
  const toast = useToast()

  const fullVersionOnly = () => toast.show({ kind: 'info', text: tt('fullVersionOnly') })
  const lockHint = <Lock className={styles.menuLock} aria-hidden="true" />

  const items: MenuItem[] = [
    {
      key: 'csv',
      label: t('export.csv'),
      icon: <FileSpreadsheet aria-hidden="true" />,
      onSelect: () =>
        downloadCsv(
          `statistics-${type}-${period.from}-${period.to}.csv`,
          buildStatsCsv(columns, rows, total, labels, t('total')),
        ),
    },
    { type: 'separator', key: 'sep' },
    { key: 'html', label: t('export.html'), icon: <FileType aria-hidden="true" />, hint: lockHint, onSelect: fullVersionOnly },
    { key: 'text', label: t('export.text'), icon: <FileText aria-hidden="true" />, hint: lockHint, onSelect: fullVersionOnly },
    { key: 'pdf', label: t('export.pdf'), icon: <FileText aria-hidden="true" />, hint: lockHint, onSelect: fullVersionOnly },
    { key: 'xls', label: t('export.xls'), icon: <FileSpreadsheet aria-hidden="true" />, hint: lockHint, onSelect: fullVersionOnly },
    { key: 'xlsx', label: t('export.xlsx'), icon: <FileSpreadsheet aria-hidden="true" />, hint: lockHint, onSelect: fullVersionOnly },
  ]

  return (
    <Menu
      align="end"
      minWidth={220}
      aria-label={t('export.button')}
      items={items}
      trigger={(p) => (
        <Button {...p} variant="secondary" icon={<Download aria-hidden="true" />} disabled={disabled}>
          {t('export.button')}
        </Button>
      )}
    />
  )
}
