import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Eyebrow } from '@/components/ui'
import { LocaleSwitch } from '@/components/shell/LocaleSwitch'
import { Logo } from '@/components/shell/Logo'
import styles from './AuthLayout.module.css'

const FACTS = ['formats', 'geos', 'stats'] as const

/**
 * Frame of the auth screens (outside the AppShell): logo + EN | UK on top, the form card,
 * and a dark brand panel on the right (>= 1024px) that collapses to a header strip below that.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('auth')
  const ts = useTranslations('shell')

  return (
    <div className={styles.root}>
      <header className={styles.top}>
        <Link href="/site/login/" className={styles.logoLink} aria-label={t('homeLink')}>
          <Logo className={styles.logo} />
        </Link>
        <LocaleSwitch />
      </header>

      <aside className={styles.panel}>
        <Eyebrow className={styles.eyebrow}>{t('eyebrow')}</Eyebrow>
        <p className={styles.headline}>
          {t('heroTitle')}
          <span className={styles.dot} aria-hidden="true" />
        </p>
        <ul className={styles.facts} aria-label={t('factsLabel')}>
          {FACTS.map((k) => (
            <li key={k} className={styles.fact}>
              <span className={styles.factValue}>{t(`facts.${k}.value`)}</span>
              <span className={styles.factText}>{t(`facts.${k}.text`)}</span>
            </li>
          ))}
        </ul>
      </aside>

      <main className={styles.main} id="content">
        <div className={styles.card}>{children}</div>
      </main>

      <footer className={styles.foot}>
        <span className={styles.footDot} aria-hidden="true" />
        {ts('demoBanner')}
      </footer>
    </div>
  )
}
