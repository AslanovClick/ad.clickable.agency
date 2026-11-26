'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  Archive,
  ArchiveRestore,
  ChartColumn,
  Copy,
  Ellipsis,
  Pause,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { ConfirmDialog, IconButton, Menu, useToast, type MenuItem } from '@/components/ui'
import { useDemo } from '@/lib/data/store'
import { adBlockActions, type AdBlockAction } from '@/lib/data/status'
import type { AdBlock } from '@/lib/data/types'

export interface AdBlockRowActionsProps {
  adBlock: AdBlock
  /** Called with the id of the new copy (to highlight its row). */
  onCopied?: (newId: number) => void
}

type ActionItem = Omit<Extract<MenuItem, { onSelect: unknown }>, 'key'>

/** Display order of the actions; groups are separated by a divider in the menu. */
const GROUPS: AdBlockAction[][] = [
  ['edit', 'statistics', 'copy'],
  ['pause', 'activate', 'restore', 'archive'],
  ['delete'],
]

/** The "Action" column: row menu (built from `adBlockActions(status)`) plus archive / delete confirmations. */
export function AdBlockRowActions({ adBlock, onCopied }: AdBlockRowActionsProps) {
  const t = useTranslations('adblocks')
  const tc = useTranslations('common')
  const router = useRouter()
  const toast = useToast()
  const copyAdBlock = useDemo((s) => s.copyAdBlock)
  const adBlockAction = useDemo((s) => s.adBlockAction)
  const deleteAdBlock = useDemo((s) => s.deleteAdBlock)
  const [confirm, setConfirm] = useState<'archive' | 'delete' | null>(null)

  const { id, format } = adBlock

  const make: Record<AdBlockAction, ActionItem> = {
    edit: {
      label: t('actions.edit'),
      icon: <Pencil />,
      onSelect: () => router.push(`/advertiser/${format}/edit/?id=${id}`),
    },
    statistics: {
      label: t('actions.statistics'),
      icon: <ChartColumn />,
      onSelect: () => router.push(`/advertiser/statistics/${format}/?adBlock=${id}`),
    },
    copy: {
      label: t('actions.copy'),
      icon: <Copy />,
      onSelect: () => {
        const newId = copyAdBlock(id, tc('copySuffix'))
        if (!newId) return
        toast.show({ kind: 'success', text: t('toast.copied') })
        onCopied?.(newId)
      },
    },
    pause: {
      label: t('actions.pause'),
      icon: <Pause />,
      onSelect: () => {
        adBlockAction(id, 'pause')
        toast.show({ kind: 'success', text: t('toast.paused') })
      },
    },
    activate: {
      label: t('actions.activate'),
      icon: <Play />,
      onSelect: () => {
        adBlockAction(id, 'activate')
        toast.show({ kind: 'success', text: t('toast.activated') })
      },
    },
    restore: {
      label: t('actions.restore'),
      icon: <ArchiveRestore />,
      onSelect: () => {
        adBlockAction(id, 'restore')
        toast.show({ kind: 'success', text: t('toast.restored') })
      },
    },
    archive: {
      label: t('actions.archive'),
      icon: <Archive />,
      onSelect: () => setConfirm('archive'),
    },
    delete: {
      label: t('actions.delete'),
      icon: <Trash2 />,
      danger: true,
      onSelect: () => setConfirm('delete'),
    },
  }

  const allowed = new Set(adBlockActions(adBlock.status))
  const items: MenuItem[] = []
  GROUPS.forEach((group, gi) => {
    const present = group.filter((a) => allowed.has(a))
    if (present.length === 0) return
    if (items.length > 0) items.push({ type: 'separator', key: `sep-${gi}` })
    for (const a of present) items.push({ key: a, ...make[a] })
  })

  const menuLabel = t('actions.menu', { title: adBlock.title })

  return (
    <>
      <Menu
        align="end"
        aria-label={menuLabel}
        items={items}
        trigger={(p) => <IconButton {...p} icon={<Ellipsis />} label={menuLabel} variant="ghost" />}
      />
      <ConfirmDialog
        open={confirm === 'archive'}
        title={t('archive.title')}
        text={t('archive.text', { title: adBlock.title })}
        confirmLabel={t('archive.confirm')}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null)
          adBlockAction(id, 'archive')
          toast.show({ kind: 'success', text: t('toast.archived') })
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        danger
        title={t('delete.title')}
        text={t('delete.text', { title: adBlock.title })}
        confirmLabel={t('delete.confirm')}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null)
          deleteAdBlock(id)
          toast.show({ kind: 'success', text: t('toast.deleted') })
        }}
      />
    </>
  )
}
