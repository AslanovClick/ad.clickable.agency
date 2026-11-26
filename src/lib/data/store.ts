'use client'

import { format } from 'date-fns'
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist, type PersistStorage, type StateStorage } from 'zustand/middleware'
import { round2 } from './random'
import { createSeedState, FIRST_USER_ID } from './seed'
import { generateFacts, type StatFact } from './stats'
import { adBlockActions, applyAdBlockAction, campaignToggle, resolveReview, REVIEW_MS } from './status'
import type { AdBlock, Campaign, DemoState, Payment, Profile } from './types'

/** Bump the key (not `version`) when the stored shape changes: older data is then simply ignored. */
export const STORAGE_KEY = 'clickable-demo:v2'

/** Single clock entry point (mock with `vi.setSystemTime`). */
export function getToday(): Date {
  return new Date()
}

function dateKey(d: Date): string {
  return format(d, 'yyyy-MM-dd') // local date
}

// ---------- safe storage ----------

const memory = new Map<string, string>()

/**
 * localStorage that never throws. When it is unavailable (Safari private mode,
 * blocked site data, SSR) or a write fails, values are kept in memory instead.
 */
export const safeLocalStorage: StateStorage = {
  getItem(name) {
    try {
      const v = window.localStorage.getItem(name)
      if (v !== null) return v
    } catch {
      /* fall through to memory */
    }
    return memory.get(name) ?? null
  },
  setItem(name, value) {
    try {
      window.localStorage.setItem(name, value)
      memory.delete(name)
    } catch {
      memory.set(name, value)
    }
  },
  removeItem(name) {
    memory.delete(name)
    try {
      window.localStorage.removeItem(name)
    } catch {
      /* ignore */
    }
  },
}

// ---------- store shape ----------

type PersistedState = DemoState & { seedDate: string }

export interface DemoActions {
  createCampaign(input: Omit<Campaign, 'id' | 'createdAt' | 'status'>): number
  updateCampaign(id: number, patch: Partial<Campaign>): void
  copyCampaign(id: number, suffix?: string): number
  toggleCampaign(id: number): void
  deleteCampaign(id: number): void
  saveAdBlock(input: Omit<AdBlock, 'id' | 'createdAt' | 'status'> & { id?: number }): number
  copyAdBlock(id: number, suffix?: string): number
  adBlockAction(id: number, a: 'pause' | 'activate' | 'archive' | 'restore'): void
  deleteAdBlock(id: number): void
  bulkUpdateClickUrl(adBlockIds: number[], url: string): number
  markMessageRead(id: number): void
  markAllRead(): void
  requestInvoice(amount: number): number
  simulatePayment(paymentId: number): void
  updateProfile(patch: Partial<Profile>): void
  resetDemo(): void
}

export type DemoStore = PersistedState & DemoActions

// The date the current seed was generated for; facts are generated for the same date.
let currentToday = getToday()

function freshData(today: Date): PersistedState {
  return { ...createSeedState(today), seedDate: dateKey(today) }
}

// ---------- persisted data validation ----------

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function arrayOf(v: unknown, check: (x: Record<string, unknown>) => boolean): boolean {
  return Array.isArray(v) && v.every((x) => isObj(x) && typeof x.id === 'number' && check(x))
}

/** Minimal shape check; anything that fails it is replaced by the seed. */
function isPersistedState(v: unknown): v is PersistedState {
  if (!isObj(v)) return false
  return (
    arrayOf(v.campaigns, (c) => isObj(c.limits)) &&
    arrayOf(
      v.adBlocks,
      (b) =>
        typeof b.campaignId === 'number' &&
        isObj(b.targeting) &&
        isObj(b.limits) &&
        isObj(b.schedule),
    ) &&
    arrayOf(v.messages, () => true) &&
    arrayOf(v.payments, (p) => typeof p.amount === 'number') &&
    isObj(v.profile) &&
    typeof v.balance === 'number' &&
    Number.isFinite(v.balance) &&
    typeof v.nextId === 'number' &&
    Number.isFinite(v.nextId) &&
    typeof v.seedDate === 'string'
  )
}

