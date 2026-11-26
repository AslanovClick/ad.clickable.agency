'use client'

import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ListTree } from 'lucide-react'
import { Button, Field, Modal, MultiSelect, TreeChecklist, type TreeNode } from '@/components/ui'
import { COUNTRIES, countriesByRegion, REGIONS } from '@/lib/data/reference'
import { regionKey, useCountryNames } from '../../shared/geo'
import { useFormReadOnly } from './readOnly'
import styles from './GeoPicker.module.css'

export { regionKey, useCountryNames }

export interface GeoPickerProps {
  /** ISO codes; [] = all countries. */
  value: string[]
  onChange: (value: string[]) => void
}

/**
 * Countries: a search field with chips plus "Browse", which opens a region → countries
 * tree. Changes in the tree apply immediately. Empty selection = all countries.
 */
export function GeoPicker({ value, onChange }: GeoPickerProps) {
  const t = useTranslations('form')
  const locale = useLocale()
  const readOnly = useFormReadOnly()
  const names = useCountryNames()
  const [open, setOpen] = useState(false)

  const options = useMemo(
    () =>
      COUNTRIES.map((c) => ({ value: c.code, label: names.get(c.code) ?? c.title, hint: c.code })).sort(
        (a, b) => a.label.localeCompare(b.label, locale),
      ),
    [names, locale],
  )

  const tree = useMemo<TreeNode[]>(() => {
    const byRegion = countriesByRegion()
    return REGIONS.filter((r) => byRegion[r]?.length).map((r) => ({
      id: `region:${r}`,
      label: t(`regions.${regionKey(r)}`),
      children: byRegion[r]
        .map((c) => ({ id: c.code, label: names.get(c.code) ?? c.title }))
        .sort((a, b) => a.label.localeCompare(b.label, locale)),
    }))
  }, [names, locale, t])

  return (
    <>
      <Field label={t('geo')} id="adblock-geo" hint={t('geoHint')}>
        <div className={styles.row}>
          <MultiSelect
            options={options}
            value={value}
            onChange={onChange}
            placeholder={t('geoPlaceholder')}
            maxChips={6}
            disabled={readOnly}
            className={styles.select}
          />
          <Button
            type="button"
            variant="secondary"
            icon={<ListTree aria-hidden="true" />}
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            className={styles.browse}
          >
            {t('browse')}
          </Button>
        </div>
      </Field>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('geoModalTitle')}
        description={t('geoModalText')}
        footer={
          <Button type="button" variant="dark" onClick={() => setOpen(false)}>
            {t('done')}
          </Button>
        }
      >
        <TreeChecklist
          tree={tree}
          value={value}
          onChange={onChange}
          searchable
          defaultExpanded={false}
          maxHeight="min(52vh, 480px)"
          disabled={readOnly}
          aria-label={t('geo')}
        />
      </Modal>
    </>
  )
}
