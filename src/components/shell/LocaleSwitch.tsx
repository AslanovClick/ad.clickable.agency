'use client'

import { useLocale, useTranslations } from 'next-intl'
import { routing, type Locale } from '@/i18n/routing'
import { switchLocalePath } from '@/i18n/switchLocale'
import { rehydrateDemo, useDemo } from '@/lib/data/store'
import { cx } from '@/components/ui/internal/cx'
import styles from './LocaleSwitch.module.css'

/**
 * EN | UK segmented switch. Saves the choice as the profile's default language, then
 * reloads the same path and query in the other locale.
 */
export function LocaleSwitch({ className }: { className?: string }) {
  const locale = useLocale() as Locale
  const t = useTranslations('shell.locales')
  const tc = useTranslations('common')

  const go = (to: Locale) => {
    if (to === locale) return
    // Stored data is read first (auth pages do not hydrate the store), so saving never overwrites it with the seed.
    void rehydrateDemo().then(() => {
      useDemo.getState().updateProfile({ language: to })
      window.location.assign(switchLocalePath(window.location.pathname, window.location.search, to))
    })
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
