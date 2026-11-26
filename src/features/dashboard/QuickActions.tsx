'use client'

import { useTranslations } from 'next-intl'
import { ChevronDown, LayoutGrid, Plus, Wallet } from 'lucide-react'
import { Link, useRouter } from '@/i18n/navigation'
import { useRecharge } from '@/components/shell/RechargeProvider'
import { Button, Menu, buttonClassName } from '@/components/ui'
import { FORMAT_KEYS, FORMATS } from '@/lib/data/formats'
import styles from './Dashboard.module.css'

/** New campaign (dark), New ad block (menu of the 4 formats), Recharge (primary). */
export function QuickActions() {
  const t = useTranslations('dashboard.actions')
  const tc = useTranslations('common')
  const tf = useTranslations('formats')
  const router = useRouter()
  const recharge = useRecharge()

  return (
    <div className={styles.actions} role="group" aria-label={t('label')}>
      <Link href="/advertiser/campaign/add/" className={buttonClassName({ variant: 'dark' })}>
        <Plus aria-hidden="true" className={styles.linkIcon} />
        {t('newCampaign')}
      </Link>
      <Menu
        align="end"
        minWidth={220}
        aria-label={t('chooseFormat')}
        trigger={(p) => (
          <Button {...p} variant="secondary" icon={<LayoutGrid aria-hidden="true" />} iconRight={<ChevronDown aria-hidden="true" />}>
            {t('newAdBlock')}
          </Button>
        )}
        items={[
          { type: 'label', key: 'label', label: t('chooseFormat') },
          ...FORMAT_KEYS.map((f) => ({
            key: f,
            label: tf(f),
            icon: <span className={styles.formatDot} style={{ background: FORMATS[f].color }} aria-hidden="true" />,
            onSelect: () => router.push(`/advertiser/${f}/add/`),
          })),
        ]}
      />
      <Button variant="primary" icon={<Wallet aria-hidden="true" />} onClick={recharge.open}>
        {tc('recharge')}
      </Button>
    </div>
  )
}
