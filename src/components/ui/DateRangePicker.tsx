'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import {
  addDays,
  addMonths,
  differenceInCalendarMonths,
  endOfMonth,
  getDay,
  getDaysInMonth,
  parseISO,
  startOfMonth,
  subMonths,
} from 'date-fns'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Locale } from '@/i18n/routing'
import { fmtDate } from '@/lib/format'
import { presetRange, toIsoDate, type PeriodPreset } from '@/lib/period'
import { Button } from './Button'
import { cx } from './internal/cx'
import { useFloating } from './internal/floating'
import { useLayer, useOutsidePointer } from './internal/layers'
import { usePresence } from './internal/motion'
import { Portal } from './internal/Portal'
import styles from './DateRangePicker.module.css'

export interface DateRangeValue {
  /** YYYY-MM-DD, inclusive */
  from: string
  /** YYYY-MM-DD, inclusive, never before `from` */
  to: string
  preset: PeriodPreset
}

export type RangePreset = Exclude<PeriodPreset, 'custom'>

export const RANGE_PRESETS: readonly RangePreset[] = [
  'today',
  'yesterday',
  'currentWeek',
  'lastWeek',
  'last30',
  'thisMonth',
  'lastMonth',
]

export interface DateRangePickerProps {
  /** `null` = no range chosen (only meaningful together with `clearLabel`). */
  value: DateRangeValue | null
  onChange: (value: DateRangeValue) => void
  /** Optional "no filter" option (e.g. "All time"): shown as the first preset and as the trigger text while `value` is null. */
  clearLabel?: string
  onClear?: () => void
  /** "Today" for presets and the calendar (pass getToday() from the store). */
  today: Date
  /** Presets shown on the left (default all, in period.ts order). */
  presets?: readonly RangePreset[]
  /** Allow picking days after `today` (default false). */
  allowFuture?: boolean
  align?: 'start' | 'end'
  size?: 'sm' | 'md'
  disabled?: boolean
  'aria-label'?: string
  className?: string
}

const INTL_TAG: Record<Locale, string> = { en: 'en-US', uk: 'uk-UA' }

function capitalize(s: string): string {
  return s.charAt(0).toLocaleUpperCase() + s.slice(1)
}

function minIso(a: string, b: string) {
  return a <= b ? a : b
}
function maxIso(a: string, b: string) {
  return a >= b ? a : b
}

/**
 * Pill trigger + popover: presets on the left (one click applies and closes),
 * two-month calendar on the right for a custom range (two clicks; a second
 * click before the first swaps them) confirmed with Apply. Weeks start on Monday.
 */
