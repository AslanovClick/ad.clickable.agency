'use client'

import { useCallback, useMemo, useState } from 'react'
import { FORMATS } from '@/lib/data/formats'
import { useDemo } from '@/lib/data/store'
import type { AdBlock, Campaign, FormatKey, Schedule } from '@/lib/data/types'
import { parseNumber, validateDateOrder, validateUrl, type FieldError } from '@/lib/validation'
import {
  limitsToStrings,
  parseLimits,
  validateLimits,
  type LimitsValue,
} from '@/features/campaigns/LimitsTabs'

/** Form sections in page order (anchors are `section-{id}`). */
export type SectionId = 'basics' | 'creative' | 'pricing' | 'targeting' | 'limits' | 'schedule'
export const SECTION_IDS: SectionId[] = ['basics', 'creative', 'pricing', 'targeting', 'limits', 'schedule']

/**
 * Editable copy of an ad block: everything except id / createdAt / status
 * (and the moderation fields), with raw strings for the numeric inputs so
 * "1,5" or "-5" reach validation. `campaignId` is null until chosen.
 */
export interface AdBlockDraft
  extends Omit<
    AdBlock,
    | 'id'
    | 'createdAt'
    | 'status'
    | 'reviewUntil'
    | 'rejectReason'
    | 'rejectReasonI18n'
    | 'campaignId'
    | 'price'
    | 'limits'
  > {
  campaignId: number | null
  priceRaw: string
  limitsRaw: LimitsValue
}

/**
 * Error keys: top-level draft keys ('title', 'campaignId', 'clickUrl', 'price', 'devices',
 * 'mobileFormat', 'promo', …) or dotted paths for nested fields ('limits.dailyClicks',
 * 'schedule.finishAt'). The part before the first dot decides the section (see ERROR_SECTION).
 */
export type DraftErrors = Partial<Record<string, FieldError>>

/** `set('title', 'x')` or `set('targeting', (t) => ({ ...t, geo }))`. */
export type AdBlockDraftSetter = <K extends keyof AdBlockDraft>(
  key: K,
  value: AdBlockDraft[K] | ((prev: AdBlockDraft[K]) => AdBlockDraft[K]),
) => void

/** Props of every section body (and the Task 13 slots). */
export interface AdBlockSectionProps {
  format: FormatKey
  draft: AdBlockDraft
  set: AdBlockDraftSetter
  errors: DraftErrors
}

/** Which section an error key belongs to (first path segment). */
export const ERROR_SECTION: Record<string, SectionId> = {
  title: 'basics',
  campaignId: 'basics',
  clickUrl: 'basics',
  mobileFormat: 'creative',
  promo: 'creative',
  workType: 'pricing',
  price: 'pricing',
  geo: 'targeting',
  devices: 'targeting',
  os: 'targeting',
  browsers: 'targeting',
  categories: 'targeting',
  limits: 'limits',
  schedule: 'schedule',
}

export function sectionOfError(key: string): SectionId {
  return ERROR_SECTION[key.split('.')[0]] ?? 'basics'
}

const ZERO_LIMITS = {
  dailyClicks: 0,
  totalClicks: 0,
  dailyShows: 0,
  totalShows: 0,
  dailyMoney: 0,
  totalMoney: 0,
}

export function fullSchedule(): Schedule {
  return {
    grid: Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => true)),
    useUserTimeZone: false,
    startAt: null,
    finishAt: null,
  }
}

/**
 * Empty form: first work type of the format, all of its devices, everything else
 * "All" ([]), limits 0, the whole week in the schedule, no creative yet.
 */
export function defaultDraft(format: FormatKey, campaignId?: number): AdBlockDraft {
  const meta = FORMATS[format]
  return {
    format,
    title: '',
    campaignId: campaignId ?? null,
    clickUrl: '',
    mobileFormat: undefined,
    promo: null,
    workType: meta.workTypes[0],
    priceRaw: '',
    targeting: { geo: [], devices: [...meta.devices], os: [], browsers: [], categories: [] },
    limitsRaw: limitsToStrings(ZERO_LIMITS),
    schedule: fullSchedule(),
  }
}

