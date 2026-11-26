'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import { useTranslations } from 'next-intl'
import { FileVideo, Upload, X } from 'lucide-react'
import { Button, Field, IconButton, Modal, MultiSelect, TextInput, useFieldControl } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import control from '@/components/ui/internal/control.module.css'
import { CREATIVE_LANGUAGES, SYSTEM_MARKERS } from '@/lib/data/reference'
import type { BrandLogoPromo } from '@/lib/data/types'
import { clearMedia, setMedia, type MediaSlot } from './media'
import styles from './BrandLogoPromoModal.module.css'

const MARKER_OPTIONS = SYSTEM_MARKERS.map((m) => ({ value: m, label: m }))
const LANGUAGE_OPTIONS = CREATIVE_LANGUAGES.map((l) => ({ value: l, label: l }))
const TAG_MAX = 32

/** Free-text chips: Enter or comma adds a tag, Backspace in an empty input removes the last one. */
function TagInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[]
  onChange: (v: string[]) => void
  placeholder: string
}) {
  const tc = useTranslations('common')
  const [text, setText] = useState('')
  const wiring = useFieldControl({})
  const inputRef = useRef<HTMLInputElement>(null)

  const commit = (raw: string) => {
    const tags = raw
      .split(',')
      .map((s) => s.trim().slice(0, TAG_MAX))
      .filter(Boolean)
    const next = [...value]
    for (const tag of tags) if (!next.some((v) => v.toLowerCase() === tag.toLowerCase())) next.push(tag)
    if (next.length !== value.length) onChange(next)
    setText('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      if (text.trim()) commit(text)
    } else if (e.key === 'Backspace' && text === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div
      className={cx(control.control, styles.tags)}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault()
          inputRef.current?.focus()
        }
      }}
    >
      {value.map((tag) => (
        <span key={tag} className={styles.chip}>
          <span className={styles.chipLabel}>{tag}</span>
          <button
            type="button"
            className={styles.chipRemove}
            aria-label={tc('removeItem', { label: tag })}
            onClick={() => onChange(value.filter((v) => v !== tag))}
          >
            <X aria-hidden="true" />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        id={wiring.id}
        aria-describedby={wiring['aria-describedby']}
        className={cx(control.input, styles.tagInput)}
        value={text}
        placeholder={value.length === 0 ? placeholder : undefined}
        autoComplete="off"
        onChange={(e) => {
          const v = e.target.value
          if (v.includes(',')) commit(v)
          else setText(v)
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (text.trim()) commit(text)
        }}
      />
    </div>
  )
}

function fmtSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** A file button + chosen name, like the native control but in the kit style. */
function VideoFileField({
  id,
  label,
  name,
  size,
  error,
  onPick,
  onClear,
}: {
  id: string
  label: string
  name: string | null
  size: number | null
  error?: string
  onPick: (file: File) => void
  onClear: () => void
}) {
  const t = useTranslations('promo.brand')
  const ref = useRef<HTMLInputElement>(null)
  return (
    <Field label={label} id={id} error={error}>
      <div className={cx(styles.file, name && styles.fileChosen)}>
        <span className={styles.fileIcon} aria-hidden="true">
          <FileVideo />
        </span>
        <span className={styles.fileText}>
          <span className={cx(styles.fileName, !name && styles.fileEmpty)}>{name ?? t('noFile')}</span>
          {name && size != null && <span className={styles.fileMeta}>{fmtSize(size)}</span>}
        </span>
        <Button type="button" size="sm" variant="secondary" icon={<Upload />} onClick={() => ref.current?.click()}>
          {name ? t('replaceFile') : t('chooseFile')}
        </Button>
        {name && <IconButton icon={<X />} label={t('removeFile')} size="sm" variant="ghost" onClick={onClear} />}
        <input
          ref={ref}
          id={id}
          type="file"
          accept="video/*"
          className={styles.srOnly}
          tabIndex={-1}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onPick(file)
            e.target.value = ''
          }}
        />
      </div>
    </Field>
  )
}

interface PendingFile {
  name: string | null
  size: number | null
  /** A newly picked file (kept only in memory). */
  file: File | null
  error?: 'type'
}

