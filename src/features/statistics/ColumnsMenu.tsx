'use client'

import { useTranslations } from 'next-intl'
import { Columns3 } from 'lucide-react'
import { Button, Menu, type MenuItem } from '@/components/ui'
import type { StatColumn } from '@/lib/data/types'
import { isDimension, isMetric } from './columns'

export interface ColumnsMenuProps {
  /** Columns the type allows (FORMATS[type].statColumns or SUMMARY_COLUMNS). */
  allowed: StatColumn[]
  value: StatColumn[]
  onChange: (cols: StatColumn[]) => void
  /** Header text of a column. */
  label: (c: StatColumn) => string
  disabled?: boolean
}

/**
 * Checkbox menu: dimensions ("Group by") on top, metrics below. Checked
 * dimensions are the grouping of the table; the last checked metric cannot be
 * unchecked.
 */
export function ColumnsMenu({ allowed, value, onChange, label, disabled }: ColumnsMenuProps) {
  const t = useTranslations('statistics.columnsMenu')
  const checked = new Set(value)
  const metricCount = value.filter(isMetric).length

  const toItem = (c: StatColumn): MenuItem => ({
    type: 'checkbox',
    key: c,
    label: label(c),
    checked: checked.has(c),
    disabled: isMetric(c) && checked.has(c) && metricCount <= 1,
    onChange: (on) => onChange(on ? [...value, c] : value.filter((x) => x !== c)),
  })

  const items: MenuItem[] = [
    { type: 'label', key: 'dims', label: t('groupBy') },
    ...allowed.filter(isDimension).map(toItem),
    { type: 'separator', key: 'sep' },
    { type: 'label', key: 'metrics', label: t('metrics') },
    ...allowed.filter(isMetric).map(toItem),
  ]

  return (
    <Menu
      align="end"
      minWidth={240}
      aria-label={t('button')}
      items={items}
      trigger={(p) => (
        <Button {...p} variant="secondary" icon={<Columns3 aria-hidden="true" />} disabled={disabled}>
          {t('button')}
        </Button>
      )}
    />
  )
}
