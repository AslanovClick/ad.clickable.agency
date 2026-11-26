'use client'

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Check } from 'lucide-react'
import { cx } from '@/components/ui/internal/cx'
import { prefersReducedMotion } from '@/components/ui/internal/motion'
import type { SectionId } from './useAdBlockDraft'
import styles from './SectionNav.module.css'

export type SectionState = 'idle' | 'valid' | 'error'

export interface SectionNavItem {
  id: SectionId
  label: string
  state: SectionState
}

export const sectionDomId = (id: SectionId) => `section-${id}`

/** Smoothly scrolls a section to the top (under the sticky bars) and moves focus to it. */
export function scrollToSection(id: SectionId) {
  const el = document.getElementById(sectionDomId(id))
  if (!el) return
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
}

/**
 * Scroll spy: the active section is the last one whose top has passed the sticky
 * offset (its scroll-margin-top); at the very bottom of the page, the last one.
 */
function useScrollSpy(ids: SectionId[]) {
  const [active, setActive] = useState<SectionId>(ids[0])
  const lockUntil = useRef(0)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      if (Date.now() < lockUntil.current) return
      const doc = document.documentElement
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
        setActive(ids[ids.length - 1])
        return
      }
      let current = ids[0]
      for (const id of ids) {
        const el = document.getElementById(sectionDomId(id))
        if (!el) continue
        const offset = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
        if (el.getBoundingClientRect().top - offset <= 24) current = id
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ids])

  /** Pin a section as active while a programmatic smooth scroll runs. */
  const pin = useCallback((id: SectionId) => {
    lockUntil.current = Date.now() + 900
    setActive(id)
  }, [])

  return { active, pin }
}

/**
 * Anchor navigation of the ad block form. A vertical sticky list next to the
 * cards on wide screens, a horizontal sticky pill bar on narrow ones (CSS).
 * Each item shows its number, a check mark when the section is valid, or "!"
 * when it has errors after a save attempt.
 */
export function SectionNav({ items }: { items: SectionNavItem[] }) {
  const t = useTranslations('form.nav')
  const ids = useRef(items.map((i) => i.id)).current
  const { active, pin } = useScrollSpy(ids)
  const listRef = useRef<HTMLOListElement>(null)

  // In the horizontal bar keep the active pill in view (without scrolling the page).
  useEffect(() => {
    const list = listRef.current
    if (!list || list.scrollWidth <= list.clientWidth) return
    const item = list.querySelector<HTMLElement>(`[data-section="${active}"]`)
    if (!item) return
    // Instant on purpose: a second smooth scroll would cancel the page's smooth scroll in Chrome.
    list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2
  }, [active])

  const onClick = (e: MouseEvent<HTMLAnchorElement>, id: SectionId) => {
    e.preventDefault()
    pin(id)
    scrollToSection(id)
  }

  return (
    <nav className={styles.nav} aria-label={t('label')}>
      <ol className={styles.list} ref={listRef}>
        {items.map((item, i) => {
          const isActive = item.id === active
          const stateText = item.state === 'valid' ? t('valid') : item.state === 'error' ? t('invalid') : null
          return (
            <li key={item.id} data-section={item.id}>
              <a
                href={`#${sectionDomId(item.id)}`}
                className={cx(styles.link, isActive && styles.active, item.state === 'error' && styles.hasError)}
                aria-current={isActive ? 'location' : undefined}
                onClick={(e) => onClick(e, item.id)}
              >
                <span className={cx(styles.badge, styles[item.state])} aria-hidden="true">
                  {item.state === 'valid' ? <Check strokeWidth={3} /> : item.state === 'error' ? '!' : i + 1}
                </span>
                <span className={styles.label}>{item.label}</span>
                {stateText && <span className={styles.srOnly}>({stateText})</span>}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
