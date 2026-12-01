'use client'

import { useState } from 'react'
import { Award, CheckCircle2, Clock, Gauge, TrendingDown } from 'lucide-react'
import analyticsService from '@/lib/api/analytics'
import EnhancedBarChart from '@/components/analytics/EnhancedBarChart'
import { AnalyticsGate, AnalyticsHeader, round1, useAnalytics } from '@/components/staff/analytics'
import { Kpi, Meter, PageBody, Panel, Segmented, tableCls } from '@/components/staff/ui'
import { ServicePerformance } from '@/types/analytics'
import { cn } from '@/lib/utils'

type Metric = 'completionRate' | 'averageWaitTime' | 'noShowRate' | 'capacityUtilization'
const METRICS: { value: Metric; label: string; unit: string }[] = [
  { value: 'completionRate', label: 'Completion', unit: '%' },
  { value: 'averageWaitTime', label: 'Wait', unit: 'min' },
  { value: 'noShowRate', label: 'No-show', unit: '%' },
  { value: 'capacityUtilization', label: 'Utilization', unit: '%' },
]

export default function PerformancePage() {
  const state = useAnalytics('performance', (q) => analyticsService.getServicePerformance(q))
  const d = state.data
  const [metric, setMetric] = useState<Metric>('completionRate')
  const [sortKey, setSortKey] = useState<keyof ServicePerformance>('efficiencyScore')

  const m = METRICS.find((x) => x.value === metric)!
  const chart = (d?.services ?? [])
    .slice()
    .sort((a, b) => Number(b[metric]) - Number(a[metric]))
    .slice(0, 10)
    .map((s) => ({ name: s.serviceName, value: round1(Number(s[metric])) }))
  const rows = (d?.services ?? []).slice().sort((a, b) => Number(b[sortKey]) - Number(a[sortKey]))

  const th = (key: keyof ServicePerformance, label: string, right = true) => (
    <th className={cn(tableCls.th, right && 'text-right')}>
      <button onClick={() => setSortKey(key)} className={cn('inline-flex items-center gap-1 uppercase', sortKey === key ? 'text-ink-900' : 'hover:text-ink-700')}>
        {label}
        {sortKey === key && <span aria-hidden>↓</span>}
      </button>
    </th>
  )

  return (
    <>
      <AnalyticsHeader title="Service performance" description="Compare counters on throughput, waiting and reliability." state={state} hideService />
      <PageBody>
        <AnalyticsGate state={state}>
          {d && (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Kpi label="Avg. wait" value={round1(d.averages.averageWaitTime)} unit="min" icon={<Clock />} />
                <Kpi label="Avg. service time" value={round1(d.averages.averageServiceTime)} unit="min" icon={<Gauge />} />
                <Kpi label="Avg. completion" value={Math.round(d.averages.averageCompletionRate)} unit="%" icon={<CheckCircle2 />} accent="brand" />
                <Kpi label="Services compared" value={d.services.length} />
              </div>

              {d.services.length > 1 && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Standout tone="brand" icon={<Award />} title="Top performer" s={d.comparison.bestPerforming} />
                  <Standout tone="signal" icon={<TrendingDown />} title="Needs attention" s={d.comparison.worstPerforming} />
                </div>
              )}

              <Panel
                title={`${m.label} by service`}
                description={`Top ${chart.length}, ${m.unit === '%' ? 'percent' : 'minutes'}`}
                actions={<Segmented<Metric> size="sm" value={metric} onChange={setMetric} options={METRICS.map((x) => ({ value: x.value, label: x.label }))} />}
              >
                <EnhancedBarChart data={chart} xKey="name" yKeys={[{ key: 'value', name: `${m.label} (${m.unit})`, color: '' }]} layout="vertical" height={Math.max(200, chart.length * 36)} showLegend={false} showValues />
              </Panel>

              <Panel title="All services" description="Click a column to sort" flush>
                <div className={tableCls.wrap}>
                  <table className={cn(tableCls.table, 'min-w-[880px]')}>
                    <thead className={tableCls.thead}>
                      <tr>
                        <th className={tableCls.th}>Service</th>
                        {th('totalTokens', 'Tokens')}
                        {th('completedTokens', 'Served')}
                        {th('noShowTokens', 'No-shows')}
                        {th('averageWaitTime', 'Avg. wait')}
                        {th('averageServiceTime', 'Service')}
                        {th('capacityUtilization', 'Utilization')}
                        {th('efficiencyScore', 'Efficiency', false)}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((s) => (
                        <tr key={s.serviceId} className={tableCls.tr}>
                          <td className={cn(tableCls.td, 'font-medium text-ink-900')}>{s.serviceName}</td>
                          <td className={cn(tableCls.td, 'tabular text-right')}>{s.totalTokens}</td>
                          <td className={cn(tableCls.td, 'tabular text-right')}>
                            {s.completedTokens} <span className="text-xs text-ink-400">({Math.round(s.completionRate)}%)</span>
                          </td>
                          <td className={cn(tableCls.td, 'tabular text-right', s.noShowRate >= 15 && 'text-danger-600')}>
                            {s.noShowTokens} <span className="text-xs text-ink-400">({Math.round(s.noShowRate)}%)</span>
                          </td>
                          <td className={cn(tableCls.td, 'tabular text-right')}>{round1(s.averageWaitTime)} min</td>
                          <td className={cn(tableCls.td, 'tabular text-right')}>{round1(s.averageServiceTime)} min</td>
                          <td className={cn(tableCls.td, 'tabular text-right')}>{Math.round(s.capacityUtilization)}%</td>
                          <td className={cn(tableCls.td, 'w-44')}>
                            <div className="flex items-center gap-2">
                              <Meter value={s.efficiencyScore} tone={s.efficiencyScore >= 75 ? 'brand' : s.efficiencyScore >= 50 ? 'signal' : 'danger'} />
                              <span className="tabular w-8 text-right text-xs font-semibold text-ink-800">{Math.round(s.efficiencyScore)}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            </>
          )}
        </AnalyticsGate>
      </PageBody>
    </>
  )
}

function Standout({ tone, icon, title, s }: { tone: 'brand' | 'signal'; icon: React.ReactNode; title: string; s?: ServicePerformance }) {
  if (!s) return null
  return (
    <div className={cn('flex items-start gap-4 rounded-2xl border p-5', tone === 'brand' ? 'border-brand-200 bg-brand-50/60' : 'border-signal-200 bg-signal-50/60')}>
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white [&_svg]:h-5 [&_svg]:w-5', tone === 'brand' ? 'bg-brand-600' : 'bg-signal-500')}>{icon}</span>
      <div className="min-w-0">
        <p className={cn('text-xs font-semibold uppercase tracking-wider', tone === 'brand' ? 'text-brand-700' : 'text-signal-700')}>{title}</p>
        <p className="mt-0.5 truncate text-lg font-semibold text-ink-950">{s.serviceName}</p>
        <p className="mt-1 text-sm text-ink-600">
          Efficiency {Math.round(s.efficiencyScore)} · {Math.round(s.completionRate)}% served · {round1(s.averageWaitTime)} min wait
        </p>
      </div>
    </div>
  )
}
