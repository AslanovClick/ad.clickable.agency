'use client'

import { useMemo, useState, type CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronRight, Search } from 'lucide-react'
import { Checkbox } from './Checkbox'
import { TextInput } from './TextInput'
import { cx } from './internal/cx'
import { matchesQuery } from './internal/match'
import styles from './TreeChecklist.module.css'

export interface TreeLeaf {
  id: string
  label: string
}

export interface TreeNode {
  id: string
  label: string
  /** Without children the node itself is a leaf. */
  children?: TreeLeaf[]
}

export interface TreeChecklistProps {
  tree: TreeNode[]
  /** Checked leaf ids (parents are derived). */
  value: string[]
  onChange: (value: string[]) => void
  /** Search box above the tree (word-prefix match on parents and leaves). */
  searchable?: boolean
  /** Groups start expanded (default true). Searching always expands matches. */
  defaultExpanded?: boolean
  /** Max height of the scroll area (CSS length; default none). */
  maxHeight?: number | string
  /** "Select all / Clear" toolbar (default true). */
  showToolbar?: boolean
  /** Checkboxes and toolbar disabled (groups can still be expanded and searched). */
  disabled?: boolean
  'aria-label'?: string
  className?: string
}

function leavesOf(node: TreeNode): string[] {
  return node.children ? node.children.map((c) => c.id) : [node.id]
}

/**
 * Two-level checklist. A parent is checked when all its children are,
 * indeterminate when some are; clicking it checks / unchecks all children.
 * All boxes are native checkboxes (Tab / Space).
 */
export function TreeChecklist({
  tree,
  value,
  onChange,
  searchable = false,
  defaultExpanded = true,
  maxHeight,
  showToolbar = true,
  disabled = false,
  'aria-label': ariaLabel,
  className,
}: TreeChecklistProps) {
  const t = useTranslations('common')
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(
    () => new Set(defaultExpanded ? [] : tree.filter((n) => n.children?.length).map((n) => n.id)),
  )
  const checked = useMemo(() => new Set(value), [value])
  const allLeaves = useMemo(() => tree.flatMap(leavesOf), [tree])

  const visible = useMemo(() => {
    if (!query.trim()) return tree
    const out: TreeNode[] = []
    for (const node of tree) {
      if (matchesQuery(node.label, query)) {
        out.push(node)
        continue
      }
      const kids = node.children?.filter((c) => matchesQuery(c.label, query))
      if (kids && kids.length) out.push({ ...node, children: kids })
    }
    return out
  }, [tree, query])

  const setLeaves = (ids: string[], on: boolean) => {
    if (on) {
      const add = ids.filter((id) => !checked.has(id))
      onChange([...value, ...add])
    } else {
      const drop = new Set(ids)
      onChange(value.filter((id) => !drop.has(id)))
    }
  }

  const toggleCollapsed = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const searching = query.trim() !== ''
  const selectedCount = allLeaves.filter((id) => checked.has(id)).length
  const scrollStyle: CSSProperties | undefined = maxHeight != null ? { maxHeight } : undefined

  return (
    <div className={cx(styles.root, className)}>
      {(searchable || showToolbar) && (
        <div className={styles.top}>
          {searchable && (
            <TextInput
              size="sm"
              icon={<Search />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search')}
              aria-label={t('search')}
              className={styles.search}
            />
          )}
          {showToolbar && (
            <div className={styles.toolbar}>
              <span className={styles.count}>{t('selectedCount', { count: selectedCount })}</span>
              <span className={styles.toolbarActions}>
                <button
                  type="button"
                  className={styles.link}
                  onClick={() => setLeaves(allLeaves, true)}
                  disabled={disabled || selectedCount === allLeaves.length}
                >
                  {t('selectAll')}
                </button>
                <button
                  type="button"
                  className={styles.link}
                  onClick={() => onChange([])}
                  disabled={disabled || value.length === 0}
                >
                  {t('clear')}
                </button>
              </span>
            </div>
          )}
        </div>
      )}

      <div className={styles.scroll} style={scrollStyle}>
        {visible.length === 0 ? (
          <p className={styles.empty}>{t('noResults')}</p>
        ) : (
          <ul className={styles.tree} role="list" aria-label={ariaLabel}>
            {visible.map((node) => {
              const fullLeaves = leavesOf(tree.find((n) => n.id === node.id) ?? node)
              const on = fullLeaves.filter((id) => checked.has(id)).length
              const all = on === fullLeaves.length && on > 0
              const some = on > 0 && !all
              const hasKids = !!node.children?.length
              const expanded = hasKids && (searching || !collapsed.has(node.id))
              return (
                <li key={node.id} className={styles.group}>
                  <div className={cx(styles.row, styles.parentRow)}>
                    {hasKids ? (
                      <button
                        type="button"
                        className={cx(styles.expander, expanded && styles.expanded)}
                        aria-expanded={expanded}
                        aria-label={`${expanded ? t('collapse') : t('expand')}: ${node.label}`}
                        onClick={() => toggleCollapsed(node.id)}
                        disabled={searching}
                      >
                        <ChevronRight aria-hidden="true" />
                      </button>
                    ) : (
                      <span className={styles.expanderSpacer} />
                    )}
                    <Checkbox
                      checked={all}
                      indeterminate={some}
                      disabled={disabled}
                      onChange={() => setLeaves(fullLeaves, !all)}
                      label={node.label}
                      className={cx(styles.checkbox, hasKids && styles.parentLabel)}
                    />
                    {hasKids && (
                      <span className={cx(styles.badge, on > 0 && styles.badgeOn)} aria-hidden="true">
                        {on}/{fullLeaves.length}
                      </span>
                    )}
                  </div>
                  {expanded && (
                    <ul className={styles.children} role="list">
                      {node.children!.map((leaf) => (
                        <li key={leaf.id} className={styles.row}>
                          <Checkbox
                            checked={checked.has(leaf.id)}
                            disabled={disabled}
                            onChange={(c) => setLeaves([leaf.id], c)}
                            label={leaf.label}
                            className={styles.checkbox}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
