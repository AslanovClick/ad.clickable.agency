import { Play } from 'lucide-react'
import { Tooltip } from '@/components/ui'
import type { AdBlock } from '@/lib/data/types'
import styles from './AdBlockThumb.module.css'

export interface AdBlockThumbProps {
  adBlock: AdBlock
  /** Tooltip texts (already translated). */
  labels: { logo: string; video: string; none: string }
}

/**
 * Tiny preview for the Title cell: sticker pill (mobile), 16:9 play tile (video),
 * rounded play square with the file name tooltip (brand logo). Clickunder has none.
 */
export function AdBlockThumb({ adBlock, labels }: AdBlockThumbProps) {
  const { promo } = adBlock

  if (adBlock.format === 'mobile-banner') {
    if (promo?.kind !== 'mobile') return null
    return (
      <span className={styles.sticker} style={{ background: promo.bg, color: promo.fg }} aria-hidden="true">
        <span className={styles.stickerText}>{promo.headline}</span>
        <span className={styles.stickerCta} style={{ background: promo.ctaBg }} />
      </span>
    )
  }

  if (adBlock.format === 'video') {
    const name = promo?.kind === 'video' ? promo.fileName : null
    return (
      <Tooltip content={name ? `${labels.video}: ${name}` : labels.none}>
        <span className={styles.video} tabIndex={0} role="img" aria-label={name ?? labels.none}>
          <Play className={styles.play} aria-hidden="true" fill="currentColor" />
        </span>
      </Tooltip>
    )
  }

  if (adBlock.format === 'brand-logo') {
    const name = promo?.kind === 'brand-logo' ? promo.logoVideoName : null
    return (
      <Tooltip content={name ? `${labels.logo}: ${name}` : labels.none}>
        <span className={styles.logo} tabIndex={0} role="img" aria-label={name ?? labels.none}>
          <Play className={styles.play} aria-hidden="true" fill="currentColor" />
        </span>
      </Tooltip>
    )
  }

  return null
}