export function DateRangePicker({
  value: valueProp,
  onChange,
  clearLabel,
  onClear,
  today,
  presets = RANGE_PRESETS,
  allowFuture = false,
  align = 'start',
  size = 'md',
  disabled = false,
  'aria-label': ariaLabel,
  className,
}: DateRangePickerProps) {
  const t = useTranslations('common')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const tag = INTL_TAG[locale]
  const value: DateRangeValue = valueProp ?? { ...presetRange('last30', today), preset: 'custom' }
  const isCleared = valueProp === null
  const todayIso = toIsoDate(today)
  const uid = useId()
  const dialogId = `${uid}-dialog`

  const [open, setOpen] = useState(false)
  const { mounted, state } = usePresence(open, 160)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)

  const [draft, setDraft] = useState<{ from: string; to: string }>({ from: value.from, to: value.to })
  const [anchor, setAnchor] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const [view, setView] = useState<Date>(() => startOfMonth(subMonths(parseISO(value.to), 1)))
  const [focusDay, setFocusDay] = useState<string>(value.to)
  const kbdFocus = useRef(false)

  const { style, side } = useFloating(triggerRef, popRef, mounted, {
    placement: align === 'end' ? 'bottom-end' : 'bottom-start',
    offset: 8,
  })

  const openPicker = () => {
    if (disabled) return
    setDraft({ from: value.from, to: value.to })
    setAnchor(null)
    setHover(null)
    setTouched(false)
    setView(startOfMonth(subMonths(parseISO(value.to), 1)))
    setFocusDay(value.to)
    setOpen(true)
  }
  const close = () => setOpen(false)

  useLayer(open, {
    containerRef: popRef,
    onEscape: close,
    trapFocus: true,
    autoFocus: true,
    restoreFocus: true,
  })
  useOutsidePointer(open, [popRef, triggerRef], close)

  // Move DOM focus after keyboard navigation in the grid.
  useEffect(() => {
    if (!kbdFocus.current || !open) return
    kbdFocus.current = false
    popRef.current?.querySelector<HTMLElement>(`[data-date="${focusDay}"]`)?.focus()
  }, [focusDay, view, open])

  const fmt = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(tag, { month: 'long' }),
      year: new Intl.DateTimeFormat(tag, { year: 'numeric' }),
      weekday: new Intl.DateTimeFormat(tag, { weekday: 'short' }),
      full: new Intl.DateTimeFormat(tag, { dateStyle: 'full' }),
    }),
    [tag],
  )
  // 2024-01-01 is a Monday
  const weekdays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => fmt.weekday.format(new Date(2024, 0, 1 + i)).replace('.', '')),
    [fmt],
  )

  const applyPreset = (p: RangePreset) => {
    onChange({ ...presetRange(p, today), preset: p })
    close()
  }

  const pickDay = (iso: string) => {
    setTouched(true)
    setFocusDay(iso)
    if (anchor === null) {
      setAnchor(iso)
      setDraft({ from: iso, to: iso })
    } else {
      setDraft({ from: minIso(anchor, iso), to: maxIso(anchor, iso) })
      setAnchor(null)
      setHover(null)
    }
  }

  const apply = () => {
    onChange({ from: draft.from, to: draft.to, preset: 'custom' })
    close()
  }

  const maxIsoDate = allowFuture ? null : todayIso
  const maxView = allowFuture ? null : startOfMonth(subMonths(today, 1))
  const canNext = !maxView || view < maxView

  // Range to paint: pending selection follows the pointer.
  const paint =
    anchor !== null
      ? { from: minIso(anchor, hover ?? anchor), to: maxIso(anchor, hover ?? anchor) }
      : draft

  const onGridKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    let next: Date | null = null
    const cur = parseISO(focusDay)
    if (e.key in steps) next = addDays(cur, steps[e.key])
    else if (e.key === 'PageUp') next = subMonths(cur, 1)
    else if (e.key === 'PageDown') next = addMonths(cur, 1)
    if (!next) return
    e.preventDefault()
    let iso = toIsoDate(next)
    if (maxIsoDate && iso > maxIsoDate) iso = maxIsoDate
    const d = parseISO(iso)
    const diff = differenceInCalendarMonths(d, view)
    if (diff < 0) setView(startOfMonth(d))
    else if (diff > 1) setView(startOfMonth(subMonths(d, 1)))
    kbdFocus.current = true
    setFocusDay(iso)
    if (anchor !== null) setHover(iso)
  }

  const activePreset: PeriodPreset | null = touched ? 'custom' : isCleared ? null : value.preset
  const rangeText =
    value.from === value.to
      ? fmtDate(value.from, locale)
      : `${fmtDate(value.from, locale)} – ${fmtDate(value.to, locale)}`
  const draftText =
    anchor !== null
      ? t('pickEndDate')
      : draft.from === draft.to
        ? fmtDate(draft.from, locale)
        : `${fmtDate(draft.from, locale)} – ${fmtDate(draft.to, locale)}`

  const renderMonth = (monthStart: Date, idx: 0 | 1) => {
    const lead = (getDay(monthStart) + 6) % 7 // Monday-first offset
    const days = getDaysInMonth(monthStart)
    const title = `${capitalize(fmt.month.format(monthStart))} ${fmt.year.format(monthStart)}`
    const cells: Array<string | null> = [
      ...Array.from({ length: lead }, () => null),
      ...Array.from({ length: days }, (_, i) => toIsoDate(addDays(monthStart, i))),
    ]
    while (cells.length % 7 !== 0) cells.push(null)
    const monthEnd = toIsoDate(endOfMonth(monthStart))
    const monthFirst = toIsoDate(monthStart)
    const focusInMonth = focusDay >= monthFirst && focusDay <= monthEnd
    // Keep one day tabbable even when the focused day scrolled out of view.
    const viewFirst = toIsoDate(view)
    const viewLast = toIsoDate(endOfMonth(addMonths(view, 1)))
    const focusVisible = focusDay >= viewFirst && focusDay <= viewLast

    return (
      <div className={cx(styles.month, idx === 0 ? styles.monthFirst : styles.monthSecond)}>
        <div className={styles.monthHead}>
          <button
            type="button"
            className={cx(styles.nav, idx === 1 && styles.navMobileOnly)}
            aria-label={t('prevMonth')}
            onClick={() => setView((v) => subMonths(v, 1))}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <span className={styles.monthTitle} aria-live="polite">
            {title}
          </span>
          <button
            type="button"
            className={cx(styles.nav, idx === 0 && styles.navHidden)}
            aria-label={t('nextMonth')}
            onClick={() => setView((v) => addMonths(v, 1))}
            disabled={!canNext}
            tabIndex={idx === 0 ? -1 : undefined}
            aria-hidden={idx === 0 || undefined}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
        <div className={styles.weekdays} aria-hidden="true">
          {weekdays.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
        <div className={styles.grid} role="grid" aria-label={title} onKeyDown={onGridKeyDown}>
          {Array.from({ length: cells.length / 7 }, (_, row) => (
            <div key={row} role="row" className={styles.week}>
              {cells.slice(row * 7, row * 7 + 7).map((iso, col) => {
                if (!iso) return <span key={`e${col}`} role="gridcell" className={styles.cell} />
                const isDisabled = !!maxIsoDate && iso > maxIsoDate
                const inRange = iso >= paint.from && iso <= paint.to
                const isStart = iso === paint.from
                const isEnd = iso === paint.to
                const tabbable = focusVisible ? focusInMonth && iso === focusDay : idx === 0 && iso === monthFirst
                return (
                  <span
                    key={iso}
                    role="gridcell"
                    aria-selected={inRange}
                    className={cx(
                      styles.cell,
                      inRange && styles.inRange,
                      isStart && styles.rangeStart,
                      isEnd && styles.rangeEnd,
                    )}
                  >
                    <button
                      type="button"
                      data-date={iso}
                      tabIndex={tabbable ? 0 : -1}
                      disabled={isDisabled}
                      aria-label={fmt.full.format(parseISO(iso))}
                      aria-current={iso === todayIso ? 'date' : undefined}
                      className={cx(
                        styles.day,
                        (isStart || isEnd) && styles.endpoint,
                        iso === todayIso && styles.today,
                      )}
                      onClick={() => pickDay(iso)}
                      onMouseEnter={() => anchor !== null && setHover(iso)}
                      onFocus={() => setFocusDay(iso)}
                    >
                      {Number(iso.slice(8))}
                    </button>
                  </span>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={cx(styles.trigger, size === 'sm' && styles.sm, open && styles.triggerOpen, className)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={ariaLabel ? `${ariaLabel}: ${isCleared && clearLabel ? clearLabel : rangeText}` : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openPicker())}
      >
        <CalendarDays className={styles.triggerIcon} aria-hidden="true" />
        {isCleared && clearLabel ? (
          <span className={styles.triggerText}>
            <span className={styles.triggerPreset}>{clearLabel}</span>
          </span>
        ) : value.preset !== 'custom' ? (
          <span className={styles.triggerText}>
            <span className={styles.triggerPreset}>{t(`period.${value.preset}`)}</span>
            <span className={styles.triggerRange}>{rangeText}</span>
          </span>
        ) : (
          <span className={styles.triggerText}>
            <span className={styles.triggerPreset}>{rangeText}</span>
          </span>
        )}
        <ChevronDown className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true" />
      </button>

      {mounted && (
        <Portal>
          <div
            ref={popRef}
            id={dialogId}
            role="dialog"
            aria-label={ariaLabel ?? t('dateRange')}
            data-state={state}
            data-side={side}
            className={styles.pop}
            style={style}
          >
            <div className={styles.body}>
              <ul className={styles.presets}>
                {clearLabel && onClear && (
                  <li>
                    <button
                      type="button"
                      className={cx(styles.preset, isCleared && !touched && styles.presetActive)}
                      aria-pressed={isCleared && !touched}
                      onClick={() => {
                        onClear()
                        close()
                      }}
                    >
                      {clearLabel}
                    </button>
                  </li>
                )}
                {presets.map((p) => (
                  <li key={p}>
                    <button
                      type="button"
                      className={cx(styles.preset, activePreset === p && styles.presetActive)}
                      aria-pressed={activePreset === p}
                      onClick={() => applyPreset(p)}
                    >
                      {t(`period.${p}`)}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    className={cx(styles.preset, activePreset === 'custom' && styles.presetActive)}
                    aria-pressed={activePreset === 'custom'}
                    onClick={() => {
                      setTouched(true)
                      kbdFocus.current = true
                      setFocusDay(draft.to)
                    }}
                  >
                    {t('period.custom')}
                  </button>
                </li>
              </ul>
              <div className={styles.calendars}>
                {renderMonth(view, 0)}
                {renderMonth(addMonths(view, 1), 1)}
              </div>
            </div>
            <div className={styles.foot}>
              <span className={cx(styles.summary, anchor !== null && styles.summaryHint)}>{draftText}</span>
              <div className={styles.footActions}>
                <Button variant="ghost" size="sm" onClick={close}>
                  {t('cancel')}
                </Button>
                <Button variant="dark" size="sm" onClick={apply}>
                  {t('apply')}
                </Button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  )
}
