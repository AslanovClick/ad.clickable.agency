'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ChartColumn, Copy, Ellipsis, Pencil, Play, Plus, Power, Trash2 } from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { ConfirmDialog, IconButton, Menu, useToast, type MenuItem } from '@/components/ui'
import { useDemo } from '@/lib/data/store'
import type { Campaign } from '@/lib/data/types'

export interface CampaignRowActionsProps {
  campaign: Campaign
  adBlockCount: number
  /** Called with the id of the new copy (to highlight its row). */
  onCopied?: (newId: number) => void
}

/** The "Action" column: row menu plus the delete confirmation. */
export function CampaignRowActions({ campaign, adBlockCount, onCopied }: CampaignRowActionsProps) {
  const t = useTranslations('campaigns')
  const tc = useTranslations('common')
  const router = useRouter()
  const toast = useToast()
  const copyCampaign = useDemo((s) => s.copyCampaign)
  const toggleCampaign = useDemo((s) => s.toggleCampaign)
  const deleteCampaign = useDemo((s) => s.deleteCampaign)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const disabled = campaign.status === 'DISABLE'
  const id = campaign.id

  const items: MenuItem[] = [
    {
      key: 'edit',
      label: t('actions.edit'),
      icon: <Pencil />,
      onSelect: () => router.push(`/advertiser/campaign/edit/?id=${id}`),
    },
    {
      key: 'statistics',
      label: t('actions.statistics'),
      icon: <ChartColumn />,
      onSelect: () => router.push(`/advertiser/statistics/summary/?campaign=${id}`),
    },
    {
      key: 'copy',
      label: t('actions.copy'),
      icon: <Copy />,
      onSelect: () => {
        const newId = copyCampaign(id, tc('copySuffix'))
        if (!newId) return
        toast.show({ kind: 'success', text: t('toast.copied') })
        onCopied?.(newId)
      },
    },
    {
      key: 'add-block',
      label: t('actions.addAdBlock'),
      icon: <Plus />,
      onSelect: () => router.push(`/advertiser/campaign/traffic/?id=${id}`),
    },
    { type: 'separator', key: 'sep' },
    {
      key: 'toggle',
      label: disabled ? t('actions.enable') : t('actions.disable'),
      icon: disabled ? <Play /> : <Power />,
      onSelect: () => {
        toggleCampaign(id)
        toast.show({ kind: 'success', text: disabled ? t('toast.enabled') : t('toast.disabled') })
      },
    },
    {
      key: 'delete',
      label: t('actions.delete'),
      icon: <Trash2 />,
      danger: true,
      onSelect: () => setConfirmOpen(true),
    },
  ]

  return (
    <>
      <Menu
        align="end"
        aria-label={t('actions.menu', { title: campaign.title })}
        items={items}
        trigger={(p) => (
          <IconButton
            {...p}
            icon={<Ellipsis />}
            label={t('actions.menu', { title: campaign.title })}
            variant="ghost"
          />
        )}
      />
      <ConfirmDialog
        open={confirmOpen}
        danger
        title={t('delete.title')}
        text={t('delete.text', { title: campaign.title, count: adBlockCount })}
        confirmLabel={t('delete.confirm')}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
          deleteCampaign(id)
          toast.show({ kind: 'success', text: t('toast.deleted') })
        }}
      />
    </>
  )
}
