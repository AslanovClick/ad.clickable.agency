'use client'

import { useMemo } from 'react'
import { LimitsTabs } from '@/features/campaigns/LimitsTabs'
import { FORMATS } from '@/lib/data/formats'
import type { Limits } from '@/lib/data/types'
import type { FieldError } from '@/lib/validation'
import { useFormReadOnly } from './readOnly'
import type { AdBlockSectionProps } from './useAdBlockDraft'

/** Limits tabs of the format (Clickunder: Clicks + Budget). Errors come as 'limits.<key>'. */
export function LimitsSection({ format, draft, set, errors }: AdBlockSectionProps) {
  const readOnly = useFormReadOnly()
  const limitErrors = useMemo(() => {
    const out: Partial<Record<keyof Limits, FieldError>> = {}
    let any = false
    for (const [k, e] of Object.entries(errors)) {
      if (e && k.startsWith('limits.')) {
        out[k.slice('limits.'.length) as keyof Limits] = e
        any = true
      }
    }
    return any ? out : undefined
  }, [errors])

  return (
    <LimitsTabs
      tabs={FORMATS[format].limitTabs}
      value={draft.limitsRaw}
      onChange={(v) => set('limitsRaw', v)}
      errors={limitErrors}
      disabled={readOnly}
    />
  )
}
