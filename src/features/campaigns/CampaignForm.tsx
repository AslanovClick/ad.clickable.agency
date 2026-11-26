'use client'

import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { SearchX } from 'lucide-react'
import { Link, useRouter } from '@/i18n/navigation'
import { PageHeader } from '@/components/shell/PageHeader'
import { Button, Card, EmptyState, Field, Skeleton, TextInput, buttonClassName, useToast } from '@/components/ui'
import { useDemo, useDemoHydrated } from '@/lib/data/store'
import type { Campaign, Limits } from '@/lib/data/types'
import { parseNumber, validateNonNegative, type FieldError } from '@/lib/validation'
import { LimitsTabs, limitsToStrings, type LimitsValue } from './LimitsTabs'
import styles from './CampaignForm.module.css'

const LIST_HREF = '/advertiser/campaign/list/'
const LIMIT_KEYS: (keyof Limits)[] = [
  'dailyClicks',
  'totalClicks',
  'dailyShows',
  'totalShows',
  'dailyMoney',
  'totalMoney',
]
const EMPTY_LIMITS: LimitsValue = limitsToStrings({
  dailyClicks: 0,
  totalClicks: 0,
  dailyShows: 0,
  totalShows: 0,
  dailyMoney: 0,
  totalMoney: 0,
})

/** Parses a valid id from `?id=`; anything else is null. */
export function parseId(raw: string | null): number | null {
  return raw !== null && /^\d{1,9}$/.test(raw) ? Number(raw) : null
}

export function CampaignNotFound({ title }: { title: string }) {
  const t = useTranslations('campaigns')
  const tc = useTranslations('common')
  const tn = useTranslations('nav')
  return (
    <>
      <PageHeader eyebrow={tn('campaigns')} title={title} />
      <Card padding="lg">
        <EmptyState
          icon={<SearchX />}
          title={t('notFound')}
          text={t('notFoundText')}
          action={
            <Link href={LIST_HREF} className={buttonClassName({ variant: 'dark' })}>
              {tc('backToList')}
            </Link>
          }
        />
      </Card>
    </>
  )
}

function FormSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true">
      <Skeleton height={36} width="40%" radius={10} />
      <Skeleton height={220} radius={24} />
      <Skeleton height={280} radius={24} />
    </div>
  )
}

function CampaignFormView({ campaign, hydrated }: { campaign?: Campaign; hydrated: boolean }) {
  const t = useTranslations('campaigns')
  const tf = useTranslations('form')
  const tn = useTranslations('nav')
  const tc = useTranslations('common')
  const tv = useTranslations('validation')
  const router = useRouter()
  const toast = useToast()
  const createCampaign = useDemo((s) => s.createCampaign)
  const updateCampaign = useDemo((s) => s.updateCampaign)

  const [title, setTitle] = useState(campaign?.title ?? '')
  const [limits, setLimits] = useState<LimitsValue>(campaign ? limitsToStrings(campaign.limits) : EMPTY_LIMITS)
  const [submitted, setSubmitted] = useState(false)

  const limitErrors: Partial<Record<keyof Limits, FieldError>> = {}
  for (const k of LIMIT_KEYS) {
    const e = validateNonNegative(limits[k])
    if (e) limitErrors[k] = e
  }
  const titleError: FieldError | null = title.trim() === '' ? 'required' : null
  const hasErrors = titleError !== null || Object.keys(limitErrors).length > 0

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(true)
    if (hasErrors) {
      if (titleError) document.getElementById('campaign-title')?.focus()
      return
    }
    const parsed = {} as Limits
    for (const k of LIMIT_KEYS) parsed[k] = parseNumber(limits[k]) ?? 0
    if (campaign) {
      updateCampaign(campaign.id, { title: title.trim(), limits: parsed })
      toast.show({ kind: 'success', text: t('toast.saved') })
    } else {
      createCampaign({ title: title.trim(), limits: parsed })
      toast.show({ kind: 'success', text: t('toast.created') })
    }
    router.push(LIST_HREF)
  }

  return (
    <>
      <PageHeader
        eyebrow={campaign ? tn('campaigns') : t('addEyebrow')}
        title={campaign ? t('editTitle') : t('addTitle')}
        description={campaign ? `#${campaign.id} · ${campaign.title}` : undefined}
      />
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <Card title={tf('basics')} padding="lg">
          <div className={styles.basics}>
            <Field
              label={tf('title')}
              id="campaign-title"
              required
              error={submitted && titleError ? tv(titleError) : undefined}
            >
              <TextInput
                name="title"
                value={title}
                maxLength={120}
                autoComplete="off"
                placeholder={tf('titlePlaceholder')}
                onChange={(e) => setTitle(e.target.value)}
              />
            </Field>
          </div>
        </Card>
        <Card title={tf('limits')} description={tf('limitsDescription')} padding="lg">
          <LimitsTabs
            tabs={['clicks', 'shows', 'budget']}
            value={limits}
            onChange={setLimits}
            errors={submitted ? limitErrors : undefined}
          />
        </Card>
        <div className={styles.actions}>
          <Button type="submit" variant="dark" disabled={!hydrated}>
            {campaign ? tf('saveCampaign') : tf('createCampaign')}
          </Button>
          <Link href={LIST_HREF} className={buttonClassName({ variant: 'secondary' })}>
            {tc('cancel')}
          </Link>
        </div>
      </form>
    </>
  )
}

export function CampaignAddPage() {
  const hydrated = useDemoHydrated()
  return <CampaignFormView hydrated={hydrated} />
}

function CampaignEditInner() {
  const t = useTranslations('campaigns')
  const hydrated = useDemoHydrated()
  const params = useSearchParams()
  const id = parseId(params.get('id'))
  const campaign = useDemo((s) => (id === null ? undefined : s.campaigns.find((c) => c.id === id)))
  if (!hydrated) return <FormSkeleton />
  if (!campaign) return <CampaignNotFound title={t('editTitle')} />
  return <CampaignFormView key={campaign.id} campaign={campaign} hydrated />
}

export { CampaignEditInner as CampaignEditPage, FormSkeleton as CampaignFormSkeleton }
