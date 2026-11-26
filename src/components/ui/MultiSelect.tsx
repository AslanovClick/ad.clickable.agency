'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Check, ChevronDown, X } from 'lucide-react'
import { useFieldControl } from './Field'
import { cx } from './internal/cx'
import { useFloating } from './internal/floating'
import { useOutsidePointer } from './internal/layers'
import { matchesQuery } from './internal/match'
import { Portal } from './internal/Portal'
import control from './internal/control.module.css'
import styles from './MultiSelect.module.css'

export interface MultiSelectOption<T extends string | number> {
  value: T
  label: string
  /** Muted text on the right of the option (e.g. format, GMT offset). */
  hint?: string
  /** Small colour dot before the label (any CSS colour, e.g. a format colour). */
  dot?: string
  disabled?: boolean
}

export interface MultiSelectProps<T extends string | number> {
  options: MultiSelectOption<T>[]
  /** Selected values, in selection order. In `single` mode 0–1 items. */
  value: T[]
  onChange: (value: T[]) => void
  /** Defaults to common.selectPlaceholder ("Select…"). */
  placeholder?: string
  /** Type to filter (word-prefix match). Default true; false keeps keyboard nav only. */
  searchable?: boolean
  /** Single choice: picking replaces the value and closes the list. */
  single?: boolean
  /** Chips shown before collapsing the rest into "+N" (default 3; Infinity = all). */
  maxChips?: number
  disabled?: boolean
  invalid?: boolean
  size?: 'sm' | 'md'
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  className?: string
}

/**
 * Combobox with chips. Keyboard: ↑↓ move, Enter toggles the active option,
 * Esc closes (then clears the search), Backspace on an empty search removes
 * the last chip. The list is portal'd so it is never clipped by modals.
 */
