'use client'

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Archive, Ban, CircleExclamationPoint, Hourglass } from 'lucide-react'
import { Link, useRouter } from '@/i18n/navigation'
import { PageHeader } from '@/components/shell/PageHeader'
import { Button, ConfirmDialog, StatusBadge, buttonClassName, useToast } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import { FORMATS } from '@/lib/data/formats'
import { useDemo, useDemoHydrated } from '@/lib/data/store'
import type { AdBlock, AdBlockStatus, FormatKey } from '@/lib/data/types'
import { FormSkeleton } from '../../shared/FormSkeleton'
import { NotFoundCard } from '../../shared/NotFoundCard'
import { parseId } from '../../shared/parseId'
import { useRejectReason } from '../../shared/seedText'
import { BasicsSection } from './BasicsSection'
import { CreativeSection } from './creative/CreativeSection'
import { PreviewPanel } from './creative/PreviewPanel'
import { LimitsSection } from './LimitsSection'
import { PricingSection } from './PricingSection'
import { FormReadOnlyContext } from './readOnly'
import { ScheduleSection } from './ScheduleSection'
import { SectionNav, scrollToSection, sectionDomId, type SectionNavItem } from './SectionNav'
import { SummaryPanel } from './SummaryPanel'
import { TargetingSection } from './TargetingSection'
import {
  SECTION_IDS,
  draftToInput,
  sectionOfError,
  useAdBlockDraft,
  type AdBlockDraftSetter,
  type AdBlockSectionProps,
  type DraftErrors,
  type SectionId,
} from './useAdBlockDraft'
import styles from './AdBlockForm.module.css'

const listHref = (format: FormatKey) => `/advertiser/${format}/list/`

/** Statuses whose blocks open read-only. */
const READ_ONLY: AdBlockStatus[] = ['ARCHIVE', 'REVIEW']

const SECTION_BODY: Record<SectionId, (p: AdBlockSectionProps) => ReactNode> = {
  basics: BasicsSection,
  creative: CreativeSection,
  pricing: PricingSection,
  targeting: TargetingSection,
  limits: LimitsSection,
  schedule: ScheduleSection,
}

type Layout = 'wide' | 'split' | 'stacked'

/**
 * wide: nav | cards | side column. split (1280px+ but a narrow content area):
 * pill bar on top, cards | side column. stacked (≤1279px): pill bar, cards,
 * side column below.
 */
function useFormLayout(ref: RefObject<HTMLElement | null>): Layout {
  const [layout, setLayout] = useState<Layout>('wide')
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const next: Layout = window.innerWidth <= 1279 ? 'stacked' : el.clientWidth >= 1040 ? 'wide' : 'split'
      setLayout((prev) => (prev === next ? prev : next))
    }
    measure()
    window.addEventListener('resize', measure)
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(el)
    return () => {
      window.removeEventListener('resize', measure)
      ro?.disconnect()
    }
  }, [ref])
  return layout
}

function sectionsWithErrors(errors: DraftErrors): Set<SectionId> {
  const out = new Set<SectionId>()
  for (const [k, e] of Object.entries(errors)) if (e) out.add(sectionOfError(k))
  return out
}

function StatusNotice({ block }: { block: AdBlock }) {
  const t = useTranslations('adblocks.banner')
  const reasonOf = useRejectReason()
  const status = block.status
  const reason = status === 'REJECT' ? reasonOf(block) : undefined
  if (status !== 'REJECT' && status !== 'ARCHIVE' && status !== 'REVIEW') return null
  const Icon = status === 'REJECT' ? Ban : status === 'ARCHIVE' ? Archive : Hourglass
  return (
    <div className={cx(styles.notice, styles[`notice${status}`])} role="note">
      <span className={styles.noticeIcon} aria-hidden="true">
        <Icon />
      </span>
      <div className={styles.noticeText}>
        <p className={styles.noticeTitle}>{t(`${status}.title`)}</p>
        {reason && (
          <p className={styles.noticeReason}>
            <span>{t('reason')}:</span> {reason}
          </p>
        )}
        <p className={styles.noticeHint}>{t(`${status}.text`)}</p>
      </div>
    </div>
  )
}

