import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Campaign } from '@/lib/data/types'

type StoreModule = typeof import('@/lib/data/store')

const KEY = 'clickable-demo:v2'
const limits = {
  dailyClicks: 0,
  totalClicks: 0,
  dailyShows: 0,
  totalShows: 0,
  dailyMoney: 0,
  totalMoney: 0,
}
const campaignInput = (title: string): Omit<Campaign, 'id' | 'createdAt' | 'status'> => ({ title, limits })

async function freshStore(): Promise<StoreModule> {
  vi.resetModules()
  const mod = await import('@/lib/data/store')
  await mod.rehydrateDemo()
  mod.useDemo.getState().resetDemo()
  return mod
}

function adBlockInput(campaignId: number) {
  return {
    format: 'clickunder' as const,
    title: 'New block',
    campaignId,
    clickUrl: 'https://site.com/',
    promo: null,
    workType: 'CPC_1000' as const,
    price: 20,
    targeting: { geo: [], devices: [], os: [], browsers: [], categories: [] },
    limits,
    schedule: {
      grid: Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => true)),
      useUserTimeZone: false,
      startAt: null,
      finishAt: null,
    },
  }
}

describe('demo store', () => {
  let mod: StoreModule
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-26T12:00:00'))
    localStorage.clear()
    mod = await freshStore()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  test('starts with the seed', () => {
    const s = mod.useDemo.getState()
    expect(s.campaigns).toHaveLength(7)
    expect(s.adBlocks).toHaveLength(20)
    expect(s.nextId).toBe(1000)
  })

  test('create campaign persists to localStorage', () => {
    const id = mod.useDemo.getState().createCampaign(campaignInput('Persisted campaign'))
    expect(id).toBe(1000)
    const raw = localStorage.getItem(KEY)
    expect(raw).not.toBeNull()
    expect(raw).toContain('Persisted campaign')
    const c = mod.useDemo.getState().campaigns.find((x) => x.id === id)
    expect(c?.status).toBe('ACTIVE')
  })

  test('data saved under the old v1 key is ignored', async () => {
    expect(mod.STORAGE_KEY).toBe(KEY)
    localStorage.setItem(
      'clickable-demo:v1',
      JSON.stringify({ state: { campaigns: [], adBlocks: [], messages: [], payments: [] }, version: 1 }),
    )
    vi.resetModules()
    const m = await import('@/lib/data/store')
    await m.rehydrateDemo()
    expect(m.useDemo.getState().campaigns).toHaveLength(7)
  })

  test('persisted state is restored after a reload', async () => {
    mod.useDemo.getState().createCampaign(campaignInput('Survives reload'))
    const again = await (async () => {
      vi.resetModules()
      const m = await import('@/lib/data/store')
      await m.rehydrateDemo()
      return m
    })()
    expect(again.useDemo.getState().campaigns.map((c) => c.title)).toContain('Survives reload')
  })

  test('review focus 2: corrupted storage falls back to seed', async () => {
    localStorage.setItem(KEY, '{oops')
    vi.resetModules()
    const m = await import('@/lib/data/store')
    await m.rehydrateDemo()
    expect(m.useDemo.getState().campaigns).toHaveLength(7)
  })

  test('review focus 2: structurally wrong storage falls back to seed', async () => {
    localStorage.setItem(KEY, JSON.stringify({ state: { campaigns: 'nope', balance: 'x' }, version: 1 }))
    vi.resetModules()
    const m = await import('@/lib/data/store')
    await m.rehydrateDemo()
    expect(m.useDemo.getState().campaigns).toHaveLength(7)
    expect(m.useDemo.getState().adBlocks).toHaveLength(20)
  })

  test('review focus 2: stale seed date keeps user entities on a rebuilt seed', async () => {
    mod.useDemo.getState().createCampaign(campaignInput('Mine'))
    const raw = JSON.parse(localStorage.getItem(KEY) as string)
    raw.state.seedDate = '2026-11-01'
    raw.state.campaigns = raw.state.campaigns.filter((c: Campaign) => c.id >= 1000)
    localStorage.setItem(KEY, JSON.stringify(raw))
    vi.resetModules()
    const m = await import('@/lib/data/store')
    await m.rehydrateDemo()
    const titles = m.useDemo.getState().campaigns.map((c) => c.title)
    expect(titles).toContain('Mine')
    expect(m.useDemo.getState().campaigns).toHaveLength(8)
  })

  test('review focus 2: throwing storage still works', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    vi.resetModules()
    const m = await import('@/lib/data/store')
    await m.rehydrateDemo()
    expect(() => m.useDemo.getState().createCampaign(campaignInput('No storage'))).not.toThrow()
    expect(m.useDemo.getState().campaigns).toHaveLength(8)
    // clear the in-memory fallback so it does not leak into other tests
    m.safeLocalStorage.removeItem(KEY)
  })

  test('deleteCampaign removes its ad blocks', () => {
    const before = mod.useDemo.getState().adBlocks.filter((b) => b.campaignId === 1).length
    expect(before).toBeGreaterThan(0)
    mod.useDemo.getState().deleteCampaign(1)
    const s = mod.useDemo.getState()
    expect(s.campaigns.some((c) => c.id === 1)).toBe(false)
    expect(s.adBlocks.some((b) => b.campaignId === 1)).toBe(false)
    expect(s.adBlocks.length).toBeGreaterThan(0)
  })

  test('saveAdBlock creates a block in REVIEW with the next id', () => {
    const id = mod.useDemo.getState().saveAdBlock(adBlockInput(1))
    const b = mod.useDemo.getState().adBlocks.find((x) => x.id === id)
    expect(id).toBe(1000)
    expect(b?.status).toBe('REVIEW')
    expect(b?.reviewUntil).toBeGreaterThan(Date.now())
  })

  test('saveAdBlock on REJECT goes to REVIEW', () => {
    const reject = mod.useDemo.getState().adBlocks.find((b) => b.status === 'REJECT')
    expect(reject).toBeDefined()
    const { id, status: _s, createdAt: _c, ...fields } = reject!
    void _s
    void _c
    mod.useDemo.getState().saveAdBlock({ ...fields, id })
    const after = mod.useDemo.getState().adBlocks.find((b) => b.id === id)
    expect(after?.status).toBe('REVIEW')
    expect(after?.rejectReason).toBeUndefined()
    expect(after?.rejectReasonI18n).toBeUndefined()
  })

  test('saveAdBlock on a non-REJECT block keeps its status', () => {
    const active = mod.useDemo.getState().adBlocks.find((b) => b.status === 'ACTIVE')!
    const { id, status: _s, createdAt: _c, ...fields } = active
    void _s
    void _c
    mod.useDemo.getState().saveAdBlock({ ...fields, id, title: 'Renamed' })
    const after = mod.useDemo.getState().adBlocks.find((b) => b.id === id)
    expect(after?.status).toBe('ACTIVE')
    expect(after?.title).toBe('Renamed')
  })

  test('simulatePayment raises balance and paid', () => {
    const { requestInvoice, simulatePayment } = mod.useDemo.getState()
    const balance = mod.useDemo.getState().balance
    const id = requestInvoice(1000)
    expect(mod.useDemo.getState().balance).toBe(balance)
    expect(mod.useDemo.getState().payments.find((p) => p.id === id)?.status).toBe('PENDING')
    simulatePayment(id)
    const s = mod.useDemo.getState()
    expect(s.balance).toBeCloseTo(balance + 1000, 2)
    expect(s.payments.find((p) => p.id === id)).toMatchObject({ status: 'PAID', balanceAfter: s.balance })
    // paying twice is a no-op
    simulatePayment(id)
    expect(mod.useDemo.getState().balance).toBe(s.balance)
  })

  test('bulkUpdateClickUrl returns count', () => {
    const count = mod.useDemo.getState().bulkUpdateClickUrl([1, 2, 3, 99999], 'https://new.example/')
    expect(count).toBe(3)
    const s = mod.useDemo.getState()
    expect(s.adBlocks.filter((b) => b.clickUrl === 'https://new.example/').map((b) => b.id)).toEqual([1, 2, 3])
  })

  test('copy and status actions follow the rules', () => {
    const { copyAdBlock, copyCampaign, adBlockAction } = mod.useDemo.getState()
    expect(copyAdBlock(99999)).toBe(0)
    expect(copyCampaign(99999)).toBe(0)
    const copyId = copyAdBlock(1)
    expect(mod.useDemo.getState().adBlocks.find((b) => b.id === copyId)).toMatchObject({
      status: 'PAUSE',
      title: expect.stringContaining('(copy)'),
    })
    // the UI passes a localized suffix
    const ukId = copyCampaign(1, ' (копія)')
    const src = mod.useDemo.getState().campaigns.find((c) => c.id === 1)!
    expect(mod.useDemo.getState().campaigns.find((c) => c.id === ukId)?.title).toBe(`${src.title} (копія)`)
    // 'restore' is not allowed for a PAUSE block: ignored
    adBlockAction(copyId, 'restore')
    expect(mod.useDemo.getState().adBlocks.find((b) => b.id === copyId)?.status).toBe('PAUSE')
    adBlockAction(copyId, 'activate')
    expect(mod.useDemo.getState().adBlocks.find((b) => b.id === copyId)?.status).toBe('ACTIVE')
  })

  test('messages: markMessageRead and markAllRead', () => {
    const unread = () => mod.useDemo.getState().messages.filter((m) => !m.read).length
    expect(unread()).toBe(3)
    const first = mod.useDemo.getState().messages.find((m) => !m.read)!
    mod.useDemo.getState().markMessageRead(first.id)
    expect(unread()).toBe(2)
    mod.useDemo.getState().markAllRead()
    expect(unread()).toBe(0)
  })

  test('resolveDueReviews activates due REVIEW blocks only', () => {
    const id = mod.useDemo.getState().saveAdBlock(adBlockInput(1))
    mod.resolveDueReviews(Date.now())
    expect(mod.useDemo.getState().adBlocks.find((b) => b.id === id)?.status).toBe('REVIEW')
    mod.resolveDueReviews(Date.now() + 5000)
    expect(mod.useDemo.getState().adBlocks.find((b) => b.id === id)?.status).toBe('ACTIVE')
  })

  test('toggleCampaign and deleteAdBlock', () => {
    mod.useDemo.getState().toggleCampaign(1)
    expect(mod.useDemo.getState().campaigns.find((c) => c.id === 1)?.status).toBe('DISABLE')
    mod.useDemo.getState().deleteAdBlock(1)
    expect(mod.useDemo.getState().adBlocks.some((b) => b.id === 1)).toBe(false)
  })
})
