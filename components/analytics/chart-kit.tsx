'use client'

/**
 * DQMS chart kit — one visual system for every chart.
 *
 * Categorical order (validated: lightness band, chroma floor, CVD ΔE ≥ 8 adjacent, 3:1 vs white):
 *   teal → blue → amber → violet → rose. Gray is reserved for "Other".
 * Series colour follows the series' index (entity), never its rank, and is assigned in
 * fixed order — incoming per-series colours from legacy callers are intentionally ignored
 * so every chart in the product speaks the same palette.
 */
export const CATEGORICAL = ['#0B8F74', '#3B6FF0', '#C96A06', '#8B5CF6', '#D6456B'] as const
export const OTHER = '#9AA3B2'
export const SEQUENTIAL = ['#D5F5EB', '#AEEAD8', '#78D9BF', '#3FC0A1', '#17A487', '#0B846D', '#0A6A59']

/** Status semantics (reserved; never used for "series N") */
const STATUS: Record<string, string> = {
  COMPLETED: '#0B846D',
  ACTIVE: '#3B6FF0',
  WAITING: '#3B6FF0',
  CALLED: '#C96A06',
  IN_SERVICE: '#8B5CF6',
  CANCELLED: '#D6456B',
  NO_SHOW: '#AB1A2D',
  EXPIRED: '#9AA3B2',
}

export function seriesColor(i: number) {
  return i < CATEGORICAL.length ? CATEGORICAL[i] : OTHER
}

export function colorForName(name: string, i: number) {
  const key = String(name ?? '').toUpperCase().replace(/[\s-]+/g, '_')
  return STATUS[key] ?? seriesColor(i)
}

export const axisProps = {
  stroke: '#C5CBD6',
  tick: { fill: '#6B7587', fontSize: 11 },
  tickLine: false,
  axisLine: { stroke: '#DFE3EA' },
  tickMargin: 8,
} as const

export const gridProps = { stroke: '#EEF0F4', strokeDasharray: '0', vertical: false } as const

const fmt = (v: unknown) =>
  typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 1 }) : String(v ?? '—')

export function ChartTooltip({ active, payload, label, valueSuffix }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-[160px] rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-xs shadow-raised">
      {label != null && label !== '' && <p className="mb-1.5 font-semibold text-ink-900">{label}</p>}
      <div className="space-y-1">
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-ink-600">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
              {p.name}
            </span>
            <span className="tabular font-semibold text-ink-950">
              {fmt(p.value)}
              {valueSuffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ChartLegend({ items }: { items: { name: string; color: string }[] }) {
  if (items.length < 2) return null
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-600">
      {items.map((it) => (
        <li key={it.name} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: it.color }} />
          {it.name}
        </li>
      ))}
    </ul>
  )
}

export function ChartEmpty({ height = 280, label = 'No data for this period' }: { height?: number; label?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-dashed border-ink-200 bg-ink-50/50 text-sm text-ink-500"
      style={{ height }}
    >
      <svg viewBox="0 0 24 24" className="mb-2 h-6 w-6 text-ink-300" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M4 19V5M4 19h16M8 15l3-4 3 2 4-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </div>
  )
}
