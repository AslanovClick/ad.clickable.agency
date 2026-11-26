'use client'

import { useId } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from './IconButton'
import { cx } from './internal/cx'
import styles from './Pagination.module.css'

export type PageSize = 10 | 50 | 100
export const PAGE_SIZES: readonly PageSize[] = [10, 50, 100]

export interface PaginationProps {
  /** 1-based current page. */
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  /** Renders the "Rows per page" switcher when given. */
  onPageSizeChange?: (size: PageSize) => void
  pageSizeOptions?: readonly PageSize[]
  className?: string
}

/** Page list with ellipses: 1 … 4 5 6 … 12 */
function pageList(page: number, count: number): Array<number | 'gap'> {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const out: Array<number | 'gap'> = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(count - 1, page + 1)
  if (start > 2) out.push('gap')
  for (let p = start; p <= end; p++) out.push(p)
  if (end < count - 1) out.push('gap')
  out.push(count)
  return out
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = PAGE_SIZES,
  className,
}: PaginationProps) {
  const t = useTranslations('common')
  const locale = useLocale()
  const sizeId = useId()
  const count = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), count)
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(total, current * pageSize)
  const nf = new Intl.NumberFormat(locale === 'uk' ? 'uk-UA' : 'en-US')

  return (
    <nav className={cx(styles.root, className)} aria-label={t('pagination')}>
      {onPageSizeChange && (
        <div className={styles.size}>
          <label htmlFor={sizeId} className={styles.sizeLabel}>
            {t('rowsPerPage')}
          </label>
          <span className={styles.sizeSelectWrap}>
            <select
              id={sizeId}
              className={styles.sizeSelect}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value) as PageSize)}
            >
              {pageSizeOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </span>
        </div>
      )}
      <p className={styles.range}>
        {t('pageRange', { from: nf.format(from), to: nf.format(to), total: nf.format(total) })}
      </p>
      <div className={styles.pages}>
        <IconButton
          icon={<ChevronLeft />}
          label={t('prevPage')}
          size="sm"
          variant="ghost"
          disabled={current <= 1}
          onClick={() => onPageChange(current - 1)}
        />
        <ul className={styles.list}>
          {pageList(current, count).map((p, i) =>
            p === 'gap' ? (
              <li key={`gap-${i}`} className={styles.gap} aria-hidden="true">
                …
              </li>
            ) : (
              <li key={p}>
                <button
                  type="button"
                  className={cx(styles.page, p === current && styles.current)}
                  aria-current={p === current ? 'page' : undefined}
                  aria-label={t('pageN', { page: p })}
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              </li>
            ),
          )}
        </ul>
        <IconButton
          icon={<ChevronRight />}
          label={t('nextPage')}
          size="sm"
          variant="ghost"
          disabled={current >= count}
          onClick={() => onPageChange(current + 1)}
        />
      </div>
    </nav>
  )
}