interface FormViewProps {
  format: FormatKey
  /** Edit mode: the block being edited (live from the store). */
  block?: AdBlock
  /** Add mode: `?campaign=` prefill. */
  campaignId?: number
}

/** The add / edit ad block form (mount after the store is hydrated). */
export function AdBlockFormView({ format, block, campaignId }: FormViewProps) {
  const t = useTranslations('adblocks')
  const tf = useTranslations('form')
  const tn = useTranslations('form.nav')
  const tfm = useTranslations('formats')
  const tc = useTranslations('common')
  const router = useRouter()
  const toast = useToast()
  const saveAdBlock = useDemo((s) => s.saveAdBlock)
  const { draft, set, errors, issues, submitted, validate, dirty } = useAdBlockDraft(format, block?.id, campaignId)

  const readOnly = !!block && READ_ONLY.includes(block.status)
  const wrapRef = useRef<HTMLDivElement>(null)
  const layout = useFormLayout(wrapRef)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [focusRequest, setFocusRequest] = useState(0)
  const saved = useRef(false)

  // Read-only forms never change the draft.
  const safeSet: AdBlockDraftSetter = readOnly ? () => {} : set
  const sectionProps: AdBlockSectionProps = { format, draft, set: safeSet, errors }

  const liveBad = sectionsWithErrors(issues)
  const navItems: SectionNavItem[] = SECTION_IDS.map((id) => ({
    id,
    label: tn(id),
    state: liveBad.has(id) ? (submitted ? 'error' : 'idle') : 'valid',
  }))
  const shownBad = sectionsWithErrors(errors)

  // Warn before leaving the page (reload, closing the tab) with unsaved changes.
  useEffect(() => {
    if (!dirty || readOnly) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saved.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty, readOnly])

  // After a failed save: scroll to the first section with errors and focus its first invalid control.
  useEffect(() => {
    if (focusRequest === 0) return
    const first = SECTION_IDS.find((id) => liveBad.has(id))
    if (!first) return
    // Let LimitsTabs switch to the failing tab before looking for the control.
    const timer = window.setTimeout(() => {
      scrollToSection(first)
      const section = document.getElementById(sectionDomId(first))
      section?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus({ preventScroll: true })
    }, 60)
    return () => window.clearTimeout(timer)
    // Only on a new request, not on every edit (liveBad is read at request time).
  }, [focusRequest])

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (readOnly) return
    if (!validate()) {
      setFocusRequest((n) => n + 1)
      return
    }
    const resubmits = !block || block.status === 'REJECT'
    saveAdBlock(draftToInput(draft, block?.id))
    saved.current = true
    toast.show({ kind: 'success', text: resubmits ? t('toast.sentToReview') : t('toast.saved') })
    router.push(listHref(format))
  }

  const onCancel = () => {
    if (dirty && !readOnly) setConfirmCancel(true)
    else router.push(listHref(format))
  }

  const hint = readOnly
    ? tf('readOnlyHint')
    : !block
      ? tf('saveHint')
      : block.status === 'REJECT'
        ? tf('saveHintReject')
        : tf('saveHintEdit')

  const style = { '--format-color': FORMATS[format].color } as CSSProperties

  return (
    <FormReadOnlyContext.Provider value={readOnly}>
      <PageHeader
        eyebrow={tfm(format)}
        eyebrowDotColor={FORMATS[format].color}
        title={block ? t('editTitle') : t('addTitle')}
        description={block ? `#${block.id} · ${block.title}` : undefined}
        actions={block ? <StatusBadge status={block.status} size="md" /> : undefined}
      />
      <div ref={wrapRef} className={styles.wrap} data-layout={layout} style={style}>
        <div className={styles.navCol}>
          <SectionNav items={navItems} />
        </div>

        <form className={styles.main} onSubmit={onSubmit} noValidate aria-label={block ? t('editTitle') : t('addTitle')}>
          {block && <StatusNotice block={block} />}

          {SECTION_IDS.map((id, i) => {
            const Body = SECTION_BODY[id]
            const description =
              id === 'creative' ? tf(`creativeText.${format}`) : tf(`sectionText.${id}`)
            const headingId = `${sectionDomId(id)}-title`
            return (
              <section
                key={id}
                id={sectionDomId(id)}
                tabIndex={-1}
                aria-labelledby={headingId}
                className={cx(styles.section, shownBad.has(id) && styles.sectionInvalid)}
              >
                <header className={styles.sectionHeader}>
                  <span className={styles.sectionNum} aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className={styles.sectionHeadings}>
                    <h2 id={headingId} className={styles.sectionTitle}>
                      {tn(id)}
                    </h2>
                    <p className={styles.sectionText}>{description}</p>
                  </div>
                </header>
                <div className={styles.sectionBody}>
                  <Body {...sectionProps} />
                </div>
              </section>
            )
          })}

          <div className={styles.footer}>
            <p className={cx(styles.footerHint, shownBad.size > 0 && styles.footerError)} aria-live="polite">
              {shownBad.size > 0 && <CircleExclamationPoint aria-hidden="true" />}
              <span>{shownBad.size > 0 ? tf('issues', { count: shownBad.size }) : hint}</span>
            </p>
            <div className={styles.footerActions}>
              {readOnly ? (
                <Link href={listHref(format)} className={buttonClassName({ variant: 'dark' })}>
                  {tc('backToList')}
                </Link>
              ) : (
                <>
                  <Button type="button" variant="secondary" onClick={onCancel}>
                    {tc('cancel')}
                  </Button>
                  <Button type="submit" variant="dark">
                    {tf('save')}
                  </Button>
                </>
              )}
            </div>
          </div>
        </form>

        <aside className={styles.aside} aria-label={tf('summary.title')}>
          <PreviewPanel {...sectionProps} />
          <SummaryPanel format={format} draft={draft} />
        </aside>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title={tf('discard.title')}
        text={tf('discard.text')}
        confirmLabel={tf('discard.confirm')}
        cancelLabel={tf('discard.keep')}
        danger
        onConfirm={() => {
          setConfirmCancel(false)
          saved.current = true
          router.push(listHref(format))
        }}
        onCancel={() => setConfirmCancel(false)}
      />
    </FormReadOnlyContext.Provider>
  )
}

