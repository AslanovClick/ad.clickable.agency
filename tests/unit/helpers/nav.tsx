import { vi } from 'vitest'
import type { AnchorHTMLAttributes, ReactNode } from 'react'

/**
 * Shared navigation mock state. Tests that need routing declare, at the top level:
 *
 *   vi.mock('next/navigation', async () => (await import('./helpers/nav')).nextNavigationMock)
 *   vi.mock('@/i18n/navigation', async () => (await import('./helpers/nav')).i18nNavigationMock)
 *
 * and use `nav` / `setNav` to steer them.
 */
export const nav = {
  pathname: '/en/advertiser/home/',
  search: new URLSearchParams(),
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
}

export function setNav(pathname: string, search = ''): void {
  nav.pathname = pathname
  nav.search = new URLSearchParams(search)
}

export function resetNav(): void {
  setNav('/en/advertiser/home/')
  for (const k of ['push', 'replace', 'back', 'refresh', 'prefetch'] as const) nav[k].mockClear()
}

const router = {
  push: (...a: unknown[]) => nav.push(...a),
  replace: (...a: unknown[]) => nav.replace(...a),
  back: (...a: unknown[]) => nav.back(...a),
  refresh: (...a: unknown[]) => nav.refresh(...a),
  prefetch: (...a: unknown[]) => nav.prefetch(...a),
}

const stripLocale = (p: string) => p.replace(/^\/(en|uk)(?=\/|$)/, '') || '/'

export const nextNavigationMock = {
  usePathname: () => nav.pathname,
  useRouter: () => router,
  useSearchParams: () => nav.search,
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}

function MockLink({
  href,
  children,
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string; children?: ReactNode }) {
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  )
}

export const i18nNavigationMock = {
  Link: MockLink,
  usePathname: () => stripLocale(nav.pathname),
  useRouter: () => router,
}
