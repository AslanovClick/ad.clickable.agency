'use client'

import { useMemo, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { Info } from 'lucide-react'
import { Field, Select, TextInput, Tooltip } from '@/components/ui'
import { useDemo } from '@/lib/data/store'
import { useFormReadOnly } from './readOnly'
import type { AdBlockSectionProps } from './useAdBlockDraft'
import css from './sections.module.css'

export const CLICK_URL_MACROS = ['{click_id}', '{place_id}', '{geo}'] as const
const MACRO_KEYS = { '{click_id}': 'click_id', '{place_id}': 'place_id', '{geo}': 'geo' } as const

/** Title, Campaign, Click URL (with macro help and insert chips). */
export function BasicsSection({ draft, set, errors }: AdBlockSectionProps) {
  const t = useTranslations('form')
  const tv = useTranslations('validation')
  const readOnly = useFormReadOnly()
  const campaigns = useDemo((s) => s.campaigns)
  const urlRef = useRef<HTMLInputElement>(null)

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

  const insertMacro = (macro: string) => {
    const el = urlRef.current
    const value = draft.clickUrl
    const start = el?.selectionStart ?? value.length
    const end = el?.selectionEnd ?? value.length
    set('clickUrl', value.slice(0, start) + macro + value.slice(end))
    requestAnimationFrame(() => {
      if (!el) return
      el.focus()
      const caret = start + macro.length
      el.setSelectionRange(caret, caret)
    })
  }

  const macroHelp = (
    <span>
      <span className={css.tipTitle}>{t('clickUrlHelp')}</span>
      <ul className={css.tipList}>
        {CLICK_URL_MACROS.map((m) => (
          <li key={m}>
            <code>{m}</code> — {t(`macros.${MACRO_KEYS[m]}`)}
          </li>
        ))}
      </ul>
    </span>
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
      <div className={css.group}>
        <Field
          label={t('clickUrl')}
          id="adblock-clickUrl"
          required
          error={errors.clickUrl ? tv(errors.clickUrl) : undefined}
          labelAside={
            <Tooltip content={macroHelp} side="top">
              <button type="button" className={css.info} aria-label={t('clickUrlHelpLabel')}>
                <Info aria-hidden="true" />
              </button>
            </Tooltip>
          }
        >
          <TextInput
            ref={urlRef}
            name="clickUrl"
            type="url"
            inputMode="url"
            value={draft.clickUrl}
            autoComplete="off"
            spellCheck={false}
            placeholder={t('clickUrlPlaceholder')}
            disabled={readOnly}
            onChange={(e) => set('clickUrl', e.target.value)}
          />
        </Field>
        <div className={css.macros}>
          <span className={css.macrosLabel}>{t('insertMacro')}</span>
          {CLICK_URL_MACROS.map((m) => (
            <button
              key={m}
              type="button"
              className={css.macro}
              disabled={readOnly}
              aria-label={t('insertMacroLabel', { macro: m })}
              onClick={() => insertMacro(m)}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
