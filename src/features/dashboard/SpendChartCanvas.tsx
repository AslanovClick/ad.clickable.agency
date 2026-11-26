'use client'

import { useId, useMemo, useState } from 'react'
import { useLocale } from 'next-intl'
import { parseISO } from 'date-fns'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Locale } from '@/i18n/routing'
import { fmtDate, fmtMoney, fmtNumber } from '@/lib/format'
import { axisWidth, compactFormat, readChartTokens, tickDateFormat } from '../shared/chart'
import tip from '../shared/ChartTooltip.module.css'

interface Point {
  date: string
  costs: number
  clicks: number
}

interface TooltipBodyProps {
  active?: boolean
  payload?: readonly { payload?: Point }[]
  locale: Locale
  spentLabel: string
  clicksLabel: string
  colors: { spent: string; clicks: string }
}

function TooltipBody({ active, payload, locale, spentLabel, clicksLabel, colors }: TooltipBodyProps) {
  const p = payload?.[0]?.payload
  if (!active || !p) return null
  return (
    <div className={tip.tooltip}>
      <p className={tip.tooltipDate}>{fmtDate(p.date, locale)}</p>
      <p className={tip.tooltipRow}>
        <span className={tip.tooltipKey}>
          <span className={tip.tooltipSwatch} style={{ background: colors.spent }} />
          {spentLabel}
        </span>
        <span className={tip.tooltipValue}>{fmtMoney(p.costs, locale)}</span>
      </p>
      <p className={tip.tooltipRow}>
        <span className={tip.tooltipKey}>
          <span className={tip.tooltipSwatch} style={{ background: colors.clicks }} />
          {clicksLabel}
        </span>
        <span className={tip.tooltipValue}>{fmtNumber(p.clicks, locale)}</span>
      </p>
    </div>
  )
}

export interface SpendChartCanvasProps {
  series: Point[]
  spentLabel: string
  clicksLabel: string
}

export default function SpendChartCanvas({ series, spentLabel, clicksLabel }: SpendChartCanvasProps) {
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const [tokens] = useState(readChartTokens)
  const gradientId = `spend-fill-${useId().replace(/:/g, '')}`
  const tickDate = useMemo(() => tickDateFormat(locale), [locale])
  const money = useMemo(() => compactFormat(locale, true), [locale])
  const count = useMemo(() => compactFormat(locale, false), [locale])
  const axisTick = { fill: tokens.faint, fontSize: 12 }
  const colors = { spent: tokens.accent, clicks: tokens.ink }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={series} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.spent} stopOpacity={0.16} />
            <stop offset="100%" stopColor={colors.spent} stopOpacity={0} />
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
          yAxisId="spent"
          width={axisWidth(locale)}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          tickMargin={6}
          tickFormatter={(v: number) => money.format(v)}
        />
        <YAxis
          yAxisId="clicks"
          orientation="right"
          width={locale === 'uk' ? 64 : 48}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          tickMargin={6}
          allowDecimals={false}
          tickFormatter={(v: number) => count.format(v)}
        />
        <Tooltip
          cursor={{ stroke: tokens.faint, strokeWidth: 1, strokeDasharray: '3 3' }}
          content={(p) => (
            <TooltipBody
              active={p.active}
              payload={p.payload as TooltipBodyProps['payload']}
              locale={locale}
              spentLabel={spentLabel}
              clicksLabel={clicksLabel}
              // The tooltip is dark: the near-black clicks colour becomes white there.
              colors={{ spent: colors.spent, clicks: '#ffffff' }}
            />
          )}
        />
        <Area
          yAxisId="spent"
          type="monotone"
          dataKey="costs"
          stroke={colors.spent}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          dot={false}
          activeDot={{ r: 5, fill: colors.spent, stroke: '#fff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
        <Line
          yAxisId="clicks"
          type="monotone"
          dataKey="clicks"
          stroke={colors.clicks}
          strokeWidth={1.75}
          strokeDasharray="4 4"
          dot={false}
          activeDot={{ r: 4, fill: colors.clicks, stroke: '#fff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  )
}
