'use client'

import { Fragment, useMemo, useRef, useState, type DragEvent } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowLeft, ArrowRight, Check, ImagePlus, PanelBottom, PanelTop, Trash2, Upload } from 'lucide-react'
import { Button, Field, Modal, TextInput } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { MobilePromo } from '@/lib/data/types'
import { PhoneFrame } from './PhoneFrame'
import { StickerPreview } from './StickerPreview'
import {
  STICKER_IMAGE_MAX_BYTES,
  STICKER_IMAGE_TYPES,
  STICKER_LIMITS,
  STICKER_TEMPLATES,
  findTemplate,
  type StickerDefaults,
  type StickerTemplate,
} from './stickerTemplates'
import styles from './MobilePromoWizard.module.css'

const STEPS = ['format', 'template', 'builder', 'save'] as const
type Step = 0 | 1 | 2 | 3

const COLOR_KEYS = ['bg', 'fg', 'ctaBg', 'ctaFg'] as const
const TEXT_KEYS = ['headline', 'text', 'cta'] as const

/** Template name in the interface language (falls back to the template's own name). */
export function useTemplateName() {
  const t = useTranslations('promo.templateNames')
  return (tpl: StickerTemplate | undefined, fallbackId?: string) => {
    if (!tpl) return fallbackId ?? ''
    return t.has(tpl.id) ? t(tpl.id) : tpl.name
  }
}

function lookOf(p: MobilePromo): StickerDefaults {
  return {
    headline: p.headline,
    text: p.text,
    cta: p.cta,
    imageDataUrl: p.imageDataUrl,
    bg: p.bg,
    fg: p.fg,
    ctaBg: p.ctaBg,
    ctaFg: p.ctaFg,
    position: p.position,
  }
}

/**
 * Look after picking `tpl`: its colours always; its sample copy only where the
 * current text is still the previous template's sample (or empty), so typed copy,
 * the image and the position survive a template switch.
 */
export function applyTemplate(
  prev: StickerDefaults | null,
  prevTemplateId: string | null,
  tpl: StickerTemplate,
): StickerDefaults {
  if (!prev) return { ...tpl.defaults }
  const prevTpl = findTemplate(prevTemplateId)
  const next: StickerDefaults = { ...tpl.defaults, imageDataUrl: prev.imageDataUrl, position: prev.position }
  for (const k of TEXT_KEYS) {
    const untouched = prev[k].trim() === '' || (prevTpl != null && prev[k] === prevTpl.defaults[k])
    if (!untouched) next[k] = prev[k]
  }
  return next
}

/** Reads an image as a data URL, scaled down to ≤240px when the browser can (keeps localStorage small). */
async function readImage(file: File): Promise<string> {
  const raw = () =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return raw()
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 240 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return raw()
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()
    const url = canvas.toDataURL('image/webp', 0.9)
    return url.startsWith('data:image/') ? url : raw()
  } catch {
    return raw()
  }
}

export interface MobilePromoWizardProps {
  open: boolean
  /** Existing promo: the wizard opens on the Constructor (step 3) with its values. */
  initial: MobilePromo | null
  onClose: () => void
  /** Called by the Save step; the parent writes it to draft.promo. */
  onSave: (promo: MobilePromo) => void
}

/**
 * "Add promo" wizard: Select format → Select template → Constructor → Save.
 * Mount it with a new `key` for every opening so it starts fresh.
 */
