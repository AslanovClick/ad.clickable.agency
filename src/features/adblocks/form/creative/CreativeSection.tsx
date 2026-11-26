'use client'

import { useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import {
  CircleExclamationPoint,
  Coins,
  ExternalLink,
  FileVideo,
  MousePointerClick,
  Pencil,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react'
import { Button, Field, Select } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { BrandLogoPromo, MobilePromo } from '@/lib/data/types'
import { useFormReadOnly } from '../readOnly'
import type { AdBlockSectionProps } from '../useAdBlockDraft'
import css from '../sections.module.css'
import { BrandLogoPromoModal } from './BrandLogoPromoModal'
import { useMediaScope, useMediaUrl } from './media'
import { MobilePromoWizard, useTemplateName } from './MobilePromoWizard'
import { StickerPreview } from './StickerPreview'
import { findTemplate } from './stickerTemplates'
import { VideoCreative } from './VideoCreative'
import styles from './CreativeSection.module.css'

interface DialogState {
  open: boolean
  /** New key per opening: the dialog starts from a fresh state. */
  key: number
  mode: 'new' | 'edit'
}

function useDialog() {
  const [state, setState] = useState<DialogState>({ open: false, key: 0, mode: 'new' })
  return {
    state,
    open: (mode: 'new' | 'edit') => setState((s) => ({ open: true, key: s.key + 1, mode })),
    close: () => setState((s) => ({ ...s, open: false })),
  }
}

function PromoLabel({ invalid, children }: { invalid: boolean; children: ReactNode }) {
  return (
    <p className={cx(css.label, invalid && css.labelInvalid)}>
      {children}
      <span className={css.required} aria-hidden="true">
        *
      </span>
    </p>
  )
}

function ErrorText({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p className={css.error} id={id}>
      <CircleExclamationPoint aria-hidden="true" />
      {children}
    </p>
  )
}

function EmptyPromo({ text, action, hint }: { text: string; action: ReactNode; hint?: ReactNode }) {
  const t = useTranslations('promo')
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon} aria-hidden="true">
        <Sparkles />
      </span>
      <span className={styles.emptyText}>
        <span className={styles.emptyTitle}>{t('empty')}</span>
        <span>{text}</span>
      </span>
      <span className={styles.emptyAction}>
        {action}
        {hint}
      </span>
    </div>
  )
}

// ---------- Mobile ----------

function MobileCreative({ draft, set, errors, readOnly }: AdBlockSectionProps & { readOnly: boolean }) {
  const t = useTranslations('promo')
  const tv = useTranslations('validation')
  const templateName = useTemplateName()
  const dialog = useDialog()
  const promo: MobilePromo | null = draft.promo?.kind === 'mobile' ? draft.promo : null
  const noFormat = !draft.mobileFormat
  const promoError = errors.promo != null && !promo
  const hintId = 'promo-load-hint'
  const errorId = 'promo-error'

  const loadButton = (variant: 'dark' | 'ghost') => (
    <Button
      type="button"
      variant={variant}
      size={variant === 'ghost' ? 'sm' : 'md'}
      icon={<Plus />}
      disabled={readOnly || noFormat}
      aria-invalid={promoError ? true : undefined}
      aria-describedby={noFormat ? hintId : promoError ? errorId : undefined}
      onClick={() => dialog.open('new')}
    >
      {t('loadNew')}
    </Button>
  )
  const hint = noFormat ? (
    <span className={styles.hint} id={hintId}>
      {t('selectFormatFirst')}
    </span>
  ) : undefined

  return (
    <div className={css.stack}>
      <Field
        label={t('format')}
        id="adblock-mobileFormat"
        required
        error={errors.mobileFormat ? tv('required') : undefined}
      >
        <Select
          name="mobileFormat"
          options={[{ value: 'STICKER_BOTTOM' as const, label: t('formatSticker') }]}
          value={draft.mobileFormat ?? ''}
          placeholder={t('formatPlaceholder')}
          disabled={readOnly}
          onChange={(v) => set('mobileFormat', v)}
        />
      </Field>

      <div className={css.group}>
        <PromoLabel invalid={promoError}>{t('promo')}</PromoLabel>
        {promo ? (
          <div className={styles.card}>
            <div className={styles.stickerStage} aria-hidden="true">
              <StickerPreview look={promo} />
            </div>
            <div className={styles.meta}>
              <span className={styles.badges}>
                <span className={styles.badge}>{templateName(findTemplate(promo.templateId), promo.templateId)}</span>
                <span className={styles.badge}>{t(`builder.${promo.position}`)}</span>
                {promo.imageDataUrl && <span className={styles.badge}>{t('builder.image')}</span>}
              </span>
              <span className={styles.title}>{promo.headline}</span>
              {promo.text && <span className={styles.sub}>{promo.text}</span>}
              <span className={styles.actions}>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  icon={<Pencil />}
                  disabled={readOnly}
                  onClick={() => dialog.open('edit')}
                >
                  {t('editPromo')}
                </Button>
                {loadButton('ghost')}
              </span>
              {hint}
            </div>
          </div>
        ) : (
          <EmptyPromo text={t('emptyMobile')} action={loadButton('dark')} hint={hint} />
        )}
        {promoError && <ErrorText id={errorId}>{t('required')}</ErrorText>}
      </div>

      <MobilePromoWizard
        key={dialog.state.key}
        open={dialog.state.open}
        initial={dialog.state.mode === 'edit' ? promo : null}
        onClose={dialog.close}
        onSave={(p) => set('promo', p)}
      />
    </div>
  )
}

