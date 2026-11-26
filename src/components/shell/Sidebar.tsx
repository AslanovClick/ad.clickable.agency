'use client'

import { useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown, X } from 'lucide-react'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { useDemo, useDemoHydrated } from '@/lib/data/store'
import { IconButton, Menu, Skeleton, Tooltip } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import { NAV, findActiveNav, isHrefActive, type NavItem } from './nav'
import { useShellMode } from './useShellMode'
import { Logo } from './Logo'
import { LocaleSwitch } from './LocaleSwitch'
import styles from './Sidebar.module.css'

export interface SidebarProps {
  /** 'aside': sticky column (264px, rail ≤1279px, hidden ≤767px). 'drawer': content of the mobile drawer. */
  variant?: 'aside' | 'drawer'
  /** Called after a navigation link is clicked (closes the drawer). */
  onNavigate?: () => void
  /** Drawer close button. */
  onClose?: () => void
}

function useUnreadBadge(): ReactNode {
  const hydrated = useDemoHydrated()
  const unread = useDemo((s) => s.messages.reduce((n, m) => (m.read ? n : n + 1), 0))
  if (!hydrated) return <Skeleton width={22} height={18} radius={999} className={styles.badgeSkeleton} />
  if (unread === 0) return null
  return <span className={styles.badge}>{unread}</span>
}

export function Sidebar({ variant = 'aside', onNavigate, onClose }: SidebarProps) {
  const t = useTranslations('nav')
  const ts = useTranslations('shell')
  const tc = useTranslations('common')
  const pathname = usePathname()
  const router = useRouter()
  const mode = useShellMode()
  const rail = variant === 'aside' && mode === 'rail'
  const unreadBadge = useUnreadBadge()

  const active = findActiveNav(pathname)
  const activeGroupId = active?.group?.id

  // Groups the user opened or closed by hand; the group of the current page opens itself.
  const [manual, setManual] = useState<Record<string, boolean>>({})
  const [seenGroup, setSeenGroup] = useState(activeGroupId)
  if (seenGroup !== activeGroupId) {
    setSeenGroup(activeGroupId)
    if (activeGroupId) setManual((m) => ({ ...m, [activeGroupId]: true }))
  }
  const isOpen = (g: NavItem) => manual[g.id] ?? g.id === activeGroupId

  const renderLeaf = (item: NavItem, child: boolean) => {
    const label = t(item.labelKey)
    const on = item.href ? isHrefActive(item.href, pathname) : false
    const Icon = item.icon
    const link = (
      <Link
        href={item.href ?? '/'}
        className={cx(styles.item, child && styles.child, on && styles.active)}
        aria-current={on ? 'page' : undefined}
        onClick={onNavigate}
      >
        {!child && <Icon className={styles.icon} aria-hidden="true" strokeWidth={1.75} />}
        <span className={styles.label}>{label}</span>
        {item.badge === 'unread' && unreadBadge}
        {on && <span className={styles.dot} aria-hidden="true" />}
      </Link>
    )
    return (
      <li key={item.id}>
        {rail ? (
          <Tooltip content={label} side="right">
            {link}
          </Tooltip>
        ) : (
          link
        )}
      </li>
    )
  }

  const renderGroup = (group: NavItem) => {
    const label = t(group.labelKey)
    const Icon = group.icon
    const hasActive = group.id === activeGroupId
    const children = group.children ?? []

    if (rail) {
      return (
        <li key={group.id}>
          <Menu
            align="start"
            minWidth={220}
            header={<span className={styles.flyoutTitle}>{label}</span>}
            items={children.map((c) => ({
              key: c.id,
              label: t(c.labelKey),
              icon: <c.icon />,
              hint: c.href && isHrefActive(c.href, pathname) ? <span className={styles.menuDot} /> : undefined,
              onSelect: () => router.push(c.href ?? '/'),
            }))}
            trigger={(p) => (
              <Tooltip content={label} side="right">
                <button
                  {...p}
                  type="button"
                  className={cx(styles.item, hasActive && styles.active)}
                  aria-label={label}
                >
                  <Icon className={styles.icon} aria-hidden="true" strokeWidth={1.75} />
                  <span className={styles.label}>{label}</span>
                  {hasActive && <span className={styles.dot} aria-hidden="true" />}
                </button>
              </Tooltip>
            )}
          />
        </li>
      )
    }

    const open = isOpen(group)
    const listId = `nav-${variant}-${group.id}`
    return (
      <li key={group.id}>
        <button
          type="button"
          className={cx(styles.item, styles.group, hasActive && styles.groupActive)}
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setManual((m) => ({ ...m, [group.id]: !open }))}
        >
          <Icon className={styles.icon} aria-hidden="true" strokeWidth={1.75} />
          <span className={styles.label}>{label}</span>
          <ChevronDown className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true" />
        </button>
        {open && (
          <ul id={listId} className={styles.children}>
            {children.map((c) => renderLeaf(c, true))}
          </ul>
        )}
      </li>
    )
  }

  return (
    <div className={cx(styles.sidebar, variant === 'drawer' ? styles.drawer : styles.aside)}>
      <div className={styles.brand}>
        <Link href="/advertiser/home/" className={styles.logoLink} aria-label={tc('appName')} onClick={onNavigate}>
          <Logo className={styles.logoFull} />
          {variant === 'aside' && <Logo icon className={styles.logoIcon} />}
        </Link>
        {variant === 'drawer' && onClose && (
          <IconButton icon={<X />} label={ts('closeMenu')} onClick={onClose} />
        )}
      </div>
      <nav className={styles.nav} aria-label={ts('mainNav')}>
        <ul className={styles.list}>
          {NAV.map((item) => (item.children ? renderGroup(item) : renderLeaf(item, false)))}
        </ul>
      </nav>
      {variant === 'drawer' && (
        <div className={styles.drawerFooter}>
          <span className={styles.footerLabel}>{tc('language')}</span>
          <LocaleSwitch />
        </div>
      )}
    </div>
  )
}
