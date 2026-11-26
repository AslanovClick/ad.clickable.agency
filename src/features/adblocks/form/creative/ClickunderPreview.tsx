'use client'

import { useTranslations } from 'next-intl'
import { Lock, MousePointer2 } from 'lucide-react'
import { PUBLISHER_DOMAIN } from './PhoneFrame'
import styles from './ClickunderPreview.module.css'

export const FALLBACK_AD_DOMAIN = 'advertiser.com'

/** Host of the Click URL without "www." (macros allowed); "advertiser.com" when it cannot be read. */
export function clickUrlHost(clickUrl: string): string {
  const s = clickUrl.trim().replace(/\{\w+\}/g, 'x')
  if (!s) return FALLBACK_AD_DOMAIN
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`)
    const host = u.hostname.replace(/^www\./i, '')
    return host.includes('.') ? host : FALLBACK_AD_DOMAIN
  } catch {
    return FALLBACK_AD_DOMAIN
  }
}

/** Browser schematic: the publisher's tab in front, the advertiser's landing opening in a tab behind it. */
export function ClickunderPreview({ clickUrl }: { clickUrl: string }) {
  const t = useTranslations('promo.preview')
  const host = clickUrlHost(clickUrl)
  return (
    <figure className={styles.root}>
      <div className={styles.browser} role="img" aria-label={t('clickunderLabel', { host })}>
        <div className={styles.tabs} aria-hidden="true">
          <span className={styles.lights}>
            <i />
            <i />
            <i />
          </span>
          <span className={styles.tab} data-active="">
            <span className={styles.fav} />
            <span className={styles.tabText}>{PUBLISHER_DOMAIN}</span>
          </span>
          <span className={styles.tab} data-ad="">
            <span className={styles.fav} data-ad="" />
            <span className={styles.tabText}>{host}</span>
          </span>
        </div>
        <div className={styles.address} aria-hidden="true">
          <Lock />
          <span>{PUBLISHER_DOMAIN}</span>
        </div>
        <div className={styles.page} aria-hidden="true">
          <span className={styles.title} />
          <span className={styles.line} style={{ width: '92%' }} />
          <span className={styles.line} style={{ width: '80%' }} />
          <div className={styles.row}>
            <span className={styles.image} />
            <span className={styles.col}>
              <span className={styles.line} />
              <span className={styles.line} style={{ width: '86%' }} />
              <span className={styles.line} style={{ width: '64%' }} />
            </span>
          </div>
          <span className={styles.line} style={{ width: '88%' }} />
          <span className={styles.cursor}>
            <span className={styles.ripple} />
            <MousePointer2 />
          </span>
        </div>
      </div>
      <figcaption className={styles.legend}>
        <span className={styles.step}>
          <span className={styles.num}>1</span>
          {t('clickunderStep1')}
        </span>
        <span className={styles.step}>
          <span className={styles.num} data-ad="">
            2
          </span>
          <span>
            {t('clickunderStep2')} <strong className={styles.host}>{host}</strong>
          </span>
        </span>
      </figcaption>
    </figure>
  )
}
