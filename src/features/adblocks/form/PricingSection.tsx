'use client'

import type { CSSProperties } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Info } from 'lucide-react'
import { Field, NumberInput, Select, Tooltip } from '@/components/ui'
import { cx } from '@/components/ui/internal/cx'
import type { Locale } from '@/i18n/routing'
import { FORMATS, RECOMMENDED_PRICE } from '@/lib/data/formats'
import { fmtMoney } from '@/lib/format'
import { parseNumber } from '@/lib/validation'
import { useFormReadOnly } from './readOnly'
import type { AdBlockSectionProps } from './useAdBlockDraft'
import css from './sections.module.css'
import styles from './PricingSection.module.css'

type BidLevel = 'low' | 'ok' | 'high'

function bidLevel(price: number, [lo, hi]: [number, number]): BidLevel {
  if (price < lo) return 'low'
  if (price > hi) return 'high'
  return 'ok'
}

/** Work type + price in USD, with the recommended range and where the bid sits in it. */
export function PricingSection({ format, draft, set, errors }: AdBlockSectionProps) {
  const t = useTranslations('form')
  const tv = useTranslations('validation')
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const readOnly = useFormReadOnly()
  const workTypes = FORMATS[format].workTypes
  const range = RECOMMENDED_PRICE[format][draft.workType]
  const price = parseNumber(draft.priceRaw)
  const hasPrice = draft.priceRaw.trim() !== '' && price !== null && price > 0

  const recommended = range
    ? t('recommended', { from: fmtMoney(range[0], locale), to: fmtMoney(range[1], locale) })
    : null

  const help = (
    <ul className={css.tipList}>
      {workTypes.map((w) => (
        <li key={w}>{t(`workTypeHelp.${w}`)}</li>
      ))}
    </ul>
  )

  // Scale: 0 … 1.5 × top of the range; the recommended band and the bid marker sit on it.
  const max = range ? range[1] * 1.5 : 1
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`
  const level = range && hasPrice ? bidLevel(price, range) : null

  return (
    <div className={css.stack}>
      <div className={css.row2}>
        <Field
          label={t('workType')}
          id="adblock-workType"
          required
          labelAside={
            <Tooltip content={help}>
              <button type="button" className={css.info} aria-label={t('workTypeHelpLabel')}>
                <Info aria-hidden="true" />
              </button>
            </Tooltip>
          }
          hint={t(`workTypeHelp.${draft.workType}`)}
        >
          <Select
            name="workType"
            options={workTypes.map((w) => ({ value: w, label: t(`workTypes.${w}`) }))}
            value={draft.workType}
            disabled={readOnly}
            onChange={(v) => set('workType', v)}
          />
        </Field>
        <Field
          label={t('price')}
          id="adblock-price"
          required
          error={errors.price ? tv(errors.price, { min: fmtMoney(0.01, locale) }) : undefined}
          hint={t(`priceUnit.${draft.workType}`)}
        >
          <NumberInput
            name="price"
            value={draft.priceRaw}
            prefix="$"
            suffix={t('currency')}
            placeholder={locale === 'uk' ? '0,00' : '0.00'}
            autoComplete="off"
            disabled={readOnly}
            onChange={(e) => set('priceRaw', e.target.value)}
          />
        </Field>
      </div>

      {range && (
        <div className={styles.meter}>
          <div className={styles.meterHead}>
            <span className={styles.recommended}>{recommended}</span>
            {level && (
              <span className={cx(styles.level, styles[level])}>
                <span className={styles.levelDot} aria-hidden="true" />
                {t(`bid.${level}`)}
              </span>
            )}
          </div>
          <div className={styles.track} aria-hidden="true">
            <span
              className={styles.band}
              style={{ left: pct(range[0]), width: `calc(${pct(range[1])} - ${pct(range[0])})` } as CSSProperties}
            />
            {level && <span className={cx(styles.marker, styles[level])} style={{ left: pct(price!) }} />}
          </div>
          <div className={styles.scale} aria-hidden="true">
            <span style={{ left: pct(range[0]) }}>{fmtMoney(range[0], locale)}</span>
            <span style={{ left: pct(range[1]) }}>{fmtMoney(range[1], locale)}</span>
          </div>
        </div>
      )}
    </div>
  )
}
