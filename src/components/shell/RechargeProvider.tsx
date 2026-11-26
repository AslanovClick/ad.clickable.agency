'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { RechargeModal } from './RechargeModal'

export interface RechargeApi {
  /** Opens the Recharge modal with a fresh form. */
  open(): void
}

const RechargeContext = createContext<RechargeApi>({ open: () => {} })

/** Mounted once in AppShell; any page can call `useRecharge().open()`. */
export function RechargeProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  // A new key per opening resets the form (and the success screen).
  const [session, setSession] = useState(0)
  const api = useMemo<RechargeApi>(
    () => ({
      open: () => {
        setSession((s) => s + 1)
        setOpen(true)
      },
    }),
    [],
  )

  return (
    <RechargeContext.Provider value={api}>
      {children}
      <RechargeModal key={session} open={open} onClose={() => setOpen(false)} />
    </RechargeContext.Provider>
  )
}

/** `{ open() }` for the Recharge modal. Outside the provider it is a no-op. */
export function useRecharge(): RechargeApi {
  return useContext(RechargeContext)
}
