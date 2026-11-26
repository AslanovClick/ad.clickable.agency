'use client'

import type { Ref, TextareaHTMLAttributes } from 'react'
import { useFieldControl } from './Field'
import { cx } from './internal/cx'
import control from './internal/control.module.css'
import styles from './Textarea.module.css'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
  /** Shows "length / maxLength" under the field (needs maxLength). */
  showCount?: boolean
  ref?: Ref<HTMLTextAreaElement>
}

export function Textarea({
  invalid: invalidProp,
  showCount = false,
  className,
  disabled,
  rows = 4,
  id: idProp,
  'aria-describedby': describedByProp,
  value,
  maxLength,
  ref,
  ...rest
}: TextareaProps) {
  const { invalid, ...wiring } = useFieldControl({
    id: idProp,
    invalid: invalidProp,
    'aria-describedby': describedByProp,
  })
  const length = typeof value === 'string' ? value.length : 0
  return (
    <div className={styles.wrap}>
      <textarea
        ref={ref}
        rows={rows}
        disabled={disabled}
        value={value}
        maxLength={maxLength}
        className={cx(
          control.control,
          styles.textarea,
          invalid && control.invalid,
          disabled && control.disabled,
          className,
        )}
        {...wiring}
        {...rest}
      />
      {showCount && maxLength != null && (
        <span className={cx(styles.count, length >= maxLength && styles.countFull)} aria-hidden="true">
          {length} / {maxLength}
        </span>
      )}
    </div>
  )
}
