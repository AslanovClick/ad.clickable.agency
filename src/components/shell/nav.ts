import {
  ChartColumn,
  Clapperboard,
  LayoutDashboard,
  Layers,
  Mail,
  Megaphone,
  MousePointerClick,
  BadgeCheck,
  SlidersHorizontal,
  Sigma,
  Smartphone,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { routing } from '@/i18n/routing'

export interface NavItem {
  id: string
  /** Key in the `nav` messages namespace. */
  labelKey: string
  /** Locale-less path with a trailing slash (`/advertiser/home/`). Groups have none. */
  href?: string
  icon: LucideIcon
  children?: NavItem[]
  badge?: 'unread'
}

export const NAV: NavItem[] = [
  { id: 'dashboard', labelKey: 'dashboard', href: '/advertiser/home/', icon: LayoutDashboard },
  { id: 'campaigns', labelKey: 'campaigns', href: '/advertiser/campaign/list/', icon: Megaphone },
  {
    id: 'adBlocks',
    labelKey: 'adBlocks',
    icon: Layers,
    children: [
      { id: 'adBlocks.mobile', labelKey: 'mobile', href: '/advertiser/mobile-banner/list/', icon: Smartphone },
      { id: 'adBlocks.clickunder', labelKey: 'clickunder', href: '/advertiser/clickunder/list/', icon: MousePointerClick },
      { id: 'adBlocks.video', labelKey: 'video', href: '/advertiser/video/list/', icon: Clapperboard },
      { id: 'adBlocks.brandLogo', labelKey: 'brandLogo', href: '/advertiser/brand-logo/list/', icon: BadgeCheck },
      {
        id: 'adBlocks.generalSettings',
        labelKey: 'generalSettings',
        href: '/advertiser/general-settings/index/',
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    id: 'statistics',
    labelKey: 'statistics',
    icon: ChartColumn,
    children: [
      { id: 'statistics.summary', labelKey: 'summary', href: '/advertiser/statistics/summary/', icon: Sigma },
      {
        id: 'statistics.mobileBanner',
        labelKey: 'mobileBanner',
        href: '/advertiser/statistics/mobile-banner/',
        icon: Smartphone,
      },
      {
        id: 'statistics.clickunder',
        labelKey: 'clickunder',
        href: '/advertiser/statistics/clickunder/',
        icon: MousePointerClick,
      },
      { id: 'statistics.video', labelKey: 'video', href: '/advertiser/statistics/video/', icon: Clapperboard },
      { id: 'statistics.brandLogo', labelKey: 'brandLogo', href: '/advertiser/statistics/brand-logo/', icon: BadgeCheck },
    ],
  },
  { id: 'messages', labelKey: 'messages', href: '/advertiser/message/list/', icon: Mail, badge: 'unread' },
  { id: 'balance', labelKey: 'balance', href: '/advertiser/profile/balance/', icon: Wallet },
]

/** Last path segments that mean "the section's index page": add/edit/... pages of the section stay active. */
const SECTION_INDEX = new Set(['list', 'index'])

function segments(path: string): string[] {
  const parts = path.split(/[?#]/)[0].split('/').filter(Boolean)
  if (parts.length > 0 && (routing.locales as readonly string[]).includes(parts[0])) parts.shift()
  return parts
}

/**
 * True when `pathname` (with or without the locale prefix / trailing slash) belongs to `href`.
 * List and index pages own their whole section (`/advertiser/clickunder/list/` is active on
 * `/advertiser/clickunder/edit/`, `/advertiser/campaign/list/` on `/advertiser/campaign/traffic/`);
 * every other href matches exactly (`/advertiser/statistics/video/`, `/advertiser/profile/balance/`).
 */
export function isHrefActive(href: string, pathname: string): boolean {
  const target = segments(href)
  const current = segments(pathname)
  if (target.length === 0) return current.length === 0
  if (SECTION_INDEX.has(target[target.length - 1])) {
    const section = target.slice(0, -1)
    return section.length > 0 && section.every((s, i) => current[i] === s)
  }
  return target.length === current.length && target.every((s, i) => current[i] === s)
}

/** The active item and its parent group (if any) for a pathname. */
export function findActiveNav(pathname: string, nav: NavItem[] = NAV): { item: NavItem; group?: NavItem } | null {
  for (const item of nav) {
    if (item.children) {
      const child = item.children.find((c) => c.href && isHrefActive(c.href, pathname))
      if (child) return { item: child, group: item }
    } else if (item.href && isHrefActive(item.href, pathname)) {
      return { item }
    }
  }
  return null
}
