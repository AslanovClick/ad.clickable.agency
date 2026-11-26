'use client'

import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useTranslations } from 'next-intl'
import { CircleExclamationPoint, CloudUpload, Film, Trash2, Upload } from 'lucide-react'
import { Button, Field, Select } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { VideoPromo } from '@/lib/data/types'
import { clearMedia, readVideoDuration, setMedia, useMediaUrl } from './media'
import type { AdBlockSectionProps } from '../useAdBlockDraft'
import css from '../sections.module.css'
import styles from './VideoCreative.module.css'

export const VIDEO_TYPES = ['video/mp4', 'video/webm'] as const
export const VIDEO_MAX_BYTES = 50 * 1024 * 1024
export const SKIP_OPTIONS = [0, 5, 10, 15] as const

/** 75 → "1:15" */
export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function fmtSize(bytes: number): string {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const isAllowed = (f: File) =>
  (VIDEO_TYPES as readonly string[]).includes(f.type) || (!f.type && /\.(mp4|webm)$/i.test(f.name))

interface Props extends Pick<AdBlockSectionProps, 'draft' | 'set' | 'errors'> {
  scope: string
  readOnly: boolean
}

/** Video upload (drag & drop or picker, MP4/WebM ≤ 50 MB) + Skip after. */
export function VideoCreative({ draft, set, errors, scope, readOnly }: Props) {
  const t = useTranslations('promo.video')
  const promo = draft.promo?.kind === 'video' ? draft.promo : null
  const url = useMediaUrl(scope, 'video', promo?.fileName)
  const [error, setError] = useState<'type' | 'size' | null>(null)
  const [size, setSize] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const cancelDuration = useRef<(() => void) | null>(null)

  useEffect(() => () => cancelDuration.current?.(), [])

  const skip = promo?.skipAfterSec ?? 5
  const requiredError = errors.promo != null && !promo?.fileName

  const onFile = (file: File | undefined) => {
    if (!file || readOnly) return
    if (!isAllowed(file)) {
      setError('type')
      return
    }
    if (file.size > VIDEO_MAX_BYTES) {
      setError('size')
      return
    }
    setError(null)
    setSize(file.size)
    const objectUrl = setMedia(scope, 'video', file)
    set('promo', (p) => ({
      kind: 'video',
      fileName: file.name,
      durationSec: null,
      skipAfterSec: p?.kind === 'video' ? p.skipAfterSec : 5,
    }))
    cancelDuration.current?.()
    if (objectUrl) {
      cancelDuration.current = readVideoDuration(objectUrl, (sec) =>
        set('promo', (p) => (p?.kind === 'video' && p.fileName === file.name ? { ...p, durationSec: sec } : p)),
      )
    }
  }

  const remove = () => {
    cancelDuration.current?.()
    clearMedia(scope, 'video')
    setSize(null)
    set('promo', (p): VideoPromo => ({
      kind: 'video',
      fileName: null,
      durationSec: null,
      skipAfterSec: p?.kind === 'video' ? p.skipAfterSec : 5,
    }))
  }

  const onDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    setDragOver(false)
    onFile(e.dataTransfer.files?.[0])
  }

  const dragProps = readOnly
    ? {}
    : {
        onDragOver: (e: DragEvent<HTMLElement>) => {
          e.preventDefault()
          setDragOver(true)
        },
        onDragLeave: () => setDragOver(false),
        onDrop,
      }

  const errorText = error ? t(error === 'type' ? 'fileType' : 'fileSize') : requiredError ? t('required') : null

  const skipOptions = SKIP_OPTIONS.map((s) => ({ value: s, label: s === 0 ? t('noSkip') : t('seconds', { n: s }) }))

  return (
    <div className={css.stack}>
      <div className={css.sub}>
        <p className={cx(css.label, errorText && css.labelInvalid)} id="video-file-label">
          {t('file')}
          <span className={css.required} aria-hidden="true">
            *
          </span>
        </p>
        {promo?.fileName ? (
          <div className={cx(styles.card, dragOver && styles.dragOver)} {...dragProps}>
            <span className={styles.thumb}>
              {url ? (
                <video src={url} muted playsInline preload="metadata" aria-hidden="true" />
              ) : (
                <Film aria-hidden="true" />
              )}
            </span>
            <span className={styles.info}>
              <span className={styles.name}>{promo.fileName}</span>
              <span className={styles.meta}>
                {[
                  size != null && url ? fmtSize(size) : null,
                  promo.durationSec != null ? fmtDuration(promo.durationSec) : null,
                  !url ? t('uploadedEarlier') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
            <span className={styles.actions}>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                icon={<Upload />}
                disabled={readOnly}
                onClick={() => inputRef.current?.click()}
              >
                {t('replace')}
              </Button>
              <Button type="button" size="sm" variant="ghost" icon={<Trash2 />} disabled={readOnly} onClick={remove}>
                {t('remove')}
              </Button>
            </span>
          </div>
        ) : (
          <button
            type="button"
            className={cx(styles.zone, dragOver && styles.dragOver, errorText && styles.invalid)}
            disabled={readOnly}
            aria-invalid={errorText ? true : undefined}
            aria-describedby={errorText ? 'video-file-error' : 'video-file-hint'}
            onClick={() => inputRef.current?.click()}
            {...dragProps}
          >
            <span className={styles.zoneIcon} aria-hidden="true">
              <CloudUpload />
            </span>
            <span className={styles.zoneText}>
              {t('drop')} <span className={styles.zoneLink}>{t('browse')}</span>
            </span>
            <span className={styles.zoneHint} id="video-file-hint">
              {t('hint')}
            </span>
          </button>
        )}
        {errorText && (
          <p className={css.error} id="video-file-error" role="alert">
            <CircleExclamationPoint aria-hidden="true" />
            {errorText}
          </p>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm"
          aria-labelledby="video-file-label"
          className={styles.srOnly}
          tabIndex={-1}
          disabled={readOnly}
          onChange={(e) => {
            onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      <div className={css.sub}>
        <Field label={t('skipAfter')} id="video-skip" hint={t('skipHint')}>
          <Select
            options={skipOptions}
            value={skip}
            disabled={readOnly}
            onChange={(v) =>
              set('promo', (p) =>
                p?.kind === 'video'
                  ? { ...p, skipAfterSec: v }
                  : { kind: 'video', fileName: null, durationSec: null, skipAfterSec: v },
              )
            }
          />
        </Field>
      </div>
    </div>
  )
}
