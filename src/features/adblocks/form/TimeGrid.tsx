'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cx } from '@/components/ui/internal/cx'
import styles from './TimeGrid.module.css'

export const GRID_DAYS = 7
export const GRID_HOURS = 24

export type SchedulePreset = 'allTime' | 'weekdays' | 'business' | 'clear'
export const SCHEDULE_PRESET_IDS: SchedulePreset[] = ['allTime', 'weekdays', 'business', 'clear']

function buildGrid(on: (day: number, hour: number) => boolean): boolean[][] {
  return Array.from({ length: GRID_DAYS }, (_, d) => Array.from({ length: GRID_HOURS }, (_, h) => on(d, h)))
}

/**
 * Presets (rows Mon..Sun, columns 00..23):
 * All time = 168 h; Weekdays = Mon–Fri all day (120 h);
 * Business hours = Mon–Fri 09:00–18:00, i.e. hours 9..17 (45 h); Clear = 0 h.
 */
export const SCHEDULE_PRESETS: Record<SchedulePreset, () => boolean[][]> = {
  allTime: () => buildGrid(() => true),
  weekdays: () => buildGrid((d) => d < 5),
  business: () => buildGrid((d, h) => d < 5 && h >= 9 && h <= 17),
  clear: () => buildGrid(() => false),
}

export function countGridHours(grid: boolean[][]): number {
  return grid.reduce((sum, row) => sum + row.filter(Boolean).length, 0)
}

function sameGrid(a: boolean[][], b: boolean[][]): boolean {
  return a.every((row, d) => row.every((v, h) => v === b[d]?.[h]))
}

export function presetOf(grid: boolean[][]): SchedulePreset | null {
  return SCHEDULE_PRESET_IDS.find((id) => sameGrid(grid, SCHEDULE_PRESETS[id]())) ?? null
}

const HOURS = Array.from({ length: GRID_HOURS }, (_, h) => h)
const pad = (n: number) => String(n).padStart(2, '0')
const capitalize = (s: string) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s)

/** Weekday names Monday first, in the interface locale (2024-01-01 was a Monday). */
function useDayNames(): { short: string; long: string }[] {
  const locale = useLocale()
  return useMemo(() => {
    const tag = locale === 'uk' ? 'uk-UA' : 'en-US'
    const short = new Intl.DateTimeFormat(tag, { weekday: 'short' })
    const long = new Intl.DateTimeFormat(tag, { weekday: 'long' })
    return Array.from({ length: GRID_DAYS }, (_, i) => {
      const d = new Date(2024, 0, 1 + i)
      return { short: capitalize(short.format(d)), long: capitalize(long.format(d)) }
    })
  }, [locale])
}

interface Pos {
  r: number // -1 = hour header row
  c: number // -1 = day header column
}

export interface TimeGridProps {
  /** 7 rows (Mon..Sun) × 24 hours. */
  value: boolean[][]
  onChange: (grid: boolean[][]) => void
  disabled?: boolean
  className?: string
}

/**
 * Weekly hour grid with presets and an "N hours per week" total.
 * - Drag (mouse, touch or pen) paints with the opposite of the first cell's state.
 * - Clicking an hour or a day header toggles that column / row (all on → all off, else all on).
 * - Keyboard: arrows move focus (headers included), Home/End jump within the row,
 *   Space or Enter toggles the focused cell.
 */
