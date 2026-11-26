'use client'

import { useRef } from 'react'
import { useTranslations } from 'next-intl'
import { Info } from 'lucide-react'
import { Field, TextInput, Tooltip } from '@/components/ui'
import css from './ClickUrlField.module.css'

export const CLICK_URL_MACROS = ['{click_id}', '{place_id}', '{geo}'] as const
const MACRO_KEYS = { '{click_id}': 'click_id', '{place_id}': 'place_id', '{geo}': 'geo' } as const

export interface ClickUrlFieldProps {
  value: string
  onChange: (value: string) => void
  /** Already translated error text. */
  error?: string
  disabled?: boolean
  required?: boolean
  id?: string
  name?: string
}

/** Click URL input with the macro help tooltip and "insert macro" chips. */
export function ClickUrlField({
  value,
  onChange,
  error,
  disabled = false,
  required = true,
  id = 'adblock-clickUrl',
  name = 'clickUrl',
}: ClickUrlFieldProps) {
  const t = useTranslations('form')
  const urlRef = useRef<HTMLInputElement>(null)

  const insertMacro = (macro: string) => {
    const el = urlRef.current
    const start = el?.selectionStart ?? value.length
    const end = el?.selectionEnd ?? value.length
    onChange(value.slice(0, start) + macro + value.slice(end))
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
    <div className={css.group}>
      <Field
        label={t('clickUrl')}
        id={id}
        required={required}
        error={error}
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
          name={name}
          type="url"
          inputMode="url"
          value={value}
          autoComplete="off"
          spellCheck={false}
          placeholder={t('clickUrlPlaceholder')}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      </Field>
      <div className={css.macros}>
        <span className={css.macrosLabel}>{t('insertMacro')}</span>
        {CLICK_URL_MACROS.map((m) => (
          <button
            key={m}
            type="button"
            className={css.macro}
            disabled={disabled}
            aria-label={t('insertMacroLabel', { macro: m })}
            onClick={() => insertMacro(m)}
          >
            {m}
          </button>
        ))}
      </div>
    </div>
  )
}