/** Seed for today plus the user-created entities (id >= 1000) of an older session. */
function rebuildForToday(p: PersistedState, today: Date): PersistedState {
  const seed = freshData(today)
  const campaigns = [...seed.campaigns, ...p.campaigns.filter((c) => c.id >= FIRST_USER_ID)]
  const campaignIds = new Set(campaigns.map((c) => c.id))
  const adBlocks = [
    ...seed.adBlocks,
    ...p.adBlocks.filter((b) => b.id >= FIRST_USER_ID && campaignIds.has(b.campaignId)),
  ]
  const userPayments = p.payments.filter((x) => x.id >= FIRST_USER_ID)
  const paidByUser = userPayments.reduce((sum, x) => (x.status === 'PAID' ? sum + x.amount : sum), 0)
  return {
    ...seed,
    campaigns,
    adBlocks,
    payments: [...seed.payments, ...userPayments],
    profile: { ...seed.profile, ...p.profile },
    balance: round2(seed.balance + paidByUser),
    nextId: Math.max(p.nextId, FIRST_USER_ID),
  }
}

function mergePersisted(persisted: unknown, current: DemoStore): DemoStore {
  if (persisted === undefined || persisted === null) return current
  try {
    const today = getToday()
    if (!isPersistedState(persisted)) {
      currentToday = today
      return { ...current, ...freshData(today) }
    }
    if (persisted.seedDate === dateKey(today)) {
      return {
        ...current,
        campaigns: persisted.campaigns,
        adBlocks: persisted.adBlocks,
        messages: persisted.messages,
        payments: persisted.payments,
        profile: persisted.profile,
        balance: persisted.balance,
        nextId: Math.max(persisted.nextId, FIRST_USER_ID),
        seedDate: persisted.seedDate,
      }
    }
    currentToday = today
    return { ...current, ...rebuildForToday(persisted, today) }
  } catch {
    return current
  }
}

// JSON storage over safeLocalStorage; a corrupted JSON string reads as "nothing stored".
const jsonStorage = createJSONStorage<PersistedState>(() => safeLocalStorage) as PersistStorage<PersistedState>
const storage: PersistStorage<PersistedState> = {
  getItem: (name) => {
    try {
      return jsonStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      return jsonStorage.setItem(name, value)
    } catch {
      /* ignore */
    }
  },
  removeItem: (name) => {
    try {
      return jsonStorage.removeItem(name)
    } catch {
      /* ignore */
    }
  },
}

// ---------- the store ----------

const nowIso = () => getToday().toISOString()

