'use client'

import { createContext, useContext } from 'react'

/**
 * True while the form is read-only (ARCHIVE / REVIEW blocks). Native controls are
 * also disabled by the surrounding <fieldset disabled>; custom widgets read this.
 */
export const FormReadOnlyContext = createContext(false)

export function useFormReadOnly(): boolean {
  return useContext(FormReadOnlyContext)
}
