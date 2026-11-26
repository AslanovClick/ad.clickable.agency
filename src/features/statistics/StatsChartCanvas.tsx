'use client'

import { useId, useMemo, useState } from 'react'
import { parseISO } from 'date-fns'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { StatRow } from '@/lib/data/stats'
import { fmtDate } from '@/lib/format'
import type { ChartMetric } from './StatsChart'
import type { StatsLabels } from './useStatsLabels'
import styles from './StatsChart.module.css'

interface Tokens {
  accent: string
  ink: string
  line: string
  faint: string
}

/** Reads the colour tokens once (SVG attributes cannot use CSS variables reliably). */
function readTokens(): Tokens {
  const fallback = { accent: '#ff1923', ink: '#0a0a0a', line: 'rgba(10,10,10,.10)', faint: 'rgba(10,10,10,.38)' }
  if (typeof window === 'undefined') return fallback
  const cs = getComputedStyle(document.documentElement)
  const v = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb
  return {
    accent: v('--color-accent', fallback.accent),
    ink: v('--color-text', fallback.ink),
    line: v('--color-line', fallback.line),
    faint: v('--color-text-faint', fallback.faint),
  }
}

interface Point {
  date: string
  value: number
}

interface TooltipBodyProps {
  active?: boolean
  payload?: readonly { payload?: Point }[]
  metric: ChartMetric
  labels: StatsLabels
}

function TooltipBody({ active, payload, metric, labels }: TooltipBodyProps) {
  const p = payload?.[0]?.payload
  if (!active || !p) return null
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipDate}>{fmtDate(p.date, labels.locale)}</p>
      <p className={styles.tooltipRow}>
        <span>{labels.column(metric)}</span>
        <span className={styles.tooltipValue}>{labels.metricText(metric, p.value)}</span>
      </p>
    </div>
  )
}

export interface StatsChartCanvasProps {
  series: StatRow[]
  metric: ChartMetric
  labels: StatsLabels
}

export default function StatsChartCanvas({ series, metric, labels }: StatsChartCanvasProps) {
  const [tokens] = useState(readTokens)
  const gradientId = `stats-fill-${useId().replace(/:/g, '')}`
  const color = metric === 'costs' ? tokens.accent : tokens.ink
  const tag = labels.locale === 'uk' ? 'uk-UA' : 'en-US'

  const data = useMemo<Point[]>(
    () => series.map((r) => ({ date: String(r.key.date), value: r[metric] })),
    [series, metric],
  )

  const tickDate = useMemo(() => new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' }), [tag])
  const compact = useMemo(
    () =>
      metric === 'costs'
        ? new Intl.NumberFormat(tag, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', notation: 'compact', maximumFractionDigits: 1 })
        : new Intl.NumberFormat(tag, { notation: 'compact', maximumFractionDigits: 1 }),
    [tag, metric],
  )

  const fewPoints = data.length <= 2
  const axisTick = { fill: tokens.faint, fontSize: 12 }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={metric === 'costs' ? 0.16 : 0.1} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={tokens.line} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={{ stroke: tokens.line }}
          tick={axisTick}
          tickMargin={10}
          minTickGap={28}
          tickFormatter={(d: string) => tickDate.format(parseISO(d))}
        />
        <YAxis
          width={labels.locale === 'uk' ? 78 : 56}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          tickMargin={6}
          allowDecimals={metric === 'costs'}
          tickFormatter={(v: number) => compact.format(v)}
        />
        <Tooltip
          cursor={{ stroke: tokens.faint, strokeWidth: 1, strokeDasharray: '3 3' }}
          content={(p) => (
            <TooltipBody
              active={p.active}
              payload={p.payload as TooltipBodyProps['payload']}
              metric={metric}
              labels={labels}
            />
          )}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          dot={fewPoints ? { r: 4, fill: color, strokeWidth: 0 } : false}
          activeDot={{ r: 5, fill: color, stroke: '#fff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
