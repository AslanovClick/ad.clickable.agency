'use client'

import type { ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { SearchX } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { PageHeader } from '@/components/shell/PageHeader'
import { Card, EmptyState, buttonClassName } from '@/components/ui'

export interface NotFoundCardProps {
  /** Page header eyebrow (section name). */
  eyebrow: ReactNode
  eyebrowDotColor?: string
  /** Page header title (h1). */
  title: ReactNode
  /** Empty state heading, e.g. "Ad block not found". */
  heading: ReactNode
  text?: ReactNode
  /** Locale-less list href, e.g. `/advertiser/campaign/list/`. */
  backHref: string
}

/** Page header + "not found" empty state with a link back to the list (bad or deleted `?id=`). */
export function NotFoundCard({ eyebrow, eyebrowDotColor, title, heading, text, backHref }: NotFoundCardProps) {
  const tc = useTranslations('common')
  return (
    <>
      <PageHeader eyebrow={eyebrow} eyebrowDotColor={eyebrowDotColor} title={title} />
      <Card padding="lg">
        <EmptyState
          icon={<SearchX />}
          title={heading}
          text={text}
          action={
            <Link href={backHref} className={buttonClassName({ variant: 'dark' })}>
              {tc('backToList')}
            </Link>
          }
        />
      </Card>
    </>
  )
}
