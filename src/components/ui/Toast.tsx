'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useTranslations } from 'next-intl'
import { CircleCheck, CircleExclamationPoint, Info, X } from 'lucide-react'
import { cx } from './internal/cx'
import { prefersReducedMotion } from './internal/motion'
import { Portal } from './internal/Portal'
import styles from './Toast.module.css'

export type ToastKind = 'success' | 'info' | 'error'

export interface ToastOptions {
  kind: ToastKind
  text: ReactNode
  /** Auto-dismiss delay in ms (default 4000). */
  duration?: number
}

export interface ToastApi {
  /** Shows a toast, returns its id. */
  show: (t: ToastOptions) => number
  dismiss: (id: number) => void
}

interface ToastEntry extends ToastOptions {
  id: number
  leaving: boolean
}

const ToastContext = createContext<ToastApi | null>(null)

const noop: ToastApi = { show: () => -1, dismiss: () => {} }

/** Toast API from the nearest ToastProvider (no-op outside one, so isolated renders don't crash). */
export function useToast(): ToastApi {
  return useContext(ToastContext) ?? noop
}

const ICONS: Record<ToastKind, ReactNode> = {
  success: <CircleCheck />,
  info: <Info />,
  error: <CircleExclamationPoint />,
}

const EXIT_MS = 200
const MAX_VISIBLE = 4

/** Mount once (AppShell). Toasts stack bottom-right, auto-dismiss after 4 s, pause on hover. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('common')
  const [toasts, setToasts] = useState<ToastEntry[]>([])
  const seq = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const remove = useCallback((id: number) => {
    setToasts((list) => list.filter((x) => x.id !== id))
  }, [])

  const dismiss = useCallback(
    (id: number) => {
      const timer = timers.current.get(id)
      if (timer) clearTimeout(timer)
      timers.current.delete(id)
      setToasts((list) => list.map((x) => (x.id === id ? { ...x, leaving: true } : x)))
      setTimeout(() => remove(id), prefersReducedMotion() ? 0 : EXIT_MS)
    },
    [remove],
  )

  const schedule = useCallback(
    (id: number, ms: number) => {
      const old = timers.current.get(id)
      if (old) clearTimeout(old)
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), ms),
      )
    },
    [dismiss],
  )

  const show = useCallback(
    ({ kind, text, duration = 4000 }: ToastOptions) => {
      const id = ++seq.current
      setToasts((list) => [...list, { id, kind, text, duration, leaving: false }].slice(-MAX_VISIBLE))
      schedule(id, duration)
      return id
    },
    [schedule],
  )

  useEffect(() => {
    const map = timers.current
    return () => {
      map.forEach((timer) => clearTimeout(timer))
      map.clear()
    }
  }, [])

  const api = useMemo<ToastApi>(() => ({ show, dismiss }), [show, dismiss])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Portal>
        <div
          className={styles.region}
          role="status"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label={t('notifications')}
        >
          <ol className={styles.list}>
            {toasts.map((toast) => (
              <li
                key={toast.id}
                data-kind={toast.kind}
                data-state={toast.leaving ? 'closed' : 'open'}
                className={cx(styles.toast, styles[toast.kind])}
                onMouseEnter={() => {
                  const timer = timers.current.get(toast.id)
                  if (timer) clearTimeout(timer)
                }}
                onMouseLeave={() => {
                  if (!toast.leaving) schedule(toast.id, 2000)
                }}
              >
                <span className={styles.icon} aria-hidden="true">
                  {ICONS[toast.kind]}
                </span>
                <div className={styles.text}>{toast.text}</div>
                <button
                  type="button"
                  className={styles.close}
                  aria-label={t('close')}
                  onClick={() => dismiss(toast.id)}
                >
                  <X aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        </div>
      </Portal>
    </ToastContext.Provider>
  )
}
