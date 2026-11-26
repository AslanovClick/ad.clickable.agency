'use client'

import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { Gift, Smartphone, Trophy, X } from 'lucide-react'
import { cx } from '@/components/ui/internal/cx'
import { stickerBackground, type StickerLook } from './stickerTemplates'
import styles from './StickerPreview.module.css'

const PLACEHOLDER_ICON = { bonus: Gift, clean: Smartphone, gradient: Trophy } as const

export interface StickerPreviewProps {
  look: StickerLook
  /** Makes the ✕ a real button (live preview); otherwise it is decoration. */
  onClose?: () => void
  className?: string
}

/**
 * The sticker banner itself. Sizes are in container units, so the same markup
 * works as a 180px template thumbnail and as a full phone-width banner.
 * Unknown template ids (older seed promos) use the Bonus layout.
 */
export function StickerPreview({ look, onClose, className }: StickerPreviewProps) {
  const t = useTranslations('promo')
  const template = ['bonus', 'clean', 'gradient', 'minimal'].includes(look.templateId) ? look.templateId : 'bonus'
  const minimal = template === 'minimal'
  const Icon = PLACEHOLDER_ICON[template as keyof typeof PLACEHOLDER_ICON]
  const style = {
    '--st-bg': look.bg,
    '--st-fg': look.fg,
    '--st-cta-bg': look.ctaBg,
    '--st-cta-fg': look.ctaFg,
    background: stickerBackground({ templateId: template, bg: look.bg }),
  } as CSSProperties

  return (
    <div className={cx(styles.frame, className)}>
      <div className={styles.sticker} data-template={template} style={style}>
        {look.imageDataUrl ? (
          // Data URL from the constructor (next/image adds nothing for it).
          <img className={styles.media} src={look.imageDataUrl} alt="" />
        ) : (
          !minimal &&
          Icon && (
            <span className={styles.badge} aria-hidden="true">
              <Icon />
            </span>
          )
        )}
        <span className={styles.copy}>
          <span className={styles.headline}>{look.headline || ' '}</span>
          {!minimal && look.text.trim() !== '' && <span className={styles.text}>{look.text}</span>}
        </span>
        {look.cta.trim() !== '' && <span className={styles.cta}>{look.cta}</span>}
        {onClose ? (
          <button type="button" className={styles.close} aria-label={t('closeAd')} onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        ) : (
          <span className={styles.close} aria-hidden="true">
            <X />
          </span>
        )}
      </div>
    </div>
  )
}
