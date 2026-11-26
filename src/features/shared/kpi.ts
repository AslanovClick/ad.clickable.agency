/** Which direction of change is good for a KPI. Costs are `neutral`; CPC / CPM / eCPA are `lower`. */
export type KpiPolarity = 'higher' | 'lower' | 'neutral'

export type KpiTone = 'good' | 'bad' | 'neutral'

export interface KpiDelta {
  /** False when there is nothing to compare with (previous value 0 or missing). */
  hasPrev: boolean
  /** (cur - prev) / prev, rounded to 0.1 %. */
  ratio: number
  direction: 'up' | 'down' | 'flat'
  tone: KpiTone
  /** Display text without sign: "12.5%", or "> 999%" / "< −999%" when capped. */
  text: string
}

/** Deltas beyond ±999 % are shown as "> 999%" / "< −999%". */
export const DELTA_CAP = 9.99

/**
 * Change of a KPI against the previous equal period. `null` values (e.g. eCPA
 * without leads) and a previous value of 0 give `hasPrev: false`.
 */
export function kpiDelta(
  cur: number | null,
  prev: number | null,
  polarity: KpiPolarity,
  pct: Intl.NumberFormat,
): KpiDelta {
  if (cur === null || prev === null || !(prev > 0) || !Number.isFinite(cur)) {
    return { hasPrev: false, ratio: 0, direction: 'flat', tone: 'neutral', text: '' }
  }
  const ratio = Math.round(((cur - prev) / prev) * 1000) / 1000
  const direction = ratio > 0 ? 'up' : ratio < 0 ? 'down' : 'flat'
  let tone: KpiTone = 'neutral'
  if (polarity !== 'neutral' && direction !== 'flat') {
    tone = (direction === 'up') === (polarity === 'higher') ? 'good' : 'bad'
  }
  let text: string
  if (ratio > DELTA_CAP) text = `> ${pct.format(DELTA_CAP)}`
  else if (ratio < -DELTA_CAP) text = `< −${pct.format(DELTA_CAP)}`
  else text = pct.format(Math.abs(ratio))
  return { hasPrev: true, ratio, direction, tone, text }
}

/** Percent formatter for deltas (1 decimal) in the interface locale. */
export function deltaFormat(locale: string): Intl.NumberFormat {
  return new Intl.NumberFormat(locale === 'uk' ? 'uk-UA' : 'en-US', { style: 'percent', maximumFractionDigits: 1 })
}
