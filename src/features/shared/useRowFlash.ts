'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './listTable.module.css'

const FLASH_MS = 2600

/**
 * Highlights one table row for a moment (e.g. a freshly copied entry).
 * `flash(id)` starts it, `rowClassName(id)` goes into `DataTable.rowClassName`.
 */
export function useRowFlash() {
  const [flashId, setFlashId] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const flash = useCallback((id: number) => {
    setFlashId(id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setFlashId(null), FLASH_MS)
  }, [])

  const rowClassName = useCallback(
    (id: number) => (id === flashId ? styles.flash : undefined),
    [flashId],
  )

  return { flashId, flash, rowClassName }
}
