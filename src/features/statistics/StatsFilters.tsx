'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { SlidersHorizontal, X } from 'lucide-react'
import { Button, Checkbox, Drawer, Field, MultiSelect, TextInput } from '@/components/ui'
import { REGIONS } from '@/lib/data/reference'
import type { AdBlock, Campaign, Region } from '@/lib/data/types'
import { regionKey } from '../shared/geo'
import type { StatsType } from './columns'
import { EMPTY_STATS_FILTERS, type StatsFilterValue } from './useStatsQuery'
import type { StatsLabels } from './useStatsLabels'
import styles from './StatsFilters.module.css'

/**
 * "1024, 2048" -> [1024, 2048]; empty -> []; any part that is not a whole
 * positive number ("12a", "1.5", "-3") -> null (validation.number).
 */
export function parsePlaceIds(raw: string): number[] | null {
  const parts = raw
    .split(/[,;\s]+/)
    .map((p) => p.trim())
    .filter(Boolean)
  const out: number[] = []
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null
    const n = Number(p)
    if (!Number.isSafeInteger(n)) return null
    if (!out.includes(n)) out.push(n)
  }
  return out
}

export function activeFilterCount(f: StatsFilterValue): number {
  return f.campaignIds.length + f.adBlockIds.length + f.places.length + f.regions.length
}

export interface StatsFiltersProps {
  type: StatsType
  value: StatsFilterValue
  onApply: (f: StatsFilterValue) => void
  campaigns: Campaign[]
  /** Ad blocks of the page's format (unused on Summary). */
  adBlocks: AdBlock[]
  disabled?: boolean
}

/** "Filters" button + right drawer (Campaign, Ad block, Place ID, Geo); applies on Show. */
export function StatsFilters({ type, value, onApply, campaigns, adBlocks, disabled }: StatsFiltersProps) {
  const t = useTranslations('statistics.filters')
  const tv = useTranslations('validation')
  const tr = useTranslations('form.regions')
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<StatsFilterValue>(value)
  const [placeRaw, setPlaceRaw] = useState('')
  const [placeError, setPlaceError] = useState(false)
  const count = activeFilterCount(value)

  const openDrawer = () => {
    setDraft(value)
    setPlaceRaw(value.places.join(', '))
    setPlaceError(false)
    setOpen(true)
  }

  const campaignOptions = useMemo(
    () => campaigns.map((c) => ({ value: c.id, label: c.title, hint: `#${c.id}` })),
    [campaigns],
  )
  const blockOptions = useMemo(() => {
    const byCampaign = draft.campaignIds.length ? new Set(draft.campaignIds) : null
    return adBlocks
      .filter((b) => !byCampaign || byCampaign.has(b.campaignId) || draft.adBlockIds.includes(b.id))
      .map((b) => ({ value: b.id, label: b.title, hint: `#${b.id}` }))
  }, [adBlocks, draft.campaignIds, draft.adBlockIds])

  const show = () => {
    const places = parsePlaceIds(placeRaw)
    if (places === null) {
      setPlaceError(true)
      return
    }
    onApply({ ...draft, places })
    setOpen(false)
  }

  const clearAll = () => {
    setDraft(EMPTY_STATS_FILTERS)
    setPlaceRaw('')
    setPlaceError(false)
  }

  const toggleRegion = (r: Region, on: boolean) =>
    setDraft((d) => ({ ...d, regions: on ? REGIONS.filter((x) => x === r || d.regions.includes(x)) : d.regions.filter((x) => x !== r) }))

  return (
    <>
      <Button
        variant="secondary"
        icon={<SlidersHorizontal aria-hidden="true" />}
        onClick={openDrawer}
        disabled={disabled}
        aria-haspopup="dialog"
      >
        {t('button')}
        {count > 0 && <span className={styles.count}>{count}</span>}
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={t('title')}
        eyebrow={t('eyebrow')}
        width={440}
        footer={
          <div className={styles.footer}>
            <Button variant="ghost" onClick={clearAll}>
              {t('clearAll')}
            </Button>
            <Button variant="dark" onClick={show}>
              {t('show')}
            </Button>
          </div>
        }
      >
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault()
            show()
          }}
          noValidate
        >
          <Field label={t('campaign')}>
            <MultiSelect
              options={campaignOptions}
              value={draft.campaignIds}
              onChange={(campaignIds) => setDraft((d) => ({ ...d, campaignIds }))}
              placeholder={t('campaignPlaceholder')}
              maxChips={4}
            />
          </Field>
          {type !== 'summary' && (
            <Field label={t('adBlock')}>
              <MultiSelect
                options={blockOptions}
                value={draft.adBlockIds}
                onChange={(adBlockIds) => setDraft((d) => ({ ...d, adBlockIds }))}
                placeholder={t('adBlockPlaceholder')}
                maxChips={4}
              />
            </Field>
          )}
          <Field label={t('place')} hint={t('placeHint')} error={placeError ? tv('number') : undefined}>
            <TextInput
              value={placeRaw}
              inputMode="numeric"
              autoComplete="off"
              placeholder={t('placePlaceholder')}
              onChange={(e) => {
                setPlaceRaw(e.target.value)
                if (placeError) setPlaceError(parsePlaceIds(e.target.value) === null)
              }}
            />
          </Field>
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>{t('geo')}</legend>
            <div className={styles.regions}>
              {REGIONS.map((r) => (
                <Checkbox
                  key={r}
                  label={tr(regionKey(r))}
                  checked={draft.regions.includes(r)}
                  onChange={(on) => toggleRegion(r, on)}
                />
              ))}
            </div>
          </fieldset>
        </form>
      </Drawer>
    </>
  )
}

