'use client'

import { Bar, BarChart as RBarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axisProps, ChartEmpty, ChartLegend, ChartTooltip, gridProps, seriesColor } from './chart-kit'

interface EnhancedBarChartProps {
  data: any[]
  xKey: string
  yKeys: { key: string; color: string; name: string }[]
  height?: number
  xAxisLabel?: string
  yAxisLabel?: string
  showLegend?: boolean
  showGrid?: boolean
  layout?: 'horizontal' | 'vertical'
  /** When provided on a single series, each bar is its own category (identity colour by index). */
  customColors?: string[]
  showValues?: boolean
  stackedBars?: boolean
}

export default function EnhancedBarChart({
  data,
  xKey,
  yKeys,
  height = 300,
  yAxisLabel,
  showLegend = true,
  showGrid = true,
  layout = 'horizontal',
  customColors,
  showValues = false,
  stackedBars = false,
}: EnhancedBarChartProps) {
  if (!data?.length) return <ChartEmpty height={height} />
  const series = yKeys.map((y, i) => ({ ...y, color: seriesColor(i) }))
  const perBar = !!customColors?.length && series.length === 1
  const vertical = layout === 'vertical'
  const radius: [number, number, number, number] = vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]
  const longestLabel = vertical ? Math.max(...data.map((d) => String(d[xKey] ?? '').length)) : 0

  return (
    <div>
      {showLegend && <ChartLegend items={series.map((s) => ({ name: s.name, color: s.color }))} />}
      <ResponsiveContainer width="100%" height={height}>
        <RBarChart
          data={data}
          layout={vertical ? 'vertical' : 'horizontal'}
          margin={{ top: showValues && !vertical ? 18 : 8, right: vertical && showValues ? 36 : 8, left: vertical ? 0 : -8, bottom: 0 }}
          barCategoryGap="24%"
          barGap={2}
        >
          {showGrid && <CartesianGrid {...gridProps} vertical={vertical} horizontal={!vertical} />}
          {vertical ? (
            <>
              <XAxis type="number" {...axisProps} allowDecimals={false} />
              <YAxis
                type="category"
                dataKey={xKey}
                {...axisProps}
                axisLine={false}
                width={Math.min(160, Math.max(60, longestLabel * 6.5))}
              />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey} {...axisProps} interval="preserveStartEnd" minTickGap={8} />
              <YAxis
                {...axisProps}
                axisLine={false}
                width={44}
                allowDecimals={false}
                label={yAxisLabel ? { value: yAxisLabel, angle: -90, position: 'insideLeft', offset: 18, fill: '#9AA3B2', fontSize: 11 } : undefined}
              />
            </>
          )}
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(10 14 22 / 0.04)' }} />
          {series.map((s, si) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.name}
              fill={s.color}
              radius={stackedBars ? (si === series.length - 1 ? radius : [0, 0, 0, 0]) : radius}
              stackId={stackedBars ? 'stack' : undefined}
              maxBarSize={44}
              animationDuration={600}
            >
              {perBar && data.map((_, i) => <Cell key={i} fill={seriesColor(i)} />)}
              {showValues && (
                <LabelList
                  dataKey={s.key}
                  position={vertical ? 'right' : 'top'}
                  fill="#4C5566"
                  fontSize={11}
                  fontWeight={600}
                  formatter={(v: any) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 1 }) : v)}
                />
              )}
            </Bar>
          ))}
        </RBarChart>
      </ResponsiveContainer>
    </div>
  )
}
