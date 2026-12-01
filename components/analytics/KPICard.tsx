'use client'

import { LucideIcon } from 'lucide-react'
import { KPIMetric } from '@/types/analytics'
import { Kpi } from '@/components/staff/ui'

interface KPICardProps {
  metric: KPIMetric
  icon?: LucideIcon
  colorScheme?: 'blue' | 'green' | 'yellow' | 'red' | 'purple'
  /** Lower is better (e.g. wait time, no-show rate) */
  invert?: boolean
}

const ACCENT = { blue: 'info', green: 'brand', yellow: 'signal', red: 'danger', purple: undefined } as const

export default function KPICard({ metric, icon: Icon, colorScheme, invert }: KPICardProps) {
  const t = metric.trend
  const delta = t ? (t.direction === 'down' ? -Math.abs(t.percentage) : t.direction === 'up' ? Math.abs(t.percentage) : 0) : null
  const value = typeof metric.value === 'number' ? metric.value.toLocaleString(undefined, { maximumFractionDigits: 1 }) : metric.value
  const onTarget =
    metric.target !== undefined && typeof metric.value === 'number'
      ? invert
        ? metric.value <= metric.target
        : metric.value >= metric.target
      : null

  return (
    <Kpi
      label={metric.label}
      value={value}
      unit={metric.unit}
      delta={delta}
      invert={invert}
      deltaLabel={t ? `vs ${t.comparisonPeriod}` : undefined}
      hint={
        onTarget != null ? (
          <span className={onTarget ? 'font-medium text-brand-700' : 'font-medium text-danger-600'}>
            {onTarget ? 'On target' : 'Off target'} · target {metric.target}
            {metric.unit}
          </span>
        ) : undefined
      }
      icon={Icon ? <Icon /> : undefined}
      accent={colorScheme ? ACCENT[colorScheme] : undefined}
    />
  )
}
