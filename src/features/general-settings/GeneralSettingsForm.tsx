'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { PageHeader } from '@/components/shell/PageHeader'
import { Button, Card, Field, MultiSelect, useToast } from '@/components/ui'
import { FORMATS } from '@/lib/data/formats'
import { useDemo, useDemoHydrated } from '@/lib/data/store'
import { validateUrl } from '@/lib/validation'
import { ClickUrlField } from '../shared/ClickUrlField'
import { FormSkeleton } from '../shared/FormSkeleton'
import styles from './GeneralSettingsForm.module.css'

function GeneralSettingsView() {
  const t = useTranslations('generalSettings')
  const tn = useTranslations('nav')
  const tf = useTranslations('form')
  const tfm = useTranslations('formats')
  const tv = useTranslations('validation')
  const toast = useToast()
  const campaigns = useDemo((s) => s.campaigns)
  const adBlocks = useDemo((s) => s.adBlocks)
  const bulkUpdateClickUrl = useDemo((s) => s.bulkUpdateClickUrl)

  const [campaignIds, setCampaignIds] = useState<number[]>([])
  const [blockIds, setBlockIds] = useState<number[]>([])
  const [clickUrl, setClickUrl] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const campaignOptions = useMemo(
    () =>
      [...campaigns]
        .sort((a, b) => b.id - a.id)
        .map((c) => ({
          value: c.id,
          label: c.status === 'DISABLE' ? tf('campaignDisabled', { title: c.title }) : c.title,
        })),
    [campaigns, tf],
  )

  const campaignTitles = useMemo(() => new Map(campaigns.map((c) => [c.id, c.title])), [campaigns])

  // Blocks of the selected campaigns (or all blocks), archived ones excluded.
  const blockOptions = useMemo(() => {
    const scope = campaignIds.length ? new Set(campaignIds) : null
    return adBlocks
      .filter((b) => b.status !== 'ARCHIVE' && (!scope || scope.has(b.campaignId)))
      .sort((a, b) => b.id - a.id)
      .map((b) => ({
        value: b.id,
        label: `#${b.id} ${b.title} · ${tfm(b.format)}`,
        hint: campaignIds.length === 1 ? undefined : campaignTitles.get(b.campaignId),
        dot: FORMATS[b.format].color,
      }))
  }, [adBlocks, campaignIds, campaignTitles, tfm])

  // Never act on a block that is not offered in the list (e.g. it was archived meanwhile).
  const effectiveBlockIds = useMemo(() => {
    const available = new Set(blockOptions.map((o) => o.value))
    return blockIds.filter((id) => available.has(id))
  }, [blockIds, blockOptions])

  const onCampaignsChange = (next: number[]) => {
    setCampaignIds(next)
    if (next.length === 0) return
    const scope = new Set(next)
    const belongs = new Set(adBlocks.filter((b) => scope.has(b.campaignId)).map((b) => b.id))
    setBlockIds((prev) => prev.filter((id) => belongs.has(id)))
  }

  const urlError = validateUrl(clickUrl)
  const count = effectiveBlockIds.length

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (count === 0) return
    setSubmitted(true)
    if (urlError) {
      document.getElementById('general-clickUrl')?.focus()
      return
    }
    const updated = bulkUpdateClickUrl(effectiveBlockIds, clickUrl.trim())
    toast.show({ kind: 'success', text: t('toast.urlUpdated', { count: updated }) })
    setBlockIds([])
    setSubmitted(false)
  }

  return (
    <>
      <PageHeader eyebrow={tn('generalSettings')} title={t('title')} description={t('lead')} />
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <Card title={t('cardTitle')} description={t('cardDescription')} padding="lg">
          <div className={styles.fields}>
            <Field label={t('campaigns')} id="general-campaigns" hint={t('campaignsHint')}>
              <MultiSelect
                options={campaignOptions}
                value={campaignIds}
                onChange={onCampaignsChange}
                placeholder={t('campaignsPlaceholder')}
              />
            </Field>
            <Field label={t('adBlocks')} id="general-adBlocks" hint={t('adBlocksHint')}>
              <MultiSelect
                options={blockOptions}
                value={effectiveBlockIds}
                onChange={setBlockIds}
                placeholder={t('adBlocksPlaceholder')}
                maxChips={2}
              />
            </Field>
            <ClickUrlField
              id="general-clickUrl"
              value={clickUrl}
              onChange={setClickUrl}
              error={submitted && urlError ? tv(urlError) : undefined}
            />
          </div>
          <div className={styles.footer}>
            <p
              className={count === 0 ? `${styles.summary} ${styles.summaryNone}` : styles.summary}
              role="status"
              aria-live="polite"
            >
              {count === 0 ? t('summaryNone') : t('summary', { count })}
            </p>
            <Button type="submit" variant="dark" disabled={count === 0}>
              {t('save')}
            </Button>
          </div>
        </Card>
      </form>
    </>
  )
}

export function GeneralSettingsForm() {
  const hydrated = useDemoHydrated()
  if (!hydrated) return <FormSkeleton />
  return <GeneralSettingsView />
}