export interface FilterChipsProps {
  value: StatsFilterValue
  onChange: (f: StatsFilterValue) => void
  labels: StatsLabels
  disabled?: boolean
}

/** Applied filters as removable chips under the toolbar. */
export function FilterChips({ value, onChange, labels, disabled }: FilterChipsProps) {
  const t = useTranslations('statistics.filters')
  const tc = useTranslations('common')
  const tr = useTranslations('form.regions')
  if (activeFilterCount(value) === 0) return null

  const chips: { key: string; group: string; label: string; remove: () => StatsFilterValue }[] = [
    ...value.campaignIds.map((id) => ({
      key: `c${id}`,
      group: t('chipCampaign'),
      label: labels.campaignName(id),
      remove: () => ({ ...value, campaignIds: value.campaignIds.filter((x) => x !== id) }),
    })),
    ...value.adBlockIds.map((id) => ({
      key: `b${id}`,
      group: t('chipAdBlock'),
      label: labels.adBlockName(id),
      remove: () => ({ ...value, adBlockIds: value.adBlockIds.filter((x) => x !== id) }),
    })),
    ...value.places.map((p) => ({
      key: `p${p}`,
      group: t('chipPlace'),
      label: String(p),
      remove: () => ({ ...value, places: value.places.filter((x) => x !== p) }),
    })),
    ...value.regions.map((r) => ({
      key: `r${r}`,
      group: t('chipGeo'),
      label: tr(regionKey(r)),
      remove: () => ({ ...value, regions: value.regions.filter((x) => x !== r) }),
    })),
  ]

  return (
    <ul className={styles.chips} aria-label={t('active')}>
      {chips.map((c) => (
        <li key={c.key} className={styles.chip}>
          <span className={styles.chipGroup}>{c.group}</span>
          <span className={styles.chipLabel}>{c.label}</span>
          <button
            type="button"
            className={styles.chipRemove}
            aria-label={tc('removeItem', { label: `${c.group}: ${c.label}` })}
            onClick={() => onChange(c.remove())}
            disabled={disabled}
          >
            <X aria-hidden="true" />
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          className={styles.clearChips}
          onClick={() => onChange(EMPTY_STATS_FILTERS)}
          disabled={disabled}
        >
          {t('clearAll')}
        </button>
      </li>
    </ul>
  )
}