// ---------- Brand logo ----------

function BrandLogoCreative({
  draft,
  set,
  errors,
  readOnly,
  scope,
}: AdBlockSectionProps & { readOnly: boolean; scope: string }) {
  const t = useTranslations('promo')
  const dialog = useDialog()
  const promo: BrandLogoPromo | null = draft.promo?.kind === 'brand-logo' ? draft.promo : null
  const url = useMediaUrl(scope, 'logo', promo?.logoVideoName)
  const promoError = errors.promo != null && !promo
  const errorId = 'promo-error'

  const loadButton = (variant: 'dark' | 'ghost') => (
    <Button
      type="button"
      variant={variant}
      size={variant === 'ghost' ? 'sm' : 'md'}
      icon={<Plus />}
      disabled={readOnly}
      aria-invalid={promoError ? true : undefined}
      aria-describedby={promoError ? errorId : undefined}
      onClick={() => dialog.open('new')}
    >
      {t('loadNew')}
    </Button>
  )

  const rows: { label: string; value: ReactNode }[] = promo
    ? [
        {
          label: t('brand.userTags'),
          value: promo.userTags.length ? (
            <span className={styles.chips}>
              {promo.userTags.map((tag) => (
                <span key={tag} className={styles.chip}>
                  #{tag}
                </span>
              ))}
            </span>
          ) : (
            <span className={styles.none}>{t('brand.none')}</span>
          ),
        },
        {
          label: t('brand.systemMarker'),
          value: promo.systemMarkers.length ? promo.systemMarkers.join(', ') : <span className={styles.none}>{t('brand.none')}</span>,
        },
        {
          label: t('brand.language'),
          value: promo.languages.length ? promo.languages.join(', ') : <span className={styles.none}>{t('brand.none')}</span>,
        },
        {
          label: t('brand.logoVideo'),
          value: promo.logoVideoName ?? <span className={styles.none}>{t('brand.noFile')}</span>,
        },
        {
          label: t('brand.logoVideoSafari'),
          value: promo.logoVideoSafariName ?? <span className={styles.none}>{t('brand.noFile')}</span>,
        },
      ]
    : []

  return (
    <div className={css.group}>
      <PromoLabel invalid={promoError}>{t('promo')}</PromoLabel>
      {promo ? (
        <div className={cx(styles.card, styles.brandCard)}>
          <div className={styles.brandHead}>
            <span className={styles.logoTile} aria-hidden="true">
              {url ? <video src={url} autoPlay muted loop playsInline /> : promo.logoVideoName ? <Play /> : <FileVideo />}
            </span>
            <span className={styles.brandTitle}>
              <span className={styles.title}>{promo.title}</span>
              <span className={styles.sub}>{t('brand.title')}</span>
            </span>
          </div>
          <dl className={styles.rows}>
            {rows.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
          <span className={styles.actions}>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Pencil />}
              disabled={readOnly}
              onClick={() => dialog.open('edit')}
            >
              {t('editPromo')}
            </Button>
            {loadButton('ghost')}
          </span>
        </div>
      ) : (
        <EmptyPromo text={t('emptyBrand')} action={loadButton('dark')} />
      )}
      {promoError && <ErrorText id={errorId}>{t('required')}</ErrorText>}

      <BrandLogoPromoModal
        key={dialog.state.key}
        open={dialog.state.open}
        initial={dialog.state.mode === 'edit' ? promo : null}
        scope={scope}
        onClose={dialog.close}
        onSave={(p) => set('promo', p)}
      />
    </div>
  )
}

// ---------- Clickunder ----------

function ClickunderExplainer({ draft }: AdBlockSectionProps) {
  const t = useTranslations('promo.clickunder')
  const steps = [
    { icon: MousePointerClick, title: t('step1Title'), text: t('step1') },
    { icon: ExternalLink, title: t('step2Title'), text: t('step2') },
    { icon: Coins, title: t('step3Title'), text: draft.workType === 'CPA' ? t('step3Cpa') : t('step3Cpc') },
  ]
  return (
    <div className={styles.explainer}>
      <ol className={styles.flow}>
        {steps.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className={styles.flowStep}>
            <span className={styles.flowIcon} aria-hidden="true">
              <Icon />
              <span className={styles.flowNum}>{i + 1}</span>
            </span>
            <span className={styles.flowText}>
              <strong>{title}</strong>
              <span>{text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.note}>{t('noFields')}</p>
    </div>
  )
}

/**
 * Body of the Creative section (the card, its title and the format description
 * are rendered by AdBlockForm): Mobile format + promo wizard, Brand logo promo
 * settings, Video upload; Clickunder shows an explainer without fields.
 */
export function CreativeSection(props: AdBlockSectionProps) {
  const readOnly = useFormReadOnly()
  const scope = useMediaScope(props.format)
  switch (props.format) {
    case 'mobile-banner':
      return <MobileCreative {...props} readOnly={readOnly} />
    case 'brand-logo':
      return <BrandLogoCreative {...props} readOnly={readOnly} scope={scope} />
    case 'video':
      return <VideoCreative draft={props.draft} set={props.set} errors={props.errors} scope={scope} readOnly={readOnly} />
    case 'clickunder':
      return <ClickunderExplainer {...props} />
  }
}