export function blockToDraft(b: AdBlock): AdBlockDraft {
  const {
    id: _id,
    createdAt: _createdAt,
    status: _status,
    reviewUntil: _reviewUntil,
    rejectReason: _rejectReason,
    rejectReasonI18n: _rejectReasonI18n,
    price,
    limits,
    ...rest
  } = b
  void _id
  void _createdAt
  void _status
  void _reviewUntil
  void _rejectReason
  void _rejectReasonI18n
  return { ...rest, priceRaw: String(price), limitsRaw: limitsToStrings(limits) }
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Price: required, a number, at least $0.01 after rounding to cents. */
export function validatePrice(raw: string): FieldError | null {
  if (raw.trim() === '') return 'required'
  const n = parseNumber(raw)
  if (n === null) return 'number'
  if (round2(n) < 0.01) return 'min'
  return null
}

/** All problems of a draft (live, independent of whether Save was pressed). */
export function validateDraft(format: FormatKey, d: AdBlockDraft, campaigns: Campaign[]): DraftErrors {
  const meta = FORMATS[format]
  const errors: DraftErrors = {}
  if (d.title.trim() === '') errors.title = 'required'
  if (d.campaignId === null || !campaigns.some((c) => c.id === d.campaignId)) errors.campaignId = 'required'
  const url = validateUrl(d.clickUrl)
  if (url) errors.clickUrl = url
  if (!meta.workTypes.includes(d.workType)) errors.workType = 'required'
  const price = validatePrice(d.priceRaw)
  if (price) errors.price = price
  // Creative: mobile needs a format and a sticker; brand logo a promo; video an uploaded file.
  if (format === 'mobile-banner') {
    if (!d.mobileFormat) errors.mobileFormat = 'required'
    if (d.promo?.kind !== 'mobile') errors.promo = 'required'
  } else if (format === 'brand-logo') {
    if (d.promo?.kind !== 'brand-logo') errors.promo = 'required'
  } else if (format === 'video') {
    if (d.promo?.kind !== 'video' || !d.promo.fileName) errors.promo = 'required'
  }
  if (d.targeting.devices.length === 0) errors.devices = 'required'
  const limits = validateLimits(d.limitsRaw, meta.limitTabs)
  for (const [k, e] of Object.entries(limits)) errors[`limits.${k}`] = e
  const order = validateDateOrder(d.schedule.startAt, d.schedule.finishAt)
  if (order) errors['schedule.finishAt'] = order
  return errors
}

/** The store input for saveAdBlock (call only for a valid draft). */
export function draftToInput(
  d: AdBlockDraft,
  id?: number,
): Omit<AdBlock, 'id' | 'createdAt' | 'status'> & { id?: number } {
  const { campaignId, priceRaw, limitsRaw, ...rest } = d
  return {
    ...rest,
    title: rest.title.trim(),
    clickUrl: rest.clickUrl.trim(),
    campaignId: campaignId ?? 0,
    price: round2(parseNumber(priceRaw) ?? 0),
    limits: parseLimits(limitsRaw),
    id,
  }
}

const NO_ERRORS: DraftErrors = Object.freeze({}) as DraftErrors

export interface AdBlockDraftApi {
  draft: AdBlockDraft
  set: AdBlockDraftSetter
  /** Errors to show: empty until validate() was called, then live. */
  errors: DraftErrors
  /** Live errors, always computed (section check marks). */
  issues: DraftErrors
  /** validate() has been called at least once. */
  submitted: boolean
  /** Marks the form as submitted; true when there are no errors. */
  validate: () => boolean
  /** The draft differs from what the form was opened with. */
  dirty: boolean
}

/**
 * Draft state of the ad block form. With `id`, starts from that block (when it
 * exists and has this format); otherwise from defaultDraft, with `campaignId`
 * prefilled when that campaign exists. Reads the store once on mount, so mount
 * it after the store is hydrated (and key it by id).
 */
export function useAdBlockDraft(format: FormatKey, id?: number, campaignId?: number): AdBlockDraftApi {
  const [initial] = useState<AdBlockDraft>(() => {
    const s = useDemo.getState()
    if (id != null) {
      const b = s.adBlocks.find((x) => x.id === id && x.format === format)
      if (b) return blockToDraft(b)
    }
    const known = campaignId != null && s.campaigns.some((c) => c.id === campaignId)
    return defaultDraft(format, known ? campaignId : undefined)
  })
  const [draft, setDraft] = useState<AdBlockDraft>(initial)
  const [submitted, setSubmitted] = useState(false)
  const campaigns = useDemo((s) => s.campaigns)

  const issues = useMemo(() => validateDraft(format, draft, campaigns), [format, draft, campaigns])

  const set = useCallback<AdBlockDraftSetter>((key, value) => {
    setDraft((d) => {
      const next =
        typeof value === 'function'
          ? (value as (prev: AdBlockDraft[typeof key]) => AdBlockDraft[typeof key])(d[key])
          : value
      return next === d[key] ? d : { ...d, [key]: next }
    })
  }, [])

  const validate = useCallback(() => {
    setSubmitted(true)
    return Object.keys(issues).length === 0
  }, [issues])

  // Keys that were never set keep their reference, so only changed keys are serialised.
  const dirty = useMemo(
    () =>
      (Object.keys(draft) as (keyof AdBlockDraft)[]).some(
        (k) => draft[k] !== initial[k] && JSON.stringify(draft[k]) !== JSON.stringify(initial[k]),
      ),
    [draft, initial],
  )

  return { draft, set, errors: submitted ? issues : NO_ERRORS, issues, submitted, validate, dirty }
}
