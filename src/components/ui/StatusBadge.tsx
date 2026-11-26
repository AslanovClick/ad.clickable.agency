'use client'

import { useTranslations } from 'next-intl'
import type { AdBlockStatus, CampaignStatus } from '@/lib/data/types'
import { Badge } from './Badge'
import { cx } from './internal/cx'
import styles from './StatusBadge.module.css'

export type AnyStatus = CampaignStatus | AdBlockStatus

const STATUS_COLOR: Record<AnyStatus, string> = {
  ACTIVE: 'var(--status-active)',
  PAUSE: 'var(--status-pause)',
  DISABLE: 'var(--status-disable)',
  ARCHIVE: 'var(--status-archive)',
  REJECT: 'var(--status-reject)',
  REVIEW: 'var(--status-review)',
}

export interface StatusBadgeProps {
  status: AnyStatus
  size?: 'sm' | 'md'
  className?: string
}

/** Tinted pill with a status-coloured dot; text from `status.*`. REVIEW pulses. */
export function StatusBadge({ status, size = 'md', className }: StatusBadgeProps) {
  const t = useTranslations('status')
  const muted = status === 'DISABLE' || status === 'ARCHIVE'
  return (
    <Badge
      color={STATUS_COLOR[status]}
      dot
      pulse={status === 'REVIEW'}
      size={size}
      data-status={status}
      className={cx(muted && styles.muted, className)}
    >
      {t(status)}
    </Badge>
  )
}
