'use client'

import { useTranslations } from 'next-intl'
import { Menu as MenuIcon, Plus } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { Button, IconButton } from '@/components/ui'
import { FinanceStrip } from './FinanceStrip'
import { LocaleSwitch } from './LocaleSwitch'
import { Logo } from './Logo'
import { ProfileMenu } from './ProfileMenu'
import { useRecharge } from './RechargeProvider'
import styles from './Topbar.module.css'

export interface TopbarProps {
  /** Opens the navigation drawer (phones). */
  onOpenMenu: () => void
  menuOpen: boolean
}

/** Sticky bar: burger + logo on phones; finance strip, Recharge, language and profile on the right. */
export function Topbar({ onOpenMenu, menuOpen }: TopbarProps) {
  const ts = useTranslations('shell')
  const tc = useTranslations('common')
  const recharge = useRecharge()

  return (
    <header className={styles.topbar}>
      <div className={styles.start}>
        <IconButton
          className={styles.burger}
          icon={<MenuIcon />}
          label={ts('openMenu')}
          aria-expanded={menuOpen}
          onClick={onOpenMenu}
        />
        <Link href="/advertiser/home/" className={styles.logo} aria-label={tc('appName')}>
          <Logo icon />
        </Link>
      </div>
      <div className={styles.end}>
        <FinanceStrip />
        <Button variant="primary" icon={<Plus />} className={styles.recharge} onClick={recharge.open}>
          {tc('recharge')}
        </Button>
        <LocaleSwitch className={styles.locale} />
        <ProfileMenu />
      </div>
    </header>
  )
}
