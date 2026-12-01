'use client'

import { useId } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axisProps, ChartEmpty, ChartLegend, ChartTooltip, gridProps, seriesColor } from './chart-kit'

interface EnhancedLineChartProps {
  data: any[]
  xKey: string
  yKeys: { key: string; color: string; name: string; gradient?: boolean }[]
  height?: number
  xAxisLabel?: string
  yAxisLabel?: string
  showLegend?: boolean
  showGrid?: boolean
  showDots?: boolean
  showGradient?: boolean
  curve?: 'monotone' | 'linear' | 'step'
}

export default function EnhancedLineChart({
  data,
  xKey,
  yKeys,
  height = 300,
  yAxisLabel,
  showLegend = true,
  showGrid = true,
  showDots = false,
  showGradient = true,
  curve = 'monotone',
}: EnhancedLineChartProps) {
  const uid = useId().replace(/:/g, '')
  if (!data?.length) return <ChartEmpty height={height} />
  const series = yKeys.map((y, i) => ({ ...y, color: seriesColor(i) }))
  // Area fills only make sense for a single series — overlapping translucent areas hide each other.
  const fill = showGradient && series.length === 1

  return (
    <div>
      {showLegend && <ChartLegend items={series.map((s) => ({ name: s.name, color: s.color }))} />}
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`fill-${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.18} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {showGrid && <CartesianGrid {...gridProps} />}
          <XAxis dataKey={xKey} {...axisProps} minTickGap={24} />
          <YAxis
            {...axisProps}
            axisLine={false}
            width={44}
            allowDecimals={false}
            label={yAxisLabel ? { value: yAxisLabel, angle: -90, position: 'insideLeft', offset: 18, fill: '#9AA3B2', fontSize: 11 } : undefined}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#9AA3B2', strokeWidth: 1, strokeDasharray: '3 3' }} />
          {fill &&
            series.map((s) => (
              <Area key={`a-${s.key}`} type={curve} dataKey={s.key} name={s.name} stroke="none" fill={`url(#fill-${uid}-${s.key})`} legendType="none" tooltipType="none" isAnimationActive={false} />
            ))}
          {series.map((s) => (
            <Line
              key={s.key}
              type={curve}
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2}
              dot={showDots ? { r: 3, strokeWidth: 2, fill: '#fff' } : false}
              activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: s.color }}
              animationDuration={600}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
