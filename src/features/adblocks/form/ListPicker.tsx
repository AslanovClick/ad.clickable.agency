'use client'

import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Field, MultiSelect } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import { useFormReadOnly } from './readOnly'
import styles from './ListPicker.module.css'

export interface ListPickerProps {
  label: string
  /** Control id (label target of the MultiSelect). */
  id: string
  options: string[]
  /** [] = All. */
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
}

type Mode = 'all' | 'selected'

/**
 * "All / Selected" switch for OS and Browser. Selected shows a searchable
 * MultiSelect; switching back to All clears the selection. An empty selection
 * still means All.
 */
export function ListPicker({ label, id, options, value, onChange, placeholder }: ListPickerProps) {
  const t = useTranslations('form')
  const readOnly = useFormReadOnly()
  const [mode, setMode] = useState<Mode>(value.length ? 'selected' : 'all')
  const wrapRef = useRef<HTMLDivElement>(null)

  const choose = (next: Mode) => {
    if (next === mode) return
    setMode(next)
    if (next === 'all') onChange([])
    else requestAnimationFrame(() => wrapRef.current?.querySelector<HTMLInputElement>('input[role="combobox"]')?.focus())
  }

  return (
    <Field
      label={label}
      id={id}
      hint={mode === 'selected' && value.length === 0 ? t('listEmptyHint') : undefined}
    >
      <div className={styles.root} ref={wrapRef}>
        <div className={styles.segmented} role="group" aria-label={label}>
          {(['all', 'selected'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={cx(styles.segment, mode === m && styles.on)}
              aria-pressed={mode === m}
              disabled={readOnly}
              onClick={() => choose(m)}
            >
              {t(`listMode.${m}`)}
            </button>
          ))}
        </div>
        {mode === 'selected' && (
          <MultiSelect
            options={options.map((o) => ({ value: o, label: o }))}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            maxChips={Infinity}
            disabled={readOnly}
          />
        )}
      </div>
    </Field>
  )
}