export const useDemo = create<DemoStore>()(
  persist(
    (set, get) => {
      /** Takes the next shared id (every entity created in the demo uses it). */
      const takeId = (): number => {
        const id = get().nextId
        set({ nextId: id + 1 })
        return id
      }

      return {
        ...freshData(currentToday),

        createCampaign(input) {
          const id = takeId()
          const campaign: Campaign = { ...input, id, createdAt: nowIso(), status: 'ACTIVE' }
          set((s) => ({ campaigns: [...s.campaigns, campaign] }))
          return id
        },

        updateCampaign(id, patch) {
          set((s) => ({
            campaigns: s.campaigns.map((c) => (c.id === id ? { ...c, ...patch, id: c.id } : c)),
          }))
        },

        /**
         * Copies only the campaign (not its ad blocks); `suffix` (localized by the caller) is appended
         * to the title. Returns 0 if the source does not exist.
         */
        copyCampaign(id, suffix = ' (copy)') {
          const src = get().campaigns.find((c) => c.id === id)
          if (!src) return 0
          const newId = takeId()
          const copy: Campaign = {
            ...src,
            id: newId,
            title: `${src.title}${suffix}`,
            createdAt: nowIso(),
            status: 'ACTIVE',
            pauseReason: undefined,
            limits: { ...src.limits },
          }
          set((s) => ({ campaigns: [...s.campaigns, copy] }))
          return newId
        },

        toggleCampaign(id) {
          set((s) => ({ campaigns: s.campaigns.map((c) => (c.id === id ? campaignToggle(c) : c)) }))
        },

        deleteCampaign(id) {
          set((s) => ({
            campaigns: s.campaigns.filter((c) => c.id !== id),
            adBlocks: s.adBlocks.filter((b) => b.campaignId !== id),
          }))
        },

        /**
         * New block, or an edited REJECT block, goes to REVIEW (auto-activates after REVIEW_MS).
         * Editing a block in any other status keeps its status. Editing an unknown id is a no-op.
         */
        saveAdBlock(input) {
          const { id: inputId, ...fields } = input
          if (inputId === undefined) {
            const id = takeId()
            const block: AdBlock = {
              ...fields,
              id,
              createdAt: nowIso(),
              status: 'REVIEW',
              reviewUntil: Date.now() + REVIEW_MS,
            }
            set((s) => ({ adBlocks: [...s.adBlocks, block] }))
            return id
          }
          set((s) => ({
            adBlocks: s.adBlocks.map((b) => {
              if (b.id !== inputId) return b
              const merged: AdBlock = { ...b, ...fields, id: b.id, createdAt: b.createdAt, status: b.status }
              if (b.status !== 'REJECT') return merged
              const { rejectReason: _reason, rejectReasonI18n: _reasonI18n, ...rest } = merged
              void _reason
              void _reasonI18n
              return { ...rest, status: 'REVIEW', reviewUntil: Date.now() + REVIEW_MS }
            }),
          }))
          return inputId
        },

        /** Copy in PAUSE with `suffix` (default " (copy)") appended to the title. Returns 0 if the source does not exist. */
        copyAdBlock(id, suffix = ' (copy)') {
          const src = get().adBlocks.find((b) => b.id === id)
          if (!src) return 0
          const newId = takeId()
          const { reviewUntil: _until, rejectReason: _reason, rejectReasonI18n: _reasonI18n, ...rest } = src
          void _until
          void _reason
          void _reasonI18n
          const copy: AdBlock = {
            ...rest,
            id: newId,
            title: `${src.title}${suffix}`,
            createdAt: nowIso(),
            status: 'PAUSE',
          }
          set((s) => ({ adBlocks: [...s.adBlocks, copy] }))
          return newId
        },

        adBlockAction(id, a) {
          set((s) => ({
            adBlocks: s.adBlocks.map((b) =>
              b.id === id && adBlockActions(b.status).includes(a) ? applyAdBlockAction(b, a) : b,
            ),
          }))
        },

        deleteAdBlock(id) {
          set((s) => ({ adBlocks: s.adBlocks.filter((b) => b.id !== id) }))
        },

        bulkUpdateClickUrl(adBlockIds, url) {
          const ids = new Set(adBlockIds)
          let count = 0
          set((s) => ({
            adBlocks: s.adBlocks.map((b) => {
              if (!ids.has(b.id)) return b
              count++
              return { ...b, clickUrl: url }
            }),
          }))
          return count
        },

        markMessageRead(id) {
          set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, read: true } : m)) }))
        },

        markAllRead() {
          set((s) => ({ messages: s.messages.map((m) => (m.read ? m : { ...m, read: true })) }))
        },

        requestInvoice(amount) {
          const id = takeId()
          const payment: Payment = {
            id,
            createdAt: nowIso(),
            type: 'Wire (USD)',
            amount,
            status: 'PENDING',
            balanceAfter: null,
          }
          set((s) => ({ payments: [...s.payments, payment] }))
          return id
        },

        /** PENDING -> PAID, balance += amount. Unknown or already PAID payments are a no-op. */
        simulatePayment(paymentId) {
          const s = get()
          const p = s.payments.find((x) => x.id === paymentId)
          if (!p || p.status === 'PAID') return
          const balance = round2(s.balance + p.amount)
          set({
            balance,
            payments: s.payments.map((x) =>
              x.id === paymentId ? { ...x, status: 'PAID', balanceAfter: balance } : x,
            ),
          })
        },

        updateProfile(patch) {
          set((s) => ({ profile: { ...s.profile, ...patch } }))
        },

        resetDemo() {
          currentToday = getToday()
          set(freshData(currentToday))
        },
      }
    },
    {
      name: STORAGE_KEY,
      version: 1,
      storage,
      skipHydration: true,
      partialize: (s): PersistedState => ({
        campaigns: s.campaigns,
        adBlocks: s.adBlocks,
        messages: s.messages,
        payments: s.payments,
        profile: s.profile,
        balance: s.balance,
        nextId: s.nextId,
        seedDate: s.seedDate,
      }),
      // Other versions are handed to `merge`, which validates the shape (and falls back to the seed).
      migrate: (state) => state as PersistedState,
      merge: (persisted, current) => mergePersisted(persisted, current),
    },
  ),
)

