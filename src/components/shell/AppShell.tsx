'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { useDemoHydrated, useReviewTicker } from '@/lib/data/store'
import { Drawer, ToastProvider, useToast } from '@/components/ui'
import { DemoBanner } from './DemoBanner'
import { RechargeProvider } from './RechargeProvider'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { useShellMode } from './useShellMode'
import styles from './AppShell.module.css'

/**
 * Advertiser cabinet frame: demo banner, sidebar (264px / 72px rail / drawer), top bar, content.
 * Provides toasts and `useRecharge()`, hydrates the demo store and runs the review ticker.
 * Children render before hydration; pages gate their own data with `useDemoHydrated()`.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const ts = useTranslations('shell')
  useDemoHydrated()
  useReviewTicker()

  const mode = useShellMode()
  const pathname = usePathname()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [seenPath, setSeenPath] = useState(pathname)
  if (seenPath !== pathname) {
    setSeenPath(pathname)
    if (drawerOpen) setDrawerOpen(false)
  }
  if (drawerOpen && mode !== 'mobile') setDrawerOpen(false)
  const closeDrawer = () => setDrawerOpen(false)

  return (
    <ToastProvider>
      <WelcomeToast />
      <RechargeProvider>
        <div className={styles.shell}>
          <a href="#content" className={styles.skip}>
            {ts('skipToContent')}
          </a>
          <DemoBanner />
          <div className={styles.frame}>
            <Sidebar />
            <div className={styles.main}>
              <Topbar onOpenMenu={() => setDrawerOpen(true)} menuOpen={drawerOpen} />
              <main id="content" className={styles.content} tabIndex={-1}>
                {children}
              </main>
            </div>
          </div>
          <Drawer open={drawerOpen} onClose={closeDrawer} side="left" width={304} bare aria-label={ts('mainNav')}>
            <Sidebar variant="drawer" onNavigate={closeDrawer} onClose={closeDrawer} />
          </Drawer>
        </div>
      </RechargeProvider>
    </ToastProvider>
  )
}

/**
 * Sign up lands on `/advertiser/home/?welcome=1`: show `toast.welcome` once,
 * then strip the flag from the URL so a reload or a shared link does not repeat it.
 */
function WelcomeToast() {
  const t = useTranslations('toast')
  const toast = useToast()
  const done = useRef(false)

  useEffect(() => {
    if (done.current) return
    const url = new URL(window.location.href)
    if (url.searchParams.get('welcome') !== '1') return
    done.current = true
    url.searchParams.delete('welcome')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    toast.show({ kind: 'success', text: t('welcome') })
  }, [toast, t])

  return null
}
