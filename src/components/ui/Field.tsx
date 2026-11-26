'use client'

import { createContext, useContext, useId, type ReactNode } from 'react'
import { CircleExclamationPoint } from 'lucide-react'
import { cx } from './internal/cx'
import styles from './Field.module.css'

interface FieldContextValue {
  id: string
  describedBy?: string
  invalid: boolean
  required: boolean
}

const FieldContext = createContext<FieldContextValue | null>(null)

/**
 * Wiring for controls inside a Field: id (label target), aria-describedby
 * (hint / error), aria-invalid. Explicit props on the control win.
 */
export function useFieldControl(props: {
  id?: string
  invalid?: boolean
  'aria-describedby'?: string
}): { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: true; invalid: boolean } {
  const ctx = useContext(FieldContext)
  const invalid = props.invalid ?? ctx?.invalid ?? false
  return {
    id: props.id ?? ctx?.id,
    'aria-describedby': props['aria-describedby'] ?? ctx?.describedBy,
    'aria-invalid': invalid ? true : undefined,
    invalid,
  }
}

export interface FieldProps {
  label?: ReactNode
  hint?: ReactNode
  /** Error text; replaces the hint and marks the control invalid. */
  error?: ReactNode
  required?: boolean
  /** Id given to the control (generated when omitted). */
  id?: string
  /** Something on the right of the label row (e.g. a Tooltip icon, a counter). */
  labelAside?: ReactNode
  className?: string
  children: ReactNode
}

/** Label + control + hint/error. Labels follow v3 forms: 12px uppercase, wide tracking. */
export function Field({ label, hint, error, required = false, id, labelAside, className, children }: FieldProps) {
  const auto = useId()
  const controlId = id ?? `f${auto.replace(/:/g, '')}`
  const hintId = `${controlId}-hint`
  const errorId = `${controlId}-error`
  const hasError = error != null && error !== false && error !== ''
  const describedBy = hasError ? errorId : hint != null ? hintId : undefined

  return (
    <div className={cx(styles.field, hasError && styles.invalid, className)}>
      {(label != null || labelAside != null) && (
        <div className={styles.labelRow}>
          {label != null && (
            <label htmlFor={controlId} className={styles.label}>
              {label}
              {required && (
                <span className={styles.required} aria-hidden="true">
                  *
                </span>
              )}
            </label>
          )}
          {labelAside != null && <span className={styles.aside}>{labelAside}</span>}
        </div>
      )}
      <FieldContext.Provider value={{ id: controlId, describedBy, invalid: hasError, required }}>
        {children}
      </FieldContext.Provider>
      {hasError ? (
        <p id={errorId} className={styles.error}>
          <CircleExclamationPoint aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint != null ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}
