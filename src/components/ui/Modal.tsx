'use client'

import { useCallback, useId, useRef, type ReactNode, type RefObject } from 'react'
import { useTranslations } from 'next-intl'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'
import { Eyebrow } from './Eyebrow'
import { cx } from './internal/cx'
import { useLayer, useScrollLock } from './internal/layers'
import { usePresence } from './internal/motion'
import { Portal } from './internal/Portal'
import styles from './Modal.module.css'

export interface ModalProps {
  open: boolean
  /** Called after a close request (Esc, overlay click, ✕) that onBeforeClose did not cancel. */
  onClose: () => void
  /** Return false to cancel the close (e.g. "Current progress will be lost" confirm). */
  onBeforeClose?: () => boolean
  title: ReactNode
  eyebrow?: ReactNode
  /** Muted text under the title. */
  description?: ReactNode
  children?: ReactNode
  /** Buttons row, right-aligned, under a hairline. */
  footer?: ReactNode
  /** sm 440px (confirm), md 560px (default), lg 880px (wizards). */
  size?: 'sm' | 'md' | 'lg'
  /** Element to focus on open (default: first focusable). */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Close on overlay click (default true). */
  closeOnOverlay?: boolean
  hideClose?: boolean
  className?: string
}

/**
 * Centered dialog via portal: focus trap, focus restore, body scroll lock,
 * Esc and overlay click close. Bottom sheet on phones.
 */
export function Modal({
  open,
  onClose,
  onBeforeClose,
  title,
  eyebrow,
  description,
  children,
  footer,
  size = 'md',
  initialFocusRef,
  closeOnOverlay = true,
  hideClose = false,
  className,
}: ModalProps) {
  const t = useTranslations('common')
  const { mounted, state } = usePresence(open, 220)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const descId = useId()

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
      <div className={styles.root} data-state={state}>
        <div
          className={styles.overlay}
          aria-hidden="true"
          data-testid="modal-overlay"
          onMouseDown={(e) => {
            if (closeOnOverlay && open && e.target === e.currentTarget) requestClose()
          }}
        />
        <div className={styles.frame}>
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description != null ? descId : undefined}
            tabIndex={-1}
            className={cx(styles.panel, styles[size], className)}
          >
            <header className={styles.header}>
              <div className={styles.headings}>
                {eyebrow != null && <Eyebrow>{eyebrow}</Eyebrow>}
                <h2 id={titleId} className={styles.title}>
                  {title}
                </h2>
                {description != null && (
                  <p id={descId} className={styles.description}>
                    {description}
                  </p>
                )}
              </div>
              {!hideClose && (
                <IconButton
                  icon={<X />}
                  label={t('close')}
                  variant="surface"
                  size="sm"
                  className={styles.close}
                  onClick={requestClose}
                />
              )}
            </header>
            {children != null && <div className={styles.body}>{children}</div>}
            {footer != null && <footer className={styles.footer}>{footer}</footer>}
          </div>
        </div>
      </div>
    </Portal>
  )
}
