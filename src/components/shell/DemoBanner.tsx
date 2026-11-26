import { useTranslations } from 'next-intl'
import styles from './DemoBanner.module.css'

/** Thin persistent strip above the top bar: this is a demo with test data. */
export function DemoBanner() {
  const t = useTranslations('shell')
  return (
    <div className={styles.banner} role="note">
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.text}>{t('demoBanner')}</span>
      <span className={styles.hint}>{t('demoBannerHint')}</span>
    </div>
  )
}