export function TimeGrid({ value, onChange, disabled = false, className }: TimeGridProps) {
  const t = useTranslations('form.schedule')
  const days = useDayNames()
  const gridRef = useRef<HTMLDivElement>(null)
  const latest = useRef(value)
  const paint = useRef<{ value: boolean } | null>(null)
  const [focus, setFocus] = useState<Pos>({ r: 0, c: 0 })
  const [hover, setHover] = useState<Pos | null>(null)
  const [painting, setPainting] = useState(false)

  useLayoutEffect(() => {
    latest.current = value
  }, [value])

  const commit = useCallback(
    (next: boolean[][]) => {
      latest.current = next
      onChange(next)
    },
    [onChange],
  )

  const setCell = useCallback(
    (r: number, c: number, on: boolean) => {
      const g = latest.current
      if (g[r]?.[c] === on) return
      commit(g.map((row, d) => (d === r ? row.map((v, h) => (h === c ? on : v)) : row)))
    },
    [commit],
  )

  const toggleRow = (r: number) => {
    const g = latest.current
    const on = !g[r].every(Boolean)
    commit(g.map((row, d) => (d === r ? row.map(() => on) : row)))
  }

  const toggleCol = (c: number) => {
    const g = latest.current
    const on = !g.every((row) => row[c])
    commit(g.map((row) => row.map((v, h) => (h === c ? on : v))))
  }

  const endPaint = useCallback(() => {
    paint.current = null
    setPainting(false)
  }, [])

  useEffect(() => {
    if (!painting) return
    window.addEventListener('mouseup', endPaint)
    window.addEventListener('pointerup', endPaint)
    window.addEventListener('pointercancel', endPaint)
    window.addEventListener('blur', endPaint)
    return () => {
      window.removeEventListener('mouseup', endPaint)
      window.removeEventListener('pointerup', endPaint)
      window.removeEventListener('pointercancel', endPaint)
      window.removeEventListener('blur', endPaint)
    }
  }, [painting, endPaint])

  const startPaint = (r: number, c: number) => {
    const on = !latest.current[r][c]
    paint.current = { value: on }
    setPainting(true)
    setCell(r, c, on)
  }

  const focusAt = (p: Pos) => {
    setFocus(p)
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-pos="${p.r}:${p.c}"]`)
    el?.focus()
  }

  // Mouse: mousedown starts, mouseenter continues, mouseup anywhere ends.
  const onCellMouseDown = (e: MouseEvent, r: number, c: number) => {
    if (disabled || e.button !== 0) return
    e.preventDefault() // no text selection while dragging
    startPaint(r, c)
    focusAt({ r, c })
  }

  const onCellMouseEnter = (e: MouseEvent, r: number, c: number) => {
    setHover({ r, c })
    if (!paint.current) return
    // Button released outside the window: a real event reports no pressed buttons.
    if (e.nativeEvent.isTrusted && e.buttons === 0) {
      endPaint()
      return
    }
    setCell(r, c, paint.current.value)
  }

  // Touch / pen: the cell captures the pointer, so follow it with elementFromPoint.
  const onCellPointerDown = (e: PointerEvent, r: number, c: number) => {
    if (disabled || e.pointerType === 'mouse') return
    e.preventDefault() // also suppresses the compatibility mousedown
    startPaint(r, c)
    setFocus({ r, c })
  }

  const onGridPointerMove = (e: PointerEvent) => {
    if (!paint.current || e.pointerType === 'mouse') return
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cell]')
    if (!el || !gridRef.current?.contains(el)) return
    setCell(Number(el.dataset.r), Number(el.dataset.c), paint.current.value)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const { r, c } = focus
    let next: Pos | null = null
    switch (e.key) {
      case 'ArrowRight':
        next = { r, c: Math.min(GRID_HOURS - 1, c + 1) }
        break
      case 'ArrowLeft':
        next = { r, c: Math.max(r === -1 ? 0 : -1, c - 1) }
        break
      case 'ArrowDown':
        next = { r: Math.min(GRID_DAYS - 1, r + 1), c }
        break
      case 'ArrowUp':
        next = { r: Math.max(c === -1 ? 0 : -1, r - 1), c }
        break
      case 'Home':
        next = { r, c: r === -1 ? 0 : -1 }
        break
      case 'End':
        next = { r, c: GRID_HOURS - 1 }
        break
      case ' ':
      case 'Enter':
        // Header buttons toggle through their native click.
        if (r >= 0 && c >= 0) {
          e.preventDefault()
          if (!disabled) setCell(r, c, !latest.current[r][c])
        }
        return
      default:
        return
    }
    e.preventDefault()
    if (next.r !== r || next.c !== c) focusAt(next)
  }

  const total = countGridHours(value)
  const active = presetOf(value)
  const tabIndex = (r: number, c: number) => (focus.r === r && focus.c === c ? 0 : -1)

  return (
    <div className={cx(styles.root, disabled && styles.disabled, className)}>
      <div className={styles.toolbar}>
        <div className={styles.presets} role="group" aria-label={t('presets')}>
          {SCHEDULE_PRESET_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={styles.preset}
              aria-pressed={active === id}
              disabled={disabled}
              onClick={() => commit(SCHEDULE_PRESETS[id]())}
            >
              {t(`preset.${id}`)}
              {id === 'business' && <span className={styles.presetHint}>{t('preset.businessHint')}</span>}
            </button>
          ))}
        </div>
        <p className={cx(styles.total, total === 0 && styles.totalZero)} aria-live="polite" data-testid="schedule-total">
          {t('hoursPerWeek', { count: total })}
        </p>
      </div>

      <div className={styles.scroller}>
        <div
          ref={gridRef}
          role="grid"
          aria-label={t('gridLabel')}
          aria-readonly={disabled || undefined}
          aria-rowcount={GRID_DAYS + 1}
          aria-colcount={GRID_HOURS + 1}
          className={cx(styles.grid, painting && styles.painting)}
          onKeyDown={onKeyDown}
          onPointerMove={onGridPointerMove}
          onMouseLeave={() => setHover(null)}
        >
          <div role="row" className={styles.row}>
            <div role="presentation" className={styles.corner} />
            {HOURS.map((h) => (
              <div
                key={h}
                role="columnheader"
                className={cx(styles.colHead, hover?.c === h && styles.headHot, h % 6 === 0 && styles.major)}
              >
                <button
                  type="button"
                  data-pos={`-1:${h}`}
                  tabIndex={tabIndex(-1, h)}
                  disabled={disabled}
                  aria-label={t('toggleHour', { hour: `${pad(h)}:00` })}
                  onFocus={() => setFocus({ r: -1, c: h })}
                  onClick={() => toggleCol(h)}
                >
                  {pad(h)}
                </button>
              </div>
            ))}
          </div>
          {days.map((day, r) => (
            <div key={r} role="row" className={styles.row}>
              <div role="rowheader" className={cx(styles.rowHead, hover?.r === r && styles.headHot)}>
                <button
                  type="button"
                  data-pos={`${r}:-1`}
                  tabIndex={tabIndex(r, -1)}
                  disabled={disabled}
                  aria-label={t('toggleDay', { day: day.long })}
                  onFocus={() => setFocus({ r, c: -1 })}
                  onClick={() => toggleRow(r)}
                >
                  {day.short}
                </button>
              </div>
              {HOURS.map((h) => {
                const on = !!value[r]?.[h]
                return (
                  <div
                    key={h}
                    role="gridcell"
                    data-cell=""
                    data-r={r}
                    data-c={h}
                    data-pos={`${r}:${h}`}
                    data-on={on || undefined}
                    aria-selected={on}
                    aria-disabled={disabled || undefined}
                    aria-label={`${day.long}, ${pad(h)}:00–${pad(h + 1 === 24 ? 0 : h + 1)}:00`}
                    tabIndex={tabIndex(r, h)}
                    className={cx(styles.cell, (hover?.r === r || hover?.c === h) && styles.cross)}
                    onMouseDown={(e) => onCellMouseDown(e, r, h)}
                    onMouseEnter={(e) => onCellMouseEnter(e, r, h)}
                    onMouseUp={endPaint}
                    onPointerDown={(e) => onCellPointerDown(e, r, h)}
                    onFocus={() => setFocus({ r, c: h })}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.legend}>
        <span className={styles.key}>
          <span className={styles.swatch} data-on="" aria-hidden="true" />
          {t('legendOn')}
        </span>
        <span className={styles.key}>
          <span className={styles.swatch} aria-hidden="true" />
          {t('legendOff')}
        </span>
        <span className={styles.hint}>{t('gridHint')}</span>
      </div>
    </div>
  )
}
