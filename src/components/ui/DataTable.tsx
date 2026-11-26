'use client'

import { useMemo, useState, type CSSProperties, type Key, type ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { Pagination, PAGE_SIZES, type PageSize } from './Pagination'
import { Skeleton } from './Skeleton'
import { cx } from './internal/cx'
import styles from './DataTable.module.css'

export interface DataTableColumn<R> {
  key: string
  header: ReactNode
  align?: 'left' | 'right'
  sortable?: boolean
  render: (r: R) => ReactNode
  /** Value used for sorting; falls back to `row[key]` when it is a string or number. */
  sortValue?: (r: R) => string | number
  /** CSS width of the column (e.g. 80, '30%'). */
  width?: number | string
  /** Extra class for this column's cells. */
  className?: string
}

export type SortDir = 'asc' | 'desc'

export interface DataTableProps<R> {
  columns: DataTableColumn<R>[]
  rows: R[]
  /**
   * Sticky totals row: pass the `<td>` cells (one per column, or use colSpan).
   * Add `data-align="right"` to a cell to right-align it.
   */
  footer?: ReactNode
  /** Initial page size (default 10); the switcher offers 10 / 50 / 100. */
  pageSize?: PageSize
  /** Rendered in the body when `rows` is empty (and not loading). */
  empty: ReactNode
  /** Skeleton rows instead of data. */
  loading?: boolean
  rowKey?: (r: R, index: number) => Key
  /** Makes rows clickable (cursor, Enter key). Buttons inside should stopPropagation. */
  onRowClick?: (r: R) => void
  rowClassName?: (r: R) => string | undefined
  defaultSort?: { key: string; dir: SortDir }
  /** Max height of the scroll area; header and footer stick inside it. Default min(72vh, 760px). */
  maxHeight?: number | string
  /** Own border + radius (default true). Set false inside a Card with padding="none". */
  framed?: boolean
  'aria-label'?: string
  className?: string
}

function readSortValue<R>(col: DataTableColumn<R>, row: R): string | number | null {
  if (col.sortValue) return col.sortValue(row)
  const raw = (row as Record<string, unknown>)[col.key]
  return typeof raw === 'string' || typeof raw === 'number' ? raw : null
}

/**
 * Client-side sorted + paginated table. Click a sortable header: ascending,
 * click again: descending. Sticky header and totals footer, horizontal scroll
 * on narrow screens.
 */
export function DataTable<R>({
  columns,
  rows,
  footer,
  pageSize: initialPageSize = 10,
  empty,
  loading = false,
  rowKey,
  onRowClick,
  rowClassName,
  defaultSort,
  maxHeight = 'min(72vh, 760px)',
  framed = true,
  'aria-label': ariaLabel,
  className,
}: DataTableProps<R>) {
  const locale = useLocale()
  const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>(defaultSort ?? null)
  const [pageSize, setPageSize] = useState<PageSize>(initialPageSize)
  const [page, setPage] = useState(1)

  // Back to page 1 when the data set changes size (filters applied).
  const [prevLength, setPrevLength] = useState(rows.length)
  if (rows.length !== prevLength) {
    setPrevLength(rows.length)
    setPage(1)
  }

  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.key === sort.key)
    if (!col) return rows
    const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
    const factor = sort.dir === 'asc' ? 1 : -1
    return rows
      .map((row, index) => ({ row, index, v: readSortValue(col, row) }))
      .sort((a, b) => {
        if (a.v === null || b.v === null) {
          if (a.v === b.v) return a.index - b.index
          return a.v === null ? 1 : -1
        }
        let d: number
        if (typeof a.v === 'number' && typeof b.v === 'number') d = a.v - b.v
        else d = collator.compare(String(a.v), String(b.v))
        return d !== 0 ? d * factor : a.index - b.index
      })
      .map((x) => x.row)
  }, [rows, sort, columns, locale])

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pageCount)
  const pageRows = sorted.slice((current - 1) * pageSize, current * pageSize)
  const showPager = !loading && rows.length > PAGE_SIZES[0]

  const onSort = (key: string) => {
    setSort((s) => (s && s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
    setPage(1)
  }

  const scrollStyle: CSSProperties = { maxHeight }

  return (
    <div className={cx(styles.root, framed && styles.framed, className)}>
      <div className={styles.scroll} style={scrollStyle}>
        <table className={styles.table} aria-label={ariaLabel} aria-busy={loading || undefined}>
          <thead>
            <tr>
              {columns.map((col) => {
                const active = sort?.key === col.key
                const ariaSort = active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={col.sortable ? (ariaSort ?? 'none') : undefined}
                    className={cx(styles.th, col.align === 'right' && styles.right, col.className)}
                    style={col.width != null ? { width: col.width } : undefined}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        className={cx(styles.sortBtn, active && styles.sortActive)}
                        onClick={() => onSort(col.key)}
                      >
                        <span>{col.header}</span>
                        <span className={styles.sortIcon} aria-hidden="true">
                          {active ? sort!.dir === 'asc' ? <ArrowUp /> : <ArrowDown /> : <ChevronsUpDown />}
                        </span>
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: Math.min(pageSize, 6) }, (_, i) => (
                <tr key={`sk-${i}`} className={styles.skeletonRow}>
                  {columns.map((col, j) => (
                    <td key={col.key} className={cx(styles.td, col.align === 'right' && styles.right)}>
                      <Skeleton
                        width={j === 0 ? '70%' : col.align === 'right' ? '48%' : `${55 + ((i * 7 + j * 13) % 35)}%`}
                        height={10}
                        style={col.align === 'right' ? { marginLeft: 'auto' } : undefined}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className={styles.emptyCell}>
                  {empty}
                </td>
              </tr>
            ) : (
              pageRows.map((row, i) => (
                <tr
                  key={rowKey ? rowKey(row, i) : (current - 1) * pageSize + i}
                  className={cx(styles.tr, onRowClick && styles.clickable, rowClassName?.(row))}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key === 'Enter' && e.target === e.currentTarget) onRowClick(row)
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={cx(styles.td, col.align === 'right' && styles.right, col.className)}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
          {footer != null && !loading && rows.length > 0 && (
            <tfoot>
              <tr className={styles.footRow}>{footer}</tr>
            </tfoot>
          )}
        </table>
      </div>
      {showPager && (
        <div className={styles.pager}>
          <Pagination
            page={current}
            pageSize={pageSize}
            total={sorted.length}
            onPageChange={setPage}
            onPageSizeChange={(s) => {
              setPageSize(s)
              setPage(1)
            }}
          />
        </div>
      )}
    </div>
  )
}
