'use client'

import type { CSSProperties, ReactNode } from 'react'
import { BatteryFull, Lock, Signal, Wifi } from 'lucide-react'
import { cx } from '@/components/ui/internal/cx'
import styles from './PhoneFrame.module.css'

/** Neutral publisher domain shown in the fake address bar. */
export const PUBLISHER_DOMAIN = 'daily-news.site'

export interface PhoneFrameProps {
  /** Overlay pinned to the top or the bottom of the viewport (the sticker). */
  children?: ReactNode
  position?: 'top' | 'bottom'
  /** Changing it replays the overlay's slide-in (e.g. on a position switch). */
  overlayKey?: string
  /** CSS width of the phone (default 240px). */
  width?: number | string
  domain?: string
  'aria-label'?: string
  className?: string
}

/** Simple publisher article: header, hero image, headline and text lines. */
function PageSkeleton() {
  return (
    <div className={styles.page} aria-hidden="true">
      <div className={styles.siteHeader}>
        <span className={styles.logo} />
        <span className={styles.bar} style={{ width: '26%' }} />
        <span className={styles.burger}>
          <i />
          <i />
          <i />
        </span>
      </div>
      <span className={styles.kicker} />
      <span className={styles.titleLine} style={{ width: '92%' }} />
      <span className={styles.titleLine} style={{ width: '70%' }} />
      <span className={styles.meta} />
      <div className={styles.hero}>
        <span className={styles.sun} />
        <span className={styles.hill} />
        <span className={styles.hill2} />
      </div>
      <span className={styles.line} style={{ width: '96%' }} />
      <span className={styles.line} style={{ width: '88%' }} />
      <span className={styles.line} style={{ width: '93%' }} />
      <span className={styles.line} style={{ width: '64%' }} />
      <div className={styles.cards}>
        <span className={styles.card} />
        <span className={styles.card} />
      </div>
      <span className={styles.line} style={{ width: '90%' }} />
      <span className={styles.line} style={{ width: '82%' }} />
      <span className={styles.line} style={{ width: '95%' }} />
      <span className={styles.line} style={{ width: '58%' }} />
    </div>
  )
}

/** A phone with a status bar, an address bar and a neutral publisher page; children float over it. */
export function PhoneFrame({
  children,
  position = 'bottom',
  overlayKey,
  width = 240,
  domain = PUBLISHER_DOMAIN,
  className,
  'aria-label': ariaLabel,
}: PhoneFrameProps) {
  const style = { '--phone-w': typeof width === 'number' ? `${width}px` : width } as CSSProperties
  return (
    <div className={cx(styles.phone, className)} style={style} role="group" aria-label={ariaLabel}>
      <div className={styles.body}>
        <div className={styles.screen}>
          <div className={styles.status} aria-hidden="true">
            <span className={styles.time}>9:41</span>
            <span className={styles.island} />
            <span className={styles.icons}>
              <Signal />
              <Wifi />
              <BatteryFull />
            </span>
          </div>
          <div className={styles.urlbar} aria-hidden="true">
            <Lock />
            <span>{domain}</span>
          </div>
          <PageSkeleton />
          {children != null && (
            <div key={`${overlayKey ?? ''}-${position}`} className={styles.slot} data-position={position}>
              {children}
            </div>
          )}
          <span className={styles.home} aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}
