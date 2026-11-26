'use client'

import { useId, useMemo, useState } from 'react'
import { useLocale } from 'next-intl'
import { parseISO } from 'date-fns'
import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Locale } from '@/i18n/routing'
import { fmtDate, fmtMoney } from '@/lib/format'
import { axisWidth, compactFormat, readChartTokens, tickDateFormat } from '../shared/chart'
import tip from '../shared/ChartTooltip.module.css'
import type { BalancePoint } from './balanceSeries'

interface Labels {
  balance: string
  topUp: string
  spent: string
}

interface TooltipBodyProps {
  active?: boolean
  payload?: readonly { payload?: BalancePoint }[]
  locale: Locale
  labels: Labels
  accent: string
}

function TooltipBody({ active, payload, locale, labels, accent }: TooltipBodyProps) {
  const p = payload?.[0]?.payload
  if (!active || !p) return null
  return (
    <div className={tip.tooltip}>
      <p className={tip.tooltipDate}>{fmtDate(p.date, locale)}</p>
      <p className={tip.tooltipRow}>
        <span className={tip.tooltipKey}>
          {/* The tooltip is dark: the near-black balance line becomes white there. */}
          <span className={tip.tooltipSwatch} style={{ background: '#ffffff' }} />
          {labels.balance}
        </span>
        <span className={tip.tooltipValue}>{fmtMoney(p.balance, locale)}</span>
      </p>
      {p.topUp > 0 && (
        <p className={tip.tooltipRow}>
          <span className={tip.tooltipKey}>
            <span className={tip.tooltipSwatch} style={{ background: accent }} />
            {labels.topUp}
          </span>
          <span className={tip.tooltipValue}>+{fmtMoney(p.topUp, locale)}</span>
        </p>
      )}
      <p className={tip.tooltipRow}>
        <span className={tip.tooltipKey}>
          <span className={tip.tooltipSwatch} style={{ background: 'rgba(255,255,255,0.4)' }} />
          {labels.spent}
        </span>
        <span className={tip.tooltipValue}>{fmtMoney(p.spent, locale)}</span>
      </p>
    </div>
  )
}

export interface BalanceChartCanvasProps {
  series: BalancePoint[]
  labels: Labels
}

export default function BalanceChartCanvas({ series, labels }: BalanceChartCanvasProps) {
  const locale = (useLocale() === 'uk' ? 'uk' : 'en') as Locale
  const [tokens] = useState(readChartTokens)
  const gradientId = `balance-fill-${useId().replace(/:/g, '')}`
  const tickDate = useMemo(() => tickDateFormat(locale), [locale])
  const money = useMemo(() => compactFormat(locale, true), [locale])
  const topUps = useMemo(() => series.filter((p) => p.topUp > 0), [series])
  const axisTick = { fill: tokens.faint, fontSize: 12 }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tokens.ink} stopOpacity={0.1} />
            <stop offset="100%" stopColor={tokens.ink} stopOpacity={0} />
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
          width={axisWidth(locale)}
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          tickMargin={6}
          tickFormatter={(v: number) => money.format(v)}
        />
        <Tooltip
          cursor={{ stroke: tokens.faint, strokeWidth: 1, strokeDasharray: '3 3' }}
          content={(p) => (
            <TooltipBody
              active={p.active}
              payload={p.payload as TooltipBodyProps['payload']}
              locale={locale}
              labels={labels}
              accent={tokens.accent}
            />
          )}
        />
        <Area
          type="linear"
          dataKey="balance"
          stroke={tokens.ink}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          dot={false}
          activeDot={{ r: 5, fill: tokens.ink, stroke: '#fff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
        {topUps.map((p) => (
          <ReferenceDot
            key={p.date}
            x={p.date}
            y={p.balance}
            r={5}
            fill={tokens.accent}
            stroke="#fff"
            strokeWidth={2}
            ifOverflow="visible"
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}