export interface BrandLogoPromoModalProps {
  open: boolean
  initial: BrandLogoPromo | null
  /** Media scope of the form (see useMediaScope). */
  scope: string
  onClose: () => void
  onSave: (promo: BrandLogoPromo) => void
}

const isVideo = (f: File) => f.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(f.name)

/** "Promo settings" of a Brand logo ad block. Mount with a new key for every opening. */
export function BrandLogoPromoModal({ open, initial, scope, onClose, onSave }: BrandLogoPromoModalProps) {
  const t = useTranslations('promo.brand')
  const tp = useTranslations('promo')
  const tc = useTranslations('common')
  const tv = useTranslations('validation')

  const [title, setTitle] = useState(() => initial?.title ?? `${tc('demoAccount')}_${Date.now()}`)
  const [userTags, setUserTags] = useState<string[]>(initial?.userTags ?? [])
  const [markers, setMarkers] = useState<string[]>(initial?.systemMarkers ?? [])
  const [languages, setLanguages] = useState<string[]>(initial?.languages ?? [])
  const [files, setFiles] = useState<Record<'logo' | 'logoSafari', PendingFile>>({
    logo: { name: initial?.logoVideoName ?? null, size: null, file: null },
    logoSafari: { name: initial?.logoVideoSafariName ?? null, size: null, file: null },
  })
  const [showErrors, setShowErrors] = useState(false)
  const titleError = title.trim() === ''

  const pick = (slot: 'logo' | 'logoSafari', file: File) =>
    setFiles((f) => ({
      ...f,
      [slot]: isVideo(file)
        ? { name: file.name, size: file.size, file }
        : { ...f[slot], error: 'type' as const },
    }))

  const clear = (slot: 'logo' | 'logoSafari') =>
    setFiles((f) => ({ ...f, [slot]: { name: null, size: null, file: null } }))

  const save = () => {
    if (titleError) {
      setShowErrors(true)
      return
    }
    for (const slot of ['logo', 'logoSafari'] as MediaSlot[]) {
      const f = files[slot as 'logo' | 'logoSafari']
      if (f.file) setMedia(scope, slot, f.file)
      else if (!f.name) clearMedia(scope, slot)
    }
    onSave({
      kind: 'brand-logo',
      title: title.trim(),
      userTags,
      systemMarkers: markers,
      languages,
      logoVideoName: files.logo.name,
      logoVideoSafariName: files.logoSafari.name,
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('title')}
      eyebrow={initial ? tp('editPromo') : tp('loadNew')}
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {tc('cancel')}
          </Button>
          <Button type="button" variant="dark" onClick={save}>
            {tc('save')}
          </Button>
        </>
      }
    >
      <div className={styles.fields}>
        <Field label={t('titleField')} id="brand-title" required error={showErrors && titleError ? tv('required') : undefined}>
          <TextInput value={title} maxLength={120} autoComplete="off" onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label={t('userTags')} id="brand-tags" hint={t('userTagsHint')}>
          <TagInput value={userTags} onChange={setUserTags} placeholder={t('userTagsPlaceholder')} />
        </Field>
        <Field label={t('systemMarker')} id="brand-markers">
          <MultiSelect options={MARKER_OPTIONS} value={markers} onChange={setMarkers} placeholder={t('selectPlaceholder')} />
        </Field>
        <Field label={t('language')} id="brand-languages">
          <MultiSelect
            options={LANGUAGE_OPTIONS}
            value={languages}
            onChange={setLanguages}
            placeholder={t('selectPlaceholder')}
          />
        </Field>
        <VideoFileField
          id="brand-logo-video"
          label={t('logoVideo')}
          name={files.logo.name}
          size={files.logo.size}
          error={files.logo.error ? t('fileType') : undefined}
          onPick={(f) => pick('logo', f)}
          onClear={() => clear('logo')}
        />
        <VideoFileField
          id="brand-logo-video-safari"
          label={t('logoVideoSafari')}
          name={files.logoSafari.name}
          size={files.logoSafari.size}
          error={files.logoSafari.error ? t('fileType') : undefined}
          onPick={(f) => pick('logoSafari', f)}
          onClear={() => clear('logoSafari')}
        />
        <p className={styles.note}>{t('fileNote')}</p>
      </div>
    </Modal>
  )
}
