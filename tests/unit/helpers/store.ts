import { vi } from 'vitest'
import { rehydrateDemo, useDemo } from '@/lib/data/store'

export const TODAY = new Date('2026-11-26T12:00:00')

/** Fixes "today", clears persisted data and resets the store to the seed (awaits hydration). */
export async function resetStore(): Promise<void> {
  vi.setSystemTime(TODAY)
  localStorage.clear()
  await rehydrateDemo()
  useDemo.getState().resetDemo()
}