// ---------- hydration ----------

let hydration: Promise<void> | null = null
let hydrated = false
const hydrationListeners = new Set<() => void>()

/**
 * Reads localStorage into the store (once). Resolves when done; never rejects.
 * Safe to call repeatedly; only the first call does the work, later calls get the same promise.
 */
export function rehydrateDemo(): Promise<void> {
  hydration ??= Promise.resolve(useDemo.persist.rehydrate())
    .catch(() => undefined)
    .then(() => {
      hydrated = true
      hydrationListeners.forEach((l) => l())
    })
  return hydration
}

function subscribeHydration(listener: () => void): () => void {
  hydrationListeners.add(listener)
  return () => {
    hydrationListeners.delete(listener)
  }
}

/**
 * Hydrates the persisted store on mount and returns `true` once it is ready.
 * Always `false` on the server and on the first client render (no hydration mismatch),
 * so pages render a skeleton while it is `false`.
 */
export function useDemoHydrated(): boolean {
  useEffect(() => {
    void rehydrateDemo()
  }, [])
  return useSyncExternalStore(
    subscribeHydration,
    () => hydrated,
    () => false,
  )
}

// ---------- selectors and ticker ----------

// Original seed (as generated for a date), cached per seedDate: history must not change
// when the user pauses, archives or edits a seed block.
const seedCache = new Map<string, DemoState>()
function originalSeed(seedDate: string): DemoState {
  let seed = seedCache.get(seedDate)
  if (!seed) {
    seed = createSeedState(currentToday)
    seedCache.set(seedDate, seed)
  }
  return seed
}

/**
 * Statistics facts for the ORIGINAL seed ad blocks (id < 1000) that still exist.
 * Status changes and edits never alter history; deleting a block removes its stats.
 * Demo-created blocks have no stats.
 */
export function useFacts(): StatFact[] {
  const seedDate = useDemo((s) => s.seedDate)
  // primitive selector: only recomputes when a seed block is added/removed
  const seedIds = useDemo((s) =>
    s.adBlocks
      .filter((b) => b.id < FIRST_USER_ID)
      .map((b) => b.id)
      .join(','),
  )
  return useMemo(() => {
    const alive = new Set(seedIds === '' ? [] : seedIds.split(',').map(Number))
    const seed = originalSeed(seedDate)
    return generateFacts(
      { campaigns: seed.campaigns, adBlocks: seed.adBlocks.filter((b) => alive.has(b.id)) },
      currentToday,
    )
  }, [seedDate, seedIds])
}

/**
 * Statistics facts for ALL original seed ad blocks, including deleted ones.
 * Used for the balance history: money already spent stays spent when a campaign or block is deleted.
 */
export function useSeedFacts(): StatFact[] {
  const seedDate = useDemo((s) => s.seedDate)
  return useMemo(() => {
    const seed = originalSeed(seedDate)
    return generateFacts({ campaigns: seed.campaigns, adBlocks: seed.adBlocks }, currentToday)
  }, [seedDate])
}

export interface Account {
  balance: number
  paid: number
  spent: number
}

/** `paid` = sum of PAID payments, `balance` = state balance, `spent` = paid - balance (cents). */
export function useAccount(): Account {
  const balance = useDemo((s) => s.balance)
  const payments = useDemo((s) => s.payments)
  return useMemo(() => {
    const paid = round2(payments.reduce((sum, p) => (p.status === 'PAID' ? sum + p.amount : sum), 0))
    return { balance, paid, spent: round2(paid - balance) }
  }, [balance, payments])
}

/** Turns every REVIEW block whose `reviewUntil <= now` into ACTIVE. No state change (and no write) if none is due. */
export function resolveDueReviews(now: number = Date.now()): void {
  const { adBlocks } = useDemo.getState()
  const next = adBlocks.map((b) => resolveReview(b, now))
  if (next.some((b, i) => b !== adBlocks[i])) useDemo.setState({ adBlocks: next })
}

/** Resolves due reviews once a second. Mounted in AppShell. */
export function useReviewTicker(): void {
  useEffect(() => {
    const timer = setInterval(() => resolveDueReviews(), 1000)
    return () => clearInterval(timer)
  }, [])
}
