'use client'

import { useId, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { TreeChecklist, type TreeNode } from '@/components/ui'
import { CATEGORY_TREE } from '@/lib/data/reference'
import { useFormReadOnly } from './readOnly'
import css from './sections.module.css'

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Category tree: Adult (Adult) / Mainstream (music, IAB - Other); leaf ids are `Parent/leaf`. */
export const CATEGORY_NODES: TreeNode[] = Object.entries(CATEGORY_TREE).map(([parent, leaves]) => ({
  id: parent,
  label: parent,
  children: leaves.map((leaf) => ({ id: `${parent}/${leaf}`, label: capitalize(leaf) })),
}))

/** Leaf id -> display label ("Mainstream/music" -> "Music"). */
export function categoryLabel(id: string): string {
  const leaf = id.slice(id.indexOf('/') + 1)
  return capitalize(leaf)
}

export interface CategoryPickerProps {
  /** Leaf ids; [] = all categories. */
  value: string[]
  onChange: (value: string[]) => void
}

export function CategoryPicker({ value, onChange }: CategoryPickerProps) {
  const t = useTranslations('form')
  const readOnly = useFormReadOnly()
  const labelId = useId()
  const tree = useMemo(() => CATEGORY_NODES, [])
  return (
    <div className={css.sub} role="group" aria-labelledby={labelId}>
      <p className={css.label} id={labelId}>
        {t('category')}
      </p>
      <TreeChecklist
        tree={tree}
        value={value}
        onChange={onChange}
        showToolbar={false}
        disabled={readOnly}
        aria-label={t('category')}
      />
      <p className={css.hint}>{t('categoryHint')}</p>
    </div>
  )
}
