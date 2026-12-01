'use client'

import { Cell, Pie, PieChart as RPieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { ChartEmpty, ChartTooltip, colorForName } from './chart-kit'

interface EnhancedPieChartProps {
  data: any[]
  dataKey: string
  nameKey: string
  /** Ignored — colours come from the shared status/categorical palette. Kept for API compatibility. */
  colors?: string[]
  height?: number
  showLegend?: boolean
  innerRadius?: number
  outerRadius?: number
  showPercentage?: boolean
  animate?: boolean
}

/** Donut with a centred total and a legend table (name · value · share) — identity is never colour-only. */
export default function EnhancedPieChart({
  data,
  dataKey,
  nameKey,
  height = 280,
  showLegend = true,
  innerRadius,
  outerRadius,
}: EnhancedPieChartProps) {
  const rows = (data ?? []).filter((d) => Number(d[dataKey]) > 0)
  if (!rows.length) return <ChartEmpty height={height} />
  const total = rows.reduce((s, d) => s + Number(d[dataKey]), 0)
  const items = rows.map((d, i) => ({
    name: String(d[nameKey]).replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()),
    raw: d[nameKey],
    value: Number(d[dataKey]),
    color: colorForName(d[nameKey], i),
  }))
  const size = Math.min(height, 240)
  const outer = outerRadius ?? size / 2 - 4
  const inner = innerRadius ?? outer * 0.66

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <RPieChart>
            <Pie
              data={items}
              dataKey="value"
              nameKey="name"
              innerRadius={inner}
              outerRadius={outer}
              paddingAngle={items.length > 1 ? 1.5 : 0}
              stroke="#fff"
              strokeWidth={2}
              startAngle={90}
              endAngle={-270}
              animationDuration={600}
            >
              {items.map((it) => (
                <Cell key={it.name} fill={it.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </RPieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="tabular text-2xl font-semibold tracking-tight text-ink-950">{total.toLocaleString()}</span>
          <span className="text-xs text-ink-500">Total</span>
        </div>
      </div>
      {showLegend && (
        <ul className="w-full min-w-0 flex-1 space-y-2 text-sm">
          {items.map((it) => (
            <li key={it.name} className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: it.color }} />
              <span className="min-w-0 flex-1 truncate text-ink-700">{it.name}</span>
              <span className="tabular font-semibold text-ink-950">{it.value.toLocaleString()}</span>
              <span className="tabular w-12 text-right text-xs text-ink-500">{((it.value / total) * 100).toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
