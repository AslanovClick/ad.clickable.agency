'use client'

import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { Field, Select, TextInput } from '@/components/ui'
import { useDemo } from '@/lib/data/store'
import { ClickUrlField } from '@/features/shared/ClickUrlField'
import { useFormReadOnly } from './readOnly'
import type { AdBlockSectionProps } from './useAdBlockDraft'
import css from './sections.module.css'

/** Title, Campaign, Click URL (with macro help and insert chips). */
export function BasicsSection({ draft, set, errors }: AdBlockSectionProps) {
  const t = useTranslations('form')
  const tv = useTranslations('validation')
  const readOnly = useFormReadOnly()
  const campaigns = useDemo((s) => s.campaigns)

  const campaignOptions = useMemo(
    () =>
      [...campaigns]
        .sort((a, b) => b.id - a.id)
        .map((c) => ({
          value: c.id,
          label: c.status === 'DISABLE' ? t('campaignDisabled', { title: c.title }) : c.title,
        })),
    [campaigns, t],
  )

  return (
    <div className={css.stack}>
      <Field label={t('title')} id="adblock-title" required error={errors.title ? tv(errors.title) : undefined}>
        <TextInput
          name="title"
          value={draft.title}
          maxLength={120}
          autoComplete="off"
          placeholder={t('adBlockTitlePlaceholder')}
          disabled={readOnly}
          onChange={(e) => set('title', e.target.value)}
        />
      </Field>
      <Field
        label={t('campaign')}
        id="adblock-campaign"
        required
        error={errors.campaignId ? tv(errors.campaignId) : undefined}
      >
        <Select
          name="campaign"
          options={campaignOptions}
          value={draft.campaignId}
          placeholder={t('campaignPlaceholder')}
          disabled={readOnly}
          onChange={(v) => set('campaignId', v)}
        />
      </Field>
      <ClickUrlField
        value={draft.clickUrl}
        onChange={(v) => set('clickUrl', v)}
        error={errors.clickUrl ? tv(errors.clickUrl) : undefined}
        disabled={readOnly}
      />
    </div>
  )
}
