'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown, LogOut, RotateCcw, UserRound } from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { useDemo } from '@/lib/data/store'
import { ConfirmDialog, Menu, useToast } from '@/components/ui'
import styles from './ProfileMenu.module.css'

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

/** Avatar menu: account name and e-mail, Profile, Reset demo data (confirm), Log out. */
export function ProfileMenu() {
  const t = useTranslations('shell')
  const tn = useTranslations('nav')
  const tc = useTranslations('common')
  const router = useRouter()
  const toast = useToast()
  const email = useDemo((s) => s.profile.email)
  const [confirmReset, setConfirmReset] = useState(false)
  const name = tc('demoAccount')

  return (
    <>
      <Menu
        align="end"
        minWidth={240}
        aria-label={t('accountMenu')}
        header={
          <div className={styles.header}>
            <span className={styles.headerName}>{name}</span>
            <span className={styles.headerEmail}>{email}</span>
          </div>
        }
        items={[
          {
            key: 'profile',
            label: tn('profile'),
            icon: <UserRound />,
            onSelect: () => router.push('/advertiser/profile/index/'),
          },
          {
            key: 'reset',
            label: t('resetDemo'),
            icon: <RotateCcw />,
            onSelect: () => setConfirmReset(true),
          },
          { type: 'separator', key: 'sep' },
          {
            key: 'logout',
            label: tn('logout'),
            icon: <LogOut />,
            onSelect: () => router.push('/site/login/'),
          },
        ]}
        trigger={(p) => (
          <button {...p} type="button" className={styles.trigger} aria-label={t('accountMenu')}>
            <span className={styles.avatar} aria-hidden="true">
              {initials(name)}
            </span>
            <span className={styles.name}>{name}</span>
            <ChevronDown className={styles.chevron} aria-hidden="true" />
          </button>
        )}
      />
      <ConfirmDialog
        open={confirmReset}
        danger
        title={t('resetTitle')}
        text={t('resetText')}
        confirmLabel={t('resetConfirm')}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          useDemo.getState().resetDemo()
          setConfirmReset(false)
          toast.show({ kind: 'success', text: t('resetDone') })
        }}
      />
    </>
  )
}