export function MobilePromoWizard({ open, initial, onClose, onSave }: MobilePromoWizardProps) {
  const t = useTranslations('promo')
  const tc = useTranslations('common')
  const tv = useTranslations('validation')
  const templateName = useTemplateName()

  const startStep: Step = initial ? 2 : 0
  const [step, setStep] = useState<Step>(startStep)
  const [visited, setVisited] = useState<number>(startStep)
  const [formatPicked, setFormatPicked] = useState(true)
  const [templateId, setTemplateId] = useState<string | null>(initial?.templateId ?? null)
  const [initialLook] = useState<StickerDefaults | null>(() => (initial ? lookOf(initial) : null))
  const [look, setLook] = useState<StickerDefaults | null>(initialLook)
  const [imageError, setImageError] = useState<'imageType' | 'imageSize' | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const headlineRef = useRef<HTMLInputElement>(null)
  const ctaRef = useRef<HTMLInputElement>(null)

  const dirty =
    step !== startStep ||
    templateId !== (initial?.templateId ?? null) ||
    JSON.stringify(look) !== JSON.stringify(initialLook)

  const textErrors = {
    headline: !look || look.headline.trim() === '',
    cta: !look || look.cta.trim() === '',
  }
  const constructorValid = !textErrors.headline && !textErrors.cta

  const go = (s: Step) => {
    setStep(s)
    setVisited((v) => Math.max(v, s))
  }

  const canEnter = (s: number) => {
    if (s <= 1) return true
    if (!templateId || !look) return false
    if (s === 2) return true
    return constructorValid
  }

  const next = () => {
    if (step === 0) go(1)
    else if (step === 1 && templateId) go(2)
    else if (step === 2) {
      if (!constructorValid) {
        setShowErrors(true)
        ;(textErrors.headline ? headlineRef : ctaRef).current?.focus()
        return
      }
      go(3)
    }
  }

  const back = () => {
    if (step > 0) setStep((step - 1) as Step)
  }

  const pickTemplate = (tpl: StickerTemplate) => {
    setLook((prev) => applyTemplate(prev, templateId, tpl))
    setTemplateId(tpl.id)
  }

  const patch = (p: Partial<StickerDefaults>) => setLook((l) => (l ? { ...l, ...p } : l))

  const onImage = async (file: File | undefined) => {
    if (!file) return
    if (!(STICKER_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      setImageError('imageType')
      return
    }
    if (file.size > STICKER_IMAGE_MAX_BYTES) {
      setImageError('imageSize')
      return
    }
    setImageError(null)
    try {
      const url = await readImage(file)
      patch({ imageDataUrl: url })
    } catch {
      setImageError('imageType')
    }
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragOver(false)
    void onImage(e.dataTransfer.files?.[0])
  }

  const save = () => {
    if (!templateId || !look || !constructorValid) return
    onSave({ kind: 'mobile', templateId, ...look, headline: look.headline.trim(), text: look.text.trim(), cta: look.cta.trim() })
    onClose()
  }

  const currentTemplate = findTemplate(templateId)
  const lookWithTemplate = look && templateId ? { ...look, templateId } : null

  // Template thumbnails show what picking each template would give.
  const thumbs = useMemo(
    () => STICKER_TEMPLATES.map((tpl) => ({ tpl, look: { ...applyTemplate(look, templateId, tpl), templateId: tpl.id } })),
    [look, templateId],
  )

  const nextDisabled = (step === 0 && !formatPicked) || (step === 1 && !templateId)

  const footer = (
    <div className={styles.footer}>
      <span className={styles.stepCount}>{t('wizard.stepOf', { n: step + 1, total: STEPS.length })}</span>
      <div className={styles.footerActions}>
        <Button type="button" variant="secondary" icon={<ArrowLeft />} disabled={step === 0} onClick={back}>
          {t('wizard.back')}
        </Button>
        {step < 3 ? (
          <Button
            type="button"
            variant="dark"
            iconRight={<ArrowRight />}
            disabled={nextDisabled}
            onClick={next}
          >
            {t('wizard.next')}
          </Button>
        ) : (
          <Button type="button" variant="dark" icon={<Check />} onClick={save}>
            {tc('save')}
          </Button>
        )}
      </div>
    </div>
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      onBeforeClose={() => !dirty || window.confirm(t('losePrompt'))}
      title={initial ? t('wizard.editTitle') : t('wizard.title')}
      size="lg"
      footer={footer}
      className={styles.modal}
    >
      <div className={styles.wizard}>
        <ol className={styles.stepper} aria-label={t('wizard.stepsLabel')}>
          {STEPS.map((id, i) => {
            const state = i === step ? 'current' : i < step || i <= visited ? 'done' : 'todo'
            const reachable = i !== step && i <= visited && canEnter(i)
            const content = (
              <>
                <span className={styles.stepDot} aria-hidden="true">
                  {state === 'done' && i !== step ? <Check /> : i + 1}
                </span>
                <span className={styles.stepLabel}>{t(`wizard.steps.${id}`)}</span>
              </>
            )
            return (
              <Fragment key={id}>
                {i > 0 && (
                  <li
                    className={styles.connector}
                    data-done={i <= Math.max(step, visited) || undefined}
                    aria-hidden="true"
                  />
                )}
                <li className={styles.stepItem} data-state={state} aria-current={i === step ? 'step' : undefined}>
                  {/* Only visited steps are buttons (named "Go to step N: …", so they never clash with Back / Next / Save). */}
                  {reachable ? (
                    <button
                      type="button"
                      className={styles.stepButton}
                      aria-label={t('wizard.goTo', { n: i + 1, label: t(`wizard.steps.${id}`) })}
                      onClick={() => go(i as Step)}
                    >
                      {content}
                    </button>
                  ) : (
                    <span className={styles.stepButton}>{content}</span>
                  )}
                </li>
              </Fragment>
            )
          })}
        </ol>

        {step === 0 && (
          <div className={styles.panel} role="radiogroup" aria-label={t('wizard.steps.format')}>
            <button
              type="button"
              role="radio"
              aria-checked={formatPicked}
              aria-label={t('sticker.name')}
              className={cx(styles.formatCard, formatPicked && styles.selected)}
              onClick={() => setFormatPicked(true)}
            >
              <span className={styles.formatHead}>
                <span className={styles.radio} aria-hidden="true" />
                <span className={styles.formatName}>{t('sticker.name')}</span>
              </span>
              <span className={styles.formatArt} aria-hidden="true">
                <span className={styles.artPhone}>
                  <i />
                  <i />
                  <i />
                  <i />
                  <span className={styles.artBar} />
                </span>
              </span>
              <span className={styles.formatCol}>
                <span className={styles.formatTitle}>{t('sticker.specifications')}</span>
                <span className={styles.formatText}>{t('sticker.fixedYes')}</span>
              </span>
              <span className={styles.formatCol}>
                <span className={styles.formatTitle}>{t('sticker.description')}</span>
                <span className={styles.formatText}>{t('sticker.descriptionText')}</span>
              </span>
            </button>
          </div>
        )}

        {step === 1 && (
          <div className={styles.panel}>
            <p className={styles.lead}>{t('wizard.templateLead')}</p>
            <div className={styles.templates} role="radiogroup" aria-label={t('wizard.steps.template')}>
              {thumbs.map(({ tpl, look: thumb }) => {
                const selected = tpl.id === templateId
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={templateName(tpl)}
                    className={cx(styles.template, selected && styles.selected)}
                    onClick={() => pickTemplate(tpl)}
                  >
                    <span className={styles.templateScreen} aria-hidden="true">
                      <span className={styles.templateLines}>
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className={styles.templateSticker}>
                        <StickerPreview look={thumb} />
                      </span>
                    </span>
                    <span className={styles.templateName}>
                      <span>{templateName(tpl)}</span>
                      <span className={styles.templateCheck} aria-hidden="true">
                        <Check />
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            {!templateId && <p className={styles.pickHint}>{t('wizard.pickTemplate')}</p>}
          </div>
        )}

        {step === 2 && look && lookWithTemplate && (
          <div className={cx(styles.panel, styles.builder)}>
            <div className={styles.fields}>
              <Field
                label={t('builder.headline')}
                id="promo-headline"
                required
                error={showErrors && textErrors.headline ? tv('required') : undefined}
                labelAside={<Counter value={look.headline} max={STICKER_LIMITS.headline} />}
              >
                <TextInput
                  ref={headlineRef}
                  value={look.headline}
                  maxLength={STICKER_LIMITS.headline}
                  autoComplete="off"
                  onChange={(e) => patch({ headline: e.target.value.slice(0, STICKER_LIMITS.headline) })}
                />
              </Field>
              <Field
                label={t('builder.text')}
                id="promo-text"
                hint={templateId === 'minimal' ? t('builder.textMinimal') : undefined}
                labelAside={<Counter value={look.text} max={STICKER_LIMITS.text} />}
              >
                <TextInput
                  value={look.text}
                  maxLength={STICKER_LIMITS.text}
                  autoComplete="off"
                  onChange={(e) => patch({ text: e.target.value.slice(0, STICKER_LIMITS.text) })}
                />
              </Field>
              <Field
                label={t('builder.cta')}
                id="promo-cta"
                required
                error={showErrors && textErrors.cta ? tv('required') : undefined}
                labelAside={<Counter value={look.cta} max={STICKER_LIMITS.cta} />}
              >
                <TextInput
                  ref={ctaRef}
                  value={look.cta}
                  maxLength={STICKER_LIMITS.cta}
                  autoComplete="off"
                  onChange={(e) => patch({ cta: e.target.value.slice(0, STICKER_LIMITS.cta) })}
                />
              </Field>

              <Field
                label={t('builder.image')}
                id="promo-image"
                hint={t('builder.imageHint')}
                error={imageError ? t(`builder.${imageError}`) : undefined}
              >
                <div
                  className={cx(styles.imageZone, dragOver && styles.dragOver, imageError && styles.imageInvalid)}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOver(true)
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={onDrop}
                >
                  <span className={styles.imageThumb}>
                    {look.imageDataUrl ? <img src={look.imageDataUrl} alt="" /> : <ImagePlus aria-hidden="true" />}
                  </span>
                  <span className={styles.imageActions}>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      icon={<Upload />}
                      onClick={() => fileRef.current?.click()}
                    >
                      {look.imageDataUrl ? t('builder.replaceImage') : t('builder.uploadImage')}
                    </Button>
                    {look.imageDataUrl && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 />}
                        onClick={() => {
                          patch({ imageDataUrl: null })
                          setImageError(null)
                        }}
                      >
                        {t('builder.removeImage')}
                      </Button>
                    )}
                    <span className={styles.dropHint}>{t('builder.dropHint')}</span>
                  </span>
                  <input
                    ref={fileRef}
                    id="promo-image"
                    type="file"
                    accept={STICKER_IMAGE_TYPES.join(',')}
                    className={styles.srOnly}
                    tabIndex={-1}
                    aria-invalid={imageError ? true : undefined}
                    aria-describedby={imageError ? 'promo-image-error' : 'promo-image-hint'}
                    onChange={(e) => {
                      void onImage(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </div>
              </Field>

              <fieldset className={styles.group}>
                <legend className={styles.groupLabel}>{t('builder.colors')}</legend>
                <div className={styles.colors}>
                  {COLOR_KEYS.map((k) => (
                    <label key={k} className={styles.swatch}>
                      <input
                        type="color"
                        value={look[k].toLowerCase()}
                        onChange={(e) => patch({ [k]: e.target.value } as Partial<StickerDefaults>)}
                      />
                      <span className={styles.swatchText}>
                        <span className={styles.swatchName}>{t(`builder.${k}`)}</span>
                        <span className={styles.swatchHex}>{look[k].toUpperCase()}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className={styles.group}>
                <legend className={styles.groupLabel}>{t('builder.position')}</legend>
                <div className={styles.segment} role="radiogroup" aria-label={t('builder.position')}>
                  {(['top', 'bottom'] as const).map((p) => {
                    const Icon = p === 'top' ? PanelTop : PanelBottom
                    return (
                      <button
                        key={p}
                        type="button"
                        role="radio"
                        aria-checked={look.position === p}
                        className={styles.segmentItem}
                        onClick={() => patch({ position: p })}
                      >
                        <Icon aria-hidden="true" />
                        {t(`builder.${p}`)}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            </div>

            <div className={styles.previewCol}>
              <span className={styles.liveLabel}>
                <span className={styles.liveDot} aria-hidden="true" />
                {t('builder.livePreview')}
              </span>
              <PhoneFrame className={styles.phone} position={look.position} width={256} aria-label={t('builder.livePreview')}>
                <StickerPreview look={lookWithTemplate} />
              </PhoneFrame>
            </div>
          </div>
        )}

        {step === 3 && look && lookWithTemplate && (
          <div className={cx(styles.panel, styles.final)}>
            <div className={styles.finalPreview}>
              <PhoneFrame className={styles.phone} position={look.position} width={250} aria-label={t('preview.mobileLabel')}>
                <StickerPreview look={lookWithTemplate} />
              </PhoneFrame>
            </div>
            <div className={styles.finalInfo}>
              <h3 className={styles.finalTitle}>{t('saveStep.title')}</h3>
              <p className={styles.finalText}>{t('saveStep.text')}</p>
              <dl className={styles.specList}>
                <div>
                  <dt>{t('saveStep.format')}</dt>
                  <dd>{t('sticker.name')}</dd>
                </div>
                <div>
                  <dt>{t('saveStep.template')}</dt>
                  <dd>{templateName(currentTemplate, templateId ?? '')}</dd>
                </div>
                <div>
                  <dt>{t('builder.position')}</dt>
                  <dd>{t(`builder.${look.position}`)}</dd>
                </div>
                <div>
                  <dt>{t('builder.headline')}</dt>
                  <dd>{look.headline}</dd>
                </div>
                {templateId !== 'minimal' && look.text.trim() !== '' && (
                  <div>
                    <dt>{t('builder.text')}</dt>
                    <dd>{look.text}</dd>
                  </div>
                )}
                <div>
                  <dt>{t('builder.cta')}</dt>
                  <dd>{look.cta}</dd>
                </div>
                <div>
                  <dt>{t('builder.image')}</dt>
                  <dd>{look.imageDataUrl ? t('saveStep.imageYes') : t('saveStep.imageNo')}</dd>
                </div>
                <div>
                  <dt>{t('builder.colors')}</dt>
                  <dd className={styles.dots}>
                    {COLOR_KEYS.map((k) => (
                      <span key={k} className={styles.dot} style={{ background: look[k] }} title={t(`builder.${k}`)} />
                    ))}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={cx(styles.counter, value.length >= max && styles.counterFull)} aria-hidden="true">
      {value.length}/{max}
    </span>
  )
}
