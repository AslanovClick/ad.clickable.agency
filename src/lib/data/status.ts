import type { AdBlock, AdBlockStatus, Campaign } from './types'

export type AdBlockAction =
  | 'edit'
  | 'copy'
  | 'statistics'
  | 'pause'
  | 'activate'
  | 'archive'
  | 'restore'
  | 'delete'

/** How long a new or re-submitted ad block stays in REVIEW before it turns ACTIVE. */
export const REVIEW_MS = 4000

const ACTIONS: Record<AdBlockStatus, AdBlockAction[]> = {
  ACTIVE: ['edit', 'copy', 'statistics', 'pause', 'archive', 'delete'],
  PAUSE: ['edit', 'copy', 'statistics', 'activate', 'archive', 'delete'],
  REVIEW: ['copy', 'statistics'],
  REJECT: ['edit', 'copy', 'statistics', 'archive', 'delete'],
  DISABLE: ['edit', 'copy', 'statistics', 'archive', 'delete'],
  ARCHIVE: ['copy', 'statistics', 'restore', 'delete'],
}

/** Actions available in the row menu for a block in the given status (a fresh array each call). */
export function adBlockActions(s: AdBlockStatus): AdBlockAction[] {
  return [...ACTIONS[s]]
}

const TARGET_STATUS = {
  pause: 'PAUSE',
  activate: 'ACTIVE',
  archive: 'ARCHIVE',
  restore: 'PAUSE',
} as const satisfies Record<string, AdBlockStatus>

export function applyAdBlockAction(
  b: AdBlock,
  a: 'pause' | 'activate' | 'archive' | 'restore',
): AdBlock {
  return { ...b, status: TARGET_STATUS[a] }
}

/** ACTIVE | PAUSE -> DISABLE, DISABLE -> ACTIVE. Always clears the pause reason. */
export function campaignToggle(c: Campaign): Campaign {
  const status = c.status === 'DISABLE' ? 'ACTIVE' : 'DISABLE'
  return { ...c, status, pauseReason: undefined }
}

/** REVIEW with `reviewUntil <= now` becomes ACTIVE; anything else is returned unchanged (same reference). */
export function resolveReview(b: AdBlock, now: number): AdBlock {
  if (b.status !== 'REVIEW' || b.reviewUntil === undefined || b.reviewUntil > now) return b
  const { reviewUntil: _done, ...rest } = b
  void _done
  return { ...rest, status: 'ACTIVE' }
}
