'use client'

import { useCallback } from 'react'
import { useTranslations } from 'next-intl'
import type { AdBlock, Message } from '@/lib/data/types'

export interface MessageContent {
  title: string
  text: string
}

/**
 * Localized title and text of a message: seed messages carry an i18n key
 * (`messages.seedMessages.<key>`); anything else falls back to the stored text.
 */
export function useMessageContent(): (m: Message) => MessageContent {
  const t = useTranslations('messages.seedMessages')
  return useCallback(
    (m: Message) => {
      const ref = m.i18n
      if (ref && t.has(`${ref.key}.title`) && t.has(`${ref.key}.text`)) {
        return { title: t(`${ref.key}.title`, ref.params), text: t(`${ref.key}.text`, ref.params) }
      }
      return { title: m.title, text: m.text }
    },
    [t],
  )
}

/** Localized reject reason (`adblocks.rejectReasons.<key>`), falling back to the stored text. */
export function useRejectReason(): (b: AdBlock) => string | undefined {
  const t = useTranslations('adblocks.rejectReasons')
  return useCallback(
    (b: AdBlock) => {
      const ref = b.rejectReasonI18n
      if (ref && t.has(ref.key)) return t(ref.key, ref.params)
      return b.rejectReason
    },
    [t],
  )
}
