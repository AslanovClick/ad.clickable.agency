'use client'

import { TextInput, type TextInputProps } from './TextInput'
import { cx } from './internal/cx'
import control from './internal/control.module.css'
import styles from './NumberInput.module.css'

export type NumberInputProps = Omit<TextInputProps, 'type' | 'inputMode'> & {
  /** Right-align the value (amounts in tables / compact forms). */
  alignEnd?: boolean
}

/**
 * Text field for numbers. The value stays a raw string so "1,5" (uk decimal
 * comma), negatives and garbage reach validation untouched — parse with
 * `parseNumber` from `@/lib/validation`.
 */
export function NumberInput({ alignEnd = false, inputClassName, autoComplete = 'off', ...rest }: NumberInputProps) {
  return (
    <TextInput
      type="text"
      inputMode="decimal"
      autoComplete={autoComplete}
      spellCheck={false}
      inputClassName={cx(control.numeric, alignEnd && styles.end, inputClassName)}
      {...rest}
    />
  )
}
