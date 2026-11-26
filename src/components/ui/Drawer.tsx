'use client'

import { useCallback, useId, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'
import { Eyebrow } from './Eyebrow'
import { cx } from './internal/cx'
import { useLayer, useScrollLock } from './internal/layers'
import { usePresence } from './internal/motion'
import { Portal } from './internal/Portal'
import styles from './Drawer.module.css'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  /** Return false to cancel the close. */
  onBeforeClose?: () => boolean
  /** Heading; when omitted pass aria-label (e.g. mobile navigation). */
  title?: ReactNode
  'aria-label'?: string
  eyebrow?: ReactNode
  children?: ReactNode
  /** Sticky bottom bar (e.g. Show / Clear all). */
  footer?: ReactNode
  side?: 'right' | 'left'
  /** Panel width in px (default 460; capped by the viewport). */
  width?: number
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Render without the default header (custom content, e.g. mobile nav). */
  bare?: boolean
  className?: string
}

/** Side panel via portal: focus trap/restore, scroll lock, Esc and overlay close. */
export function Drawer({
  open,
  onClose,
  onBeforeClose,
  title,
  'aria-label': ariaLabel,
  eyebrow,
  children,
  footer,
  side = 'right',
  width = 460,
  initialFocusRef,
  bare = false,
  className,
}: DrawerProps) {
  const t = useTranslations('common')
  const { mounted, state } = usePresence(open, 260)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  const requestClose = useCallback(() => {
    if (onBeforeClose && onBeforeClose() === false) return
    onClose()
  }, [onBeforeClose, onClose])

  useLayer(open, {
    containerRef: panelRef,
    onEscape: requestClose,
    trapFocus: true,
    autoFocus: true,
    initialFocusRef,
    restoreFocus: true,
  })
  useScrollLock(open)

  if (!mounted) return null

  return (
    <Portal>
      <div className={cx(styles.root, styles[side])} data-state={state}>
        <div
          className={styles.overlay}
          aria-hidden="true"
          data-testid="drawer-overlay"
          onMouseDown={(e) => {
            if (open && e.target === e.currentTarget) requestClose()
          }}
        />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title != null && !bare ? titleId : undefined}
          aria-label={title == null || bare ? ariaLabel : undefined}
          tabIndex={-1}
          className={cx(styles.panel, className)}
          style={{ '--drawer-w': `${width}px` } as CSSProperties}
        >
          {!bare && (
            <header className={styles.header}>
              <div className={styles.headings}>
                {eyebrow != null && <Eyebrow>{eyebrow}</Eyebrow>}
                {title != null && (
                  <h2 id={titleId} className={styles.title}>
                    {title}
                  </h2>
                )}
              </div>
              <IconButton icon={<X />} label={t('close')} variant="surface" size="sm" onClick={requestClose} />
            </header>
          )}
          <div className={cx(styles.body, bare && styles.bareBody)}>{children}</div>
          {footer != null && <footer className={styles.footer}>{footer}</footer>}
        </div>
      </div>
    </Portal>
  )
}
