'use client'

import Link from 'next/link'
import { Activity, ArrowRight, CheckCircle2, Clock, Gauge, Target, Ticket, UserX, Users } from 'lucide-react'
import analyticsService from '@/lib/api/analytics'
import KPICard from '@/components/analytics/KPICard'
import EnhancedLineChart from '@/components/analytics/EnhancedLineChart'
import EnhancedBarChart from '@/components/analytics/EnhancedBarChart'
import EnhancedPieChart from '@/components/analytics/EnhancedPieChart'
import { AnalyticsGate, AnalyticsHeader, fmtDate, isIntraday, round1, useAnalytics } from '@/components/staff/analytics'
import { Meter, PageBody, Panel, tableCls } from '@/components/staff/ui'
import { cn } from '@/lib/utils'

export default function AnalyticsDashboard() {
  const state = useAnalytics('overview', (q) => analyticsService.getOverview(q))
  const d = state.data

  const intraday = isIntraday((d?.recentTrends ?? []).map((t) => t.timestamp))
  const trend = (d?.recentTrends ?? []).map((t) => ({
    time: fmtDate(t.timestamp, intraday),
    wait: round1(t.averageWaitTime),
    tokens: t.tokenCount,
  }))
  const services = (d?.topServices ?? []).slice(0, 8)

  return (
    <>
      <AnalyticsHeader title="Analytics" description="How your queues performed over the selected period." state={state} />
      <PageBody>
        <AnalyticsGate state={state}>
          {d && (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <KPICard metric={d.metrics.tokensToday} icon={Ticket} colorScheme="green" />
                <KPICard metric={d.metrics.averageWaitTime} icon={Clock} invert />
                <KPICard metric={d.metrics.serviceLevel} icon={Target} colorScheme="blue" />
                <KPICard metric={d.metrics.completionRate} icon={CheckCircle2} />
              </div>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <KPICard metric={d.metrics.activeQueueDepth} icon={Activity} />
                <KPICard metric={d.metrics.averageServiceTime} icon={Gauge} />
                <KPICard metric={d.metrics.noShowRate} icon={UserX} invert colorScheme="red" />
                <KPICard metric={d.metrics.totalUsers} icon={Users} />
              </div>

              {/* One measure per chart — no dual axes */}
              <div className="grid gap-6 xl:grid-cols-2">
                <Panel title="Average wait" description="Minutes from joining to being called">
                  <EnhancedLineChart data={trend} xKey="time" yKeys={[{ key: 'wait', name: 'Avg. wait (min)', color: '' }]} height={260} />
                </Panel>
                <Panel title="Tokens issued" description="Volume over the same period">
                  <EnhancedBarChart data={trend} xKey="time" yKeys={[{ key: 'tokens', name: 'Tokens', color: '' }]} height={260} showLegend={false} />
                </Panel>
              </div>

              <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
                <Panel title="Outcome mix" description="Where tokens ended up">
                  <EnhancedPieChart data={d.statusDistribution} dataKey="count" nameKey="status" colors={[]} height={240} />
                </Panel>

                <Panel
                  title="Service leaderboard"
                  description="Ranked by efficiency score"
                  flush
                  actions={
                    <Link href="/admin/analytics/performance" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
                      Full report <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  }
                >
                  {services.length === 0 ? (
                    <p className="p-8 text-center text-sm text-ink-500">No service activity in this period.</p>
                  ) : (
                    <div className={tableCls.wrap}>
                      <table className={cn(tableCls.table, 'min-w-[520px]')}>
                        <thead className={tableCls.thead}>
                          <tr>
                            <th className={tableCls.th}>Service</th>
                            <th className={cn(tableCls.th, 'text-right')}>Tokens</th>
                            <th className={cn(tableCls.th, 'text-right')}>Avg. wait</th>
                            <th className={cn(tableCls.th, 'w-40')}>Completion</th>
                          </tr>
                        </thead>
                        <tbody>
                          {services
                            .slice()
                            .sort((a, b) => b.efficiencyScore - a.efficiencyScore)
                            .map((s, i) => (
                              <tr key={s.serviceId} className={tableCls.tr}>
                                <td className={tableCls.td}>
                                  <span className="flex items-center gap-2.5">
                                    <span className="tabular w-4 text-xs font-semibold text-ink-400">{i + 1}</span>
                                    <span className="truncate font-medium text-ink-900">{s.serviceName}</span>
                                  </span>
                                </td>
                                <td className={cn(tableCls.td, 'tabular text-right')}>{s.totalTokens.toLocaleString()}</td>
                                <td className={cn(tableCls.td, 'tabular text-right')}>{round1(s.averageWaitTime)} min</td>
                                <td className={tableCls.td}>
                                  <div className="flex items-center gap-2">
                                    <Meter value={s.completionRate} tone={s.completionRate >= 80 ? 'brand' : s.completionRate >= 60 ? 'signal' : 'danger'} />
                                    <span className="tabular w-10 text-right text-xs font-semibold text-ink-700">{Math.round(s.completionRate)}%</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Panel>
              </div>
            </>
          )}
        </AnalyticsGate>
      </PageBody>
    </>
  )
}
