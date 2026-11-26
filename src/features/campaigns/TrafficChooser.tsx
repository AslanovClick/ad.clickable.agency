'use client'

import type { CSSProperties } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { ArrowLeft, ArrowRight, MousePointerClick, Smartphone } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { PageHeader } from '@/components/shell/PageHeader'
import { buttonClassName } from '@/components/ui'
import { FORMATS, FORMAT_KEYS } from '@/lib/data/formats'
import { useDemo, useDemoHydrated } from '@/lib/data/store'
import type { FormatKey } from '@/lib/data/types'
import { FormSkeleton } from '../shared/FormSkeleton'
import { parseId } from '../shared/parseId'
import { CampaignNotFound } from './CampaignForm'
import styles from './TrafficChooser.module.css'

const ICONS: Partial<Record<FormatKey, typeof Smartphone>> = {
  'mobile-banner': Smartphone,
  clickunder: MousePointerClick,
}

/** "Choose advertise place type": one big card per format that can be added from a campaign. */
export function TrafficChooser() {
  const t = useTranslations('campaigns')
  const tn = useTranslations('nav')
  const tf = useTranslations('formats')
  const tc = useTranslations('common')
  const hydrated = useDemoHydrated()
  const params = useSearchParams()
  const id = parseId(params.get('id'))
  const campaign = useDemo((s) => (id === null ? undefined : s.campaigns.find((c) => c.id === id)))

  if (!hydrated) return <FormSkeleton />
  if (!campaign) return <CampaignNotFound title={t('traffic.title')} />

  return (
    <>
      <PageHeader
        eyebrow={tn('campaigns')}
        title={t('traffic.title')}
        description={t('traffic.lead', { campaign: campaign.title })}
        actions={
          <Link href="/advertiser/campaign/list/" className={buttonClassName({ variant: 'secondary' })}>
            <ArrowLeft className={styles.btnIcon} aria-hidden="true" />
            {tc('backToList')}
          </Link>
        }
      />
      <ul className={styles.grid}>
        {FORMAT_KEYS.filter((f) => FORMATS[f].canAddFromCampaign).map((f) => {
          const Icon = ICONS[f] ?? Smartphone
          return (
            <li key={f} className={styles.item}>
              <Link
                href={`/advertiser/${f}/add/?campaign=${campaign.id}`}
                className={styles.card}
                style={{ '--accent': FORMATS[f].color } as CSSProperties}
              >
                <span className={styles.top}>
                  <span className={styles.icon} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className={styles.dot} aria-hidden="true" />
                </span>
                <span className={styles.name}>{tf(f)}</span>
                <span className={styles.desc}>{t(`traffic.formats.${f}`)}</span>
                <span className={styles.cta}>
                  {t('traffic.choose')}
                  <ArrowRight aria-hidden="true" />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
