'use client'

import { CalendarDays, Clock, Lightbulb, Ticket } from 'lucide-react'
import analyticsService from '@/lib/api/analytics'
import EnhancedBarChart from '@/components/analytics/EnhancedBarChart'
import { SEQUENTIAL } from '@/components/analytics/chart-kit'
import { AnalyticsGate, AnalyticsHeader, hourLabel, round1, useAnalytics } from '@/components/staff/analytics'
import { Kpi, PageBody, Panel } from '@/components/staff/ui'
import { DateRangePreset } from '@/types/analytics'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function PeakHoursPage() {
  const state = useAnalytics('peak-hours', (q) => analyticsService.getPeakHours(q), DateRangePreset.LAST_30_DAYS)
  const d = state.data

  const hours = Array.from({ length: 24 }, (_, h) => d?.hourlyDistribution.find((x) => x.hour === h) ?? { hour: h, tokenCount: 0, averageWaitTime: 0, averageServiceTime: 0, completionRate: 0 })
  const max = Math.max(1, ...hours.map((h) => h.tokenCount))
  const total = hours.reduce((s, h) => s + h.tokenCount, 0)
  const peak = d ? hours[d.peakHour] : undefined
  const busyHours = hours.filter((h) => h.tokenCount > 0)
  const quietest = busyHours.length ? busyHours.reduce((a, b) => (b.tokenCount < a.tokenCount ? b : a)) : undefined

  const hourly = hours.filter((h) => h.hour >= 6 && h.hour <= 22).map((h) => ({ hour: hourLabel(h.hour), tokens: h.tokenCount }))
  const daily = (d?.dailyDistribution ?? [])
    .slice()
    .sort((a, b) => ((a.dayOfWeek + 6) % 7) - ((b.dayOfWeek + 6) % 7))
    .map((x) => ({ day: x.dayName.slice(0, 3), tokens: x.tokenCount }))

  const shade = (n: number) => (n === 0 ? '#F7F8FA' : SEQUENTIAL[Math.min(SEQUENTIAL.length - 1, Math.floor((n / max) * (SEQUENTIAL.length - 1)))])

  return (
    <>
      <AnalyticsHeader title="Peak hours" description="When visitors arrive — use it to plan staffing." state={state} />
      <PageBody>
        <AnalyticsGate state={state}>
          {d && (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Kpi label="Busiest hour" value={peak ? hourLabel(peak.hour) : '—'} icon={<Clock />} accent="signal" hint={peak ? `${peak.tokenCount} tokens · ${round1(peak.averageWaitTime)} min wait` : undefined} />
                <Kpi label="Busiest day" value={d.peakDay != null ? DAYS[d.peakDay] : '—'} icon={<CalendarDays />} />
                <Kpi label="Quietest active hour" value={quietest ? hourLabel(quietest.hour) : '—'} hint={quietest ? `${quietest.tokenCount} tokens` : undefined} />
                <Kpi label="Tokens in period" value={total.toLocaleString()} icon={<Ticket />} />
              </div>

              {/* 24h heat strip — sequential single hue */}
              <Panel title="Arrivals by hour" description="Darker means busier · hover for detail">
                <div className="grid grid-cols-12 gap-1 sm:grid-cols-[repeat(24,minmax(0,1fr))]">
                  {hours.map((h) => (
                    <div key={h.hour} className="group relative">
                      <div
                        className="h-12 rounded-md ring-1 ring-inset ring-ink-900/5 transition-transform group-hover:scale-y-110 sm:h-16"
                        style={{ background: shade(h.tokenCount) }}
                        aria-label={`${hourLabel(h.hour)}: ${h.tokenCount} tokens`}
                      />
                      <p className="mt-1 text-center text-[10px] text-ink-400">{h.hour % 3 === 0 ? hourLabel(h.hour) : ' '}</p>
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-36 -translate-x-1/2 rounded-lg border border-ink-200 bg-white p-2 text-xs shadow-raised group-hover:block">
                        <p className="font-semibold text-ink-900">
                          {hourLabel(h.hour)} – {hourLabel((h.hour + 1) % 24)}
                        </p>
                        <p className="tabular text-ink-600">{h.tokenCount} tokens</p>
                        <p className="tabular text-ink-600">{round1(h.averageWaitTime)} min avg wait</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-end gap-2 text-[11px] text-ink-500">
                  Fewer
                  {SEQUENTIAL.map((c) => (
                    <span key={c} className="h-2.5 w-5 rounded-sm" style={{ background: c }} />
                  ))}
                  More
                </div>
              </Panel>

              <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                <Panel title="Tokens per hour" description="6am – 10pm">
                  <EnhancedBarChart data={hourly} xKey="hour" yKeys={[{ key: 'tokens', name: 'Tokens', color: '' }]} height={260} showLegend={false} />
                </Panel>
                <Panel title="By day of week">
                  <EnhancedBarChart data={daily} xKey="day" yKeys={[{ key: 'tokens', name: 'Tokens', color: '' }]} height={260} showLegend={false} />
                </Panel>
              </div>

              {d.recommendations?.length > 0 && (
                <Panel title="Recommendations" description="Generated from this period’s patterns">
                  <ul className="grid gap-3 md:grid-cols-2">
                    {d.recommendations.map((r, i) => (
                      <li key={i} className="flex gap-3 rounded-xl border border-ink-200 bg-ink-50/50 p-4 text-sm text-ink-700">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-signal-600" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </>
          )}
        </AnalyticsGate>
      </PageBody>
    </>
  )
}