export function MultiSelect<T extends string | number>({
  options,
  value,
  onChange,
  placeholder,
  searchable = true,
  single = false,
  maxChips = 3,
  disabled = false,
  invalid: invalidProp,
  size = 'md',
  id: idProp,
  'aria-label': ariaLabel,
  'aria-describedby': describedByProp,
  className,
}: MultiSelectProps<T>) {
  const t = useTranslations('common')
  const { invalid, ...wiring } = useFieldControl({
    id: idProp,
    invalid: invalidProp,
    'aria-describedby': describedByProp,
  })
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const controlRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const uid = useId()
  const listId = `${uid}-list`
  const optionId = (i: number) => `${uid}-opt-${i}`

  const { style, side } = useFloating(controlRef, listRef, open, {
    placement: 'bottom-start',
    offset: 6,
    matchWidth: true,
  })

  const selected = useMemo(() => new Set<T>(value), [value])
  const byValue = useMemo(() => new Map(options.map((o) => [o.value, o])), [options])
  const filtered = useMemo(
    () => (searchable && query ? options.filter((o) => matchesQuery(`${o.label} ${o.hint ?? ''}`, query)) : options),
    [options, query, searchable],
  )

  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [active, open])

  const close = () => {
    setOpen(false)
    setQuery('')
  }
  useOutsidePointer(open, [controlRef, listRef], close)

  const firstEnabled = (list: MultiSelectOption<T>[]) => Math.max(0, list.findIndex((o) => !o.disabled))

  const openList = () => {
    if (disabled || open) return
    setOpen(true)
    const sel = single && value.length ? options.findIndex((o) => o.value === value[0]) : -1
    setActive(sel >= 0 ? sel : firstEnabled(options))
  }

  const toggle = (opt: MultiSelectOption<T>) => {
    if (opt.disabled) return
    if (single) {
      onChange(selected.has(opt.value) ? value : [opt.value])
      close()
      return
    }
    onChange(selected.has(opt.value) ? value.filter((v) => v !== opt.value) : [...value, opt.value])
    setQuery('')
  }

  const remove = (v: T) => onChange(value.filter((x) => x !== v))

  const move = (dir: 1 | -1) => {
    if (filtered.length === 0) return
    let i = active
    for (let n = 0; n < filtered.length; n++) {
      i = (i + dir + filtered.length) % filtered.length
      if (!filtered[i].disabled) break
    }
    setActive(i)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!open) openList()
        else move(1)
        break
      case 'ArrowUp':
        e.preventDefault()
        if (!open) openList()
        else move(-1)
        break
      case 'Enter': {
        if (!open) {
          e.preventDefault()
          openList()
          break
        }
        const opt = filtered[active]
        if (opt) {
          e.preventDefault()
          toggle(opt)
        }
        break
      }
      case 'Escape':
        if (open || query) {
          // Handled here: keep the surrounding Modal/Drawer open.
          e.preventDefault()
          e.stopPropagation()
          if (open) close()
          else setQuery('')
        }
        break
      case 'Backspace':
        if (query === '' && value.length > 0) {
          e.preventDefault()
          remove(value[value.length - 1])
        }
        break
      case 'Tab':
        if (open) close()
        break
      case ' ':
        if (!searchable) {
          e.preventDefault()
          if (!open) openList()
          else if (filtered[active]) toggle(filtered[active])
        }
        break
    }
  }

  const visibleChips = single ? [] : value.slice(0, maxChips)
  const hiddenCount = single ? 0 : Math.max(0, value.length - visibleChips.length)
  const singleLabel = single && value.length ? (byValue.get(value[0])?.label ?? String(value[0])) : null
  const showPlaceholder = value.length === 0

  return (
    <div
      ref={controlRef}
      className={cx(
        control.control,
        styles.control,
        size === 'sm' && control.sm,
        open && control.focused,
        invalid && control.invalid,
        disabled && control.disabled,
        className,
      )}
      onMouseDown={(e) => {
        if (disabled) return
        const onInput = e.target === inputRef.current
        if (!onInput) e.preventDefault()
        inputRef.current?.focus()
        if (!open) openList()
        else if (!onInput || !searchable) close()
      }}
    >
      <div className={styles.values}>
        {visibleChips.map((v) => {
          const opt = byValue.get(v)
          const label = opt?.label ?? String(v)
          return (
            <span key={String(v)} className={styles.chip}>
              {opt?.dot && <span className={styles.dot} style={{ background: opt.dot }} aria-hidden="true" />}
              <span className={styles.chipLabel}>{label}</span>
              <button
                type="button"
                tabIndex={-1}
                className={styles.chipRemove}
                aria-label={t('removeItem', { label })}
                disabled={disabled}
                onMouseDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  remove(v)
                }}
              >
                <X aria-hidden="true" />
              </button>
            </span>
          )
        })}
        {hiddenCount > 0 && <span className={styles.more}>+{hiddenCount}</span>}
        <span className={cx(styles.inputWrap, single && styles.inputWrapSingle)}>
          {singleLabel != null && !query && <span className={styles.singleValue}>{singleLabel}</span>}
          <input
            ref={inputRef}
            {...wiring}
            type="text"
            role="combobox"
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-autocomplete={searchable ? 'list' : 'none'}
            aria-activedescendant={open && filtered[active] ? optionId(active) : undefined}
            autoComplete="off"
            spellCheck={false}
            readOnly={!searchable}
            disabled={disabled}
            value={query}
            placeholder={showPlaceholder ? (placeholder ?? t('selectPlaceholder')) : ''}
            className={cx(control.input, styles.input, !searchable && styles.readOnly)}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
              if (!open) setOpen(true)
            }}
            onKeyDown={onKeyDown}
          />
        </span>
      </div>
      <span className={styles.actions}>
        {!single && value.length > 0 && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            className={styles.clear}
            aria-label={t('clear')}
            onMouseDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            onClick={(e) => {
              e.stopPropagation()
              onChange([])
            }}
          >
            <X aria-hidden="true" />
          </button>
        )}
        <ChevronDown className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true" />
      </span>

      {open && (
        <Portal>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-multiselectable={!single || undefined}
            aria-label={ariaLabel}
            data-side={side}
            className={styles.list}
            style={style}
            onMouseDown={(e) => {
              // The list is portal'd but still bubbles through React to the control, whose
              // mousedown handler would close it before the option's click fires.
              e.preventDefault()
              e.stopPropagation()
            }}
          >
            {filtered.length === 0 && <li className={styles.empty}>{t('noResults')}</li>}
            {filtered.map((o, i) => {
              const isSelected = selected.has(o.value)
              return (
                <li
                  key={String(o.value)}
                  id={optionId(i)}
                  role="option"
                  data-index={i}
                  aria-selected={isSelected}
                  aria-disabled={o.disabled || undefined}
                  className={cx(
                    styles.option,
                    i === active && styles.active,
                    isSelected && styles.selected,
                    o.disabled && styles.disabled,
                  )}
                  onMouseMove={() => {
                    if (i !== active && !o.disabled) setActive(i)
                  }}
                  onClick={() => toggle(o)}
                >
                  <span className={cx(styles.mark, single && styles.markSingle)} aria-hidden="true">
                    <Check strokeWidth={3} />
                  </span>
                  {o.dot && <span className={styles.dot} style={{ background: o.dot }} aria-hidden="true" />}
                  <span className={styles.optionLabel}>{o.label}</span>
                  {o.hint && <span className={styles.hint}>{o.hint}</span>}
                </li>
              )
            })}
          </ul>
        </Portal>
      )}
    </div>
  )
}
