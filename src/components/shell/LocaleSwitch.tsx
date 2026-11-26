'use client'

import { useLocale, useTranslations } from 'next-intl'
import { routing, type Locale } from '@/i18n/routing'
import { switchLocalePath } from '@/i18n/switchLocale'
import { cx } from '@/components/ui/internal/cx'
import styles from './LocaleSwitch.module.css'

/** EN | UK segmented switch. Full reload to the same path and query in the other locale. */
export function LocaleSwitch({ className }: { className?: string }) {
  const locale = useLocale() as Locale
  const t = useTranslations('shell.locales')
  const tc = useTranslations('common')

  const go = (to: Locale) => {
    if (to === locale) return
    window.location.assign(switchLocalePath(window.location.pathname, window.location.search, to))
  }

  return (
    <div role="group" aria-label={tc('language')} className={cx(styles.switch, className)}>
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === locale}
          title={t(`${l}.name`)}
          className={cx(styles.option, l === locale && styles.current)}
          onClick={() => go(l)}
        >
          {t(`${l}.short`)}
        </button>
      ))}
    </div>
  )
}
