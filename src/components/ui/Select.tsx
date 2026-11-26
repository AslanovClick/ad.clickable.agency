'use client'

import type { Ref, SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { useFieldControl } from './Field'
import { cx } from './internal/cx'
import control from './internal/control.module.css'
import styles from './Select.module.css'

export interface SelectOption<T extends string | number> {
  value: T
  label: string
  disabled?: boolean
}

export interface SelectProps<T extends string | number>
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange' | 'size' | 'defaultValue'> {
  options: SelectOption<T>[]
  /** '' or null shows the placeholder. */
  value: T | '' | null
  onChange: (value: T) => void
  /** Shown as a disabled first option while nothing is chosen. */
  placeholder?: string
  invalid?: boolean
  size?: 'sm' | 'md'
  ref?: Ref<HTMLSelectElement>
}

/** Native <select> in the 44px field look (best keyboard + mobile behaviour). */
export function Select<T extends string | number>({
  options,
  value,
  onChange,
  placeholder,
  invalid: invalidProp,
  size = 'md',
  className,
  disabled,
  id: idProp,
  'aria-describedby': describedByProp,
  ref,
  ...rest
}: SelectProps<T>) {
  const { invalid, ...wiring } = useFieldControl({
    id: idProp,
    invalid: invalidProp,
    'aria-describedby': describedByProp,
  })
  const empty = value === '' || value === null
  return (
    <div
      className={cx(
        control.control,
        styles.wrap,
        size === 'sm' && control.sm,
        invalid && control.invalid,
        disabled && control.disabled,
        className,
      )}
    >
      <select
        ref={ref}
        disabled={disabled}
        value={empty ? '' : String(value)}
        onChange={(e) => {
          const opt = options.find((o) => String(o.value) === e.target.value)
          if (opt) onChange(opt.value)
        }}
        className={cx(styles.select, empty && styles.placeholder)}
        {...wiring}
        {...rest}
      >
        {(empty || placeholder != null) && (
          <option value="" disabled hidden={!empty}>
            {placeholder ?? ''}
          </option>
        )}
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className={styles.chevron} aria-hidden="true" />
    </div>
  )
}
