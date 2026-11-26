'use client'

import { useRef, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from './Button'
import { Modal } from './Modal'
import styles from './ConfirmDialog.module.css'

export interface ConfirmDialogProps {
  open: boolean
  title: ReactNode
  text?: ReactNode
  confirmLabel: ReactNode
  /** Defaults to common.cancel. */
  cancelLabel?: ReactNode
  /** Destructive action: red confirm button, focus starts on Cancel. */
  danger?: boolean
  loading?: boolean
  onConfirm: () => void
  /** Cancel button, Esc, overlay click and ✕ all call this. */
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  cancelLabel,
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const t = useTranslations('common')
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      hideClose
      initialFocusRef={danger ? cancelRef : confirmRef}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" onClick={onCancel}>
            {cancelLabel ?? t('cancel')}
          </Button>
          <Button ref={confirmRef} variant={danger ? 'primary' : 'dark'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {text != null && <div className={styles.text}>{text}</div>}
    </Modal>
  )
}
