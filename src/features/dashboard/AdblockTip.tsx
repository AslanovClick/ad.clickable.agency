'use client'

import { useSyncExternalStore } from 'react'
import { useTranslations } from 'next-intl'
import { ShieldOff, X } from 'lucide-react'
import { Button, Card, Eyebrow, IconButton } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import styles from './AdblockTip.module.css'

export const ADBLOCK_TIP_KEY = 'clickable-demo:tip-adblock'

const listeners = new Set<() => void>()
// Remembers the dismissal when localStorage is unavailable (private mode, blocked storage).
let dismissedInMemory = false

function isDismissed(): boolean {
  if (dismissedInMemory) return true
  try {
    return window.localStorage.getItem(ADBLOCK_TIP_KEY) === '1'
  } catch {
    return false
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Hides the tip for good (this browser). */
export function dismissAdblockTip(): void {
  dismissedInMemory = true
  try {
    window.localStorage.setItem(ADBLOCK_TIP_KEY, '1')
  } catch {
    /* kept in memory for this page load */
  }
  listeners.forEach((l) => l())
}

/** `false` on the server and until the client knows the tip was not dismissed. */
export function useAdblockTipVisible(): boolean {
  return useSyncExternalStore(subscribe, () => !isDismissed(), () => false)
}

/** One-time tip: turn off ad blockers for the cabinet. Dismissal is remembered in localStorage. */
export function AdblockTip({ className }: { className?: string }) {
  const t = useTranslations('dashboard.tip')
  return (
    <Card as="aside" className={cx(styles.card, className)} aria-labelledby="adblock-tip-title">
      <IconButton
        className={styles.close}
        icon={<X />}
        label={t('close')}
        size="sm"
        variant="ghost"
        onClick={dismissAdblockTip}
      />
      <span className={styles.icon} aria-hidden="true">
        <ShieldOff />
      </span>
      <Eyebrow as="p">{t('eyebrow')}</Eyebrow>
      <h2 id="adblock-tip-title" className={styles.title}>
        {t('title')}
      </h2>
      <p className={styles.text}>{t('text')}</p>
      <div className={styles.footer}>
        <Button size="sm" variant="secondary" onClick={dismissAdblockTip}>
          {t('dismiss')}
        </Button>
      </div>
    </Card>
  )
}
