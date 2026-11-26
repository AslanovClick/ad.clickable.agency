'use client'

import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import { useFieldControl } from './Field'
import { cx } from './internal/cx'
import control from './internal/control.module.css'

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> {
  /** Red border + aria-invalid (also inherited from an erroring Field). */
  invalid?: boolean
  /** Leading icon (lucide element). */
  icon?: ReactNode
  /** Text before the value, e.g. "$". */
  prefix?: ReactNode
  /** Text or element after the value, e.g. "USD". */
  suffix?: ReactNode
  size?: 'sm' | 'md'
  /** Class of the outer control box. */
  className?: string
  /** Class of the native input. */
  inputClassName?: string
  ref?: Ref<HTMLInputElement>
}

export function TextInput({
  invalid: invalidProp,
  icon,
  prefix,
  suffix,
  size = 'md',
  className,
  inputClassName,
  disabled,
  type = 'text',
  id: idProp,
  'aria-describedby': describedByProp,
  ref,
  ...rest
}: TextInputProps) {
  const { invalid, ...wiring } = useFieldControl({
    id: idProp,
    invalid: invalidProp,
    'aria-describedby': describedByProp,
  })
  return (
    <div
      className={cx(
        control.control,
        size === 'sm' && control.sm,
        invalid && control.invalid,
        disabled && control.disabled,
        className,
      )}
    >
      {icon && (
        <span className={control.adornment} aria-hidden="true">
          {icon}
        </span>
      )}
      {prefix != null && <span className={control.adornment}>{prefix}</span>}
      <input
        ref={ref}
        type={type}
        disabled={disabled}
        className={cx(control.input, inputClassName)}
        {...wiring}
        {...rest}
      />
      {suffix != null && <span className={control.adornment}>{suffix}</span>}
    </div>
  )
}
