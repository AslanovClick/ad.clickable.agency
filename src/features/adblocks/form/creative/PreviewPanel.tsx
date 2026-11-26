'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Lock, Maximize, Play, RotateCcw, Volume2 } from 'lucide-react'
import { Button, Card } from '@/components/ui'
import type { MobilePromo } from '@/lib/data/types'
import type { AdBlockSectionProps } from '../useAdBlockDraft'
import { ClickunderPreview } from './ClickunderPreview'
import { useMediaScope, useMediaUrl } from './media'
import { PUBLISHER_DOMAIN, PhoneFrame } from './PhoneFrame'
import { StickerPreview } from './StickerPreview'
import { fmtDuration } from './VideoCreative'
import styles from './PreviewPanel.module.css'

function MobilePreview({ promo }: { promo: MobilePromo | null }) {
  const t = useTranslations('promo.preview')
  // ✕ hides the sticker until "Show again" or until the promo changes.
  const [dismissedFor, setDismissedFor] = useState<MobilePromo | null>(null)
  const dismissed = promo != null && dismissedFor === promo
  return (
    <div className={styles.stage}>
      <PhoneFrame
        width={204}
        position={promo?.position ?? 'bottom'}
        overlayKey={promo?.templateId}
        aria-label={t('mobileLabel')}
      >
        {promo ? (
          dismissed ? null : <StickerPreview look={promo} onClose={() => setDismissedFor(promo)} />
        ) : (
          <div className={styles.emptySticker}>{t('emptySticker')}</div>
        )}
      </PhoneFrame>
      {dismissed && (
        <Button type="button" size="sm" variant="secondary" icon={<RotateCcw />} onClick={() => setDismissedFor(null)}>
          {t('showAgain')}
        </Button>
      )}
    </div>
  )
}

function BrandLogoPreview({ props, scope }: { props: AdBlockSectionProps; scope: string }) {
  const t = useTranslations('promo.preview')
  const promo = props.draft.promo?.kind === 'brand-logo' ? props.draft.promo : null
  const url = useMediaUrl(scope, 'logo', promo?.logoVideoName)
  const label = promo?.logoVideoName ?? promo?.title ?? null
  return (
    <figure className={styles.figure}>
      <div className={styles.window} role="img" aria-label={t('brandLabel')}>
        <div className={styles.address} aria-hidden="true">
          <Lock />
          <span>{PUBLISHER_DOMAIN}</span>
        </div>
        <div className={styles.windowBody} aria-hidden="true">
          <span className={styles.skTitle} />
          <div className={styles.player}>
            <span className={styles.playerPlay}>
              <Play />
            </span>
            <span className={styles.controls}>
              <Play />
              <span className={styles.track}>
                <span style={{ width: '38%' }} />
              </span>
              <Volume2 />
              <Maximize />
            </span>
            <span className={styles.logo} data-empty={!promo || undefined}>
              {url ? (
                <video src={url} autoPlay muted loop playsInline />
              ) : (
                <span className={styles.logoPoster}>
                  <Play />
                  {label && <span className={styles.logoName}>{label}</span>}
                </span>
              )}
            </span>
          </div>
          <span className={styles.skLine} style={{ width: '94%' }} />
          <span className={styles.skLine} style={{ width: '78%' }} />
        </div>
      </div>
      <figcaption className={styles.caption}>
        {promo ? (
          <>
            <strong>{promo.title}</strong>
            <span>{url ? t('playingFile') : promo.logoVideoName ? t('posterOnly') : t('noFile')}</span>
          </>
        ) : (
          <span>{t('brandEmpty')}</span>
        )}
      </figcaption>
    </figure>
  )
}

function VideoPreview({ props, scope }: { props: AdBlockSectionProps; scope: string }) {
  const t = useTranslations('promo.preview')
  const promo = props.draft.promo?.kind === 'video' ? props.draft.promo : null
  const url = useMediaUrl(scope, 'video', promo?.fileName)
  const skip = promo?.skipAfterSec ?? 5
  return (
    <figure className={styles.figure}>
      <div className={styles.videoPlayer} role="img" aria-label={t('videoLabel')}>
        {url ? (
          <video className={styles.videoEl} src={url} autoPlay muted loop playsInline aria-hidden="true" />
        ) : (
          <span className={styles.videoPoster} aria-hidden="true">
            <span className={styles.playerPlay}>
              <Play />
            </span>
            <span className={styles.posterName}>{promo?.fileName ?? t('noVideo')}</span>
          </span>
        )}
        <span className={styles.adBadge}>{skip > 0 ? t('skipIn', { n: skip }) : t('adOnly')}</span>
        <span className={styles.progress} aria-hidden="true">
          <span />
        </span>
      </div>
      <figcaption className={styles.caption}>
        {promo?.fileName ? (
          <>
            <strong>{promo.fileName}</strong>
            <span>
              {[
                promo.durationSec != null ? fmtDuration(promo.durationSec) : null,
                skip > 0 ? t('skipAfter', { n: skip }) : t('noSkip'),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </>
        ) : (
          <span>{t('videoEmpty')}</span>
        )}
      </figcaption>
    </figure>
  )
}

/** Live creative preview at the top of the right column, above the Summary. */
export function PreviewPanel(props: AdBlockSectionProps) {
  const t = useTranslations('promo.preview')
  const scope = useMediaScope(props.format)
  const { format, draft } = props
  return (
    <Card as="section" padding="md" eyebrow={t('title')} aria-label={t('title')} className={styles.card}>
      {format === 'mobile-banner' && <MobilePreview promo={draft.promo?.kind === 'mobile' ? draft.promo : null} />}
      {format === 'brand-logo' && <BrandLogoPreview props={props} scope={scope} />}
      {format === 'video' && <VideoPreview props={props} scope={scope} />}
      {format === 'clickunder' && <ClickunderPreview clickUrl={draft.clickUrl} />}
    </Card>
  )
}
