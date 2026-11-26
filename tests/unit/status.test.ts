import { describe, expect, test } from 'vitest'
import { adBlockActions, applyAdBlockAction, campaignToggle, resolveReview } from '@/lib/data/status'
import type { AdBlock, AdBlockStatus, Campaign } from '@/lib/data/types'

const block = (status: AdBlockStatus): AdBlock => ({ id: 1, status, title: 't' }) as unknown as AdBlock
const camp = { id: 1, title: 'c', status: 'ACTIVE' } as unknown as Campaign

describe('ad block actions', () => {
  test('per status', () => {
    expect(adBlockActions('ARCHIVE')).toEqual(['copy', 'statistics', 'restore', 'delete'])
    expect(adBlockActions('ACTIVE')).toContain('pause')
    expect(adBlockActions('PAUSE')).toContain('activate')
    expect(adBlockActions('REVIEW')).toEqual(['copy', 'statistics'])
  })
  test('returns a fresh array', () => {
    adBlockActions('ACTIVE').push('edit')
    expect(adBlockActions('ACTIVE')).toHaveLength(6)
  })
  test('apply', () => {
    expect(applyAdBlockAction(block('ARCHIVE'), 'restore').status).toBe('PAUSE')
    expect(applyAdBlockAction(block('PAUSE'), 'activate').status).toBe('ACTIVE')
    expect(applyAdBlockAction(block('ACTIVE'), 'archive').status).toBe('ARCHIVE')
    expect(applyAdBlockAction(block('ACTIVE'), 'pause').status).toBe('PAUSE')
  })
})

describe('campaignToggle', () => {
  test('pause with a reason becomes DISABLE and clears the reason', () => {
    expect(campaignToggle({ ...camp, status: 'PAUSE', pauseReason: 'DAILY_LIMIT' })).toMatchObject({
      status: 'DISABLE',
      pauseReason: undefined,
    })
  })
  test('DISABLE becomes ACTIVE, ACTIVE becomes DISABLE', () => {
    expect(campaignToggle({ ...camp, status: 'DISABLE' }).status).toBe('ACTIVE')
    expect(campaignToggle(camp).status).toBe('DISABLE')
  })
})

describe('resolveReview', () => {
  test('turns due REVIEW into ACTIVE', () => {
    const r = resolveReview({ ...block('REVIEW'), reviewUntil: 10 }, 11)
    expect(r.status).toBe('ACTIVE')
    expect(r.reviewUntil).toBeUndefined()
  })
  test('keeps not-yet-due REVIEW and other statuses unchanged', () => {
    expect(resolveReview({ ...block('REVIEW'), reviewUntil: 10 }, 9).status).toBe('REVIEW')
    const active = block('ACTIVE')
    expect(resolveReview(active, 100)).toBe(active)
  })
})