/** `/[locale]/advertiser/{format}/add/?campaign=` */
export function AdBlockAddPage({ format }: { format: FormatKey }) {
  const hydrated = useDemoHydrated()
  const params = useSearchParams()
  const campaignId = parseId(params.get('campaign')) ?? undefined
  if (!hydrated) return <FormSkeleton layout="split" />
  return <AdBlockFormView key={`add-${campaignId ?? ''}`} format={format} campaignId={campaignId} />
}

/** `/[locale]/advertiser/{format}/edit/?id=`; unknown id or another format → not found. */
export function AdBlockEditPage({ format }: { format: FormatKey }) {
  const t = useTranslations('adblocks')
  const tfm = useTranslations('formats')
  const hydrated = useDemoHydrated()
  const params = useSearchParams()
  const id = parseId(params.get('id'))
  const block = useDemo((s) => (id === null ? undefined : s.adBlocks.find((b) => b.id === id)))
  if (!hydrated) return <FormSkeleton layout="split" />
  if (!block || block.format !== format) {
    return (
      <NotFoundCard
        eyebrow={tfm(format)}
        eyebrowDotColor={FORMATS[format].color}
        title={t('editTitle')}
        heading={t('notFound')}
        text={t('notFoundText')}
        backHref={listHref(format)}
      />
    )
  }
  return <AdBlockFormView key={block.id} format={format} block={block} />
}
