'use client'

import { Repeat, UserPlus, Users, UserX } from 'lucide-react'
import analyticsService from '@/lib/api/analytics'
import EnhancedLineChart from '@/components/analytics/EnhancedLineChart'
import EnhancedBarChart from '@/components/analytics/EnhancedBarChart'
import { ChartEmpty } from '@/components/analytics/chart-kit'
import { AnalyticsGate, AnalyticsHeader, fmtDate, round1, useAnalytics } from '@/components/staff/analytics'
import { Kpi, Meter, PageBody, Panel, tableCls } from '@/components/staff/ui'
import { cn } from '@/lib/utils'

export default function BehaviorPage() {
  const state = useAnalytics('behavior', (q) => analyticsService.getUserBehavior(q))
  const d = state.data
  const m = d?.metrics

  const segments = m
    ? [
        { name: 'One-time', value: m.userSegmentation.oneTime, note: '1 visit' },
        { name: 'Occasional', value: m.userSegmentation.occasional, note: '2–3 visits' },
        { name: 'Regular', value: m.userSegmentation.regular, note: '4–9 visits' },
        { name: 'Frequent', value: m.userSegmentation.frequent, note: '10+ visits' },
      ]
    : []
  const segTotal = segments.reduce((s, x) => s + x.value, 0)
  const noShow = (d?.noShowTrend ?? []).map((r) => ({ time: fmtDate(r.date), rate: round1(r.noShowRate) }))
  const reasons = (d?.cancellationReasons ?? [])
    .slice()
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((r) => ({ reason: r.reason || 'No reason given', count: r.count }))

  return (
    <>
      <AnalyticsHeader title="Visitor behavior" description="Who comes back, who doesn’t show, and why tokens get cancelled." state={state} />
      <PageBody>
        <AnalyticsGate state={state}>
          {d && m && (
            <>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Kpi label="Visitors" value={m.totalUsers.toLocaleString()} icon={<Users />} accent="brand" hint={`${m.activeUsers.toLocaleString()} active in period`} />
                <Kpi label="New visitors" value={m.newUsers.toLocaleString()} icon={<UserPlus />} />
                <Kpi label="Returning" value={m.repeatUsers.toLocaleString()} icon={<Repeat />} hint={m.activeUsers ? `${Math.round((m.repeatUsers / m.activeUsers) * 100)}% of active` : undefined} />
                <Kpi label="Tokens per visitor" value={round1(m.averageTokensPerUser)} />
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <Panel title="Visit frequency" description="Visitors grouped by number of tokens">
                  {segTotal === 0 ? (
                    <ChartEmpty height={220} />
                  ) : (
                    <ul className="space-y-4">
                      {segments.map((s) => (
                        <li key={s.name}>
                          <div className="mb-1.5 flex items-baseline justify-between text-sm">
                            <span className="font-medium text-ink-800">
                              {s.name} <span className="text-xs font-normal text-ink-400">· {s.note}</span>
                            </span>
                            <span className="tabular text-ink-600">
                              <span className="font-semibold text-ink-950">{s.value.toLocaleString()}</span> · {Math.round((s.value / segTotal) * 100)}%
                            </span>
                          </div>
                          <Meter value={s.value} max={segTotal} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
                <Panel title="No-show rate" description="Percent of called tokens never served">
                  <EnhancedLineChart data={noShow} xKey="time" yKeys={[{ key: 'rate', name: 'No-show %', color: '' }]} height={240} />
                </Panel>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <Panel title="Cancellation reasons" description="Most common first">
                  <EnhancedBarChart
                    data={reasons}
                    xKey="reason"
                    yKeys={[{ key: 'count', name: 'Cancellations', color: '' }]}
                    layout="vertical"
                    height={Math.max(180, reasons.length * 36)}
                    showLegend={false}
                    showValues
                  />
                </Panel>

                <Panel title="Highest no-show visitors" description="Candidates for follow-up or restriction" flush>
                  {m.topNoShowUsers?.length ? (
                    <div className={tableCls.wrap}>
                      <table className={cn(tableCls.table, 'min-w-[420px]')}>
                        <thead className={tableCls.thead}>
                          <tr>
                            <th className={tableCls.th}>Visitor</th>
                            <th className={cn(tableCls.th, 'text-right')}>Tokens</th>
                            <th className={cn(tableCls.th, 'text-right')}>No-shows</th>
                            <th className={cn(tableCls.th, 'text-right')}>Rate</th>
                          </tr>
                        </thead>
                        <tbody>
                          {m.topNoShowUsers.map((u) => (
                            <tr key={u.userId} className={tableCls.tr}>
                              <td className={cn(tableCls.td, 'font-mono text-xs text-ink-600')}>{u.userId.slice(0, 10)}…</td>
                              <td className={cn(tableCls.td, 'tabular text-right')}>{u.tokenCount}</td>
                              <td className={cn(tableCls.td, 'tabular text-right')}>{u.noShowCount}</td>
                              <td className={cn(tableCls.td, 'tabular text-right font-semibold', u.noShowRate >= 50 ? 'text-danger-600' : 'text-ink-900')}>{Math.round(u.noShowRate)}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center px-6 py-12 text-center text-sm text-ink-500">
                      <UserX className="mb-2 h-5 w-5 text-ink-300" />
                      No repeat no-shows in this period.
                    </div>
                  )}
                </Panel>
              </div>

              {d.abuseEvents?.length > 0 && (
                <Panel title="Risk events" description="Abuse signals raised in this period" flush>
                  <div className={tableCls.wrap}>
                    <table className={cn(tableCls.table, 'min-w-[480px]')}>
                      <thead className={tableCls.thead}>
                        <tr>
                          <th className={tableCls.th}>Date</th>
                          <th className={tableCls.th}>Event</th>
                          <th className={cn(tableCls.th, 'text-right')}>Count</th>
                          <th className={cn(tableCls.th, 'text-right')}>Severity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.abuseEvents.slice(0, 20).map((e, i) => (
                          <tr key={i} className={tableCls.tr}>
                            <td className={cn(tableCls.td, 'whitespace-nowrap')}>{fmtDate(e.date)}</td>
                            <td className={tableCls.td}>{e.eventType.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</td>
                            <td className={cn(tableCls.td, 'tabular text-right')}>{e.count}</td>
                            <td className={cn(tableCls.td, 'tabular text-right', e.severity >= 8 ? 'font-semibold text-danger-600' : '')}>{round1(e.severity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              )}
            </>
          )}
        </AnalyticsGate>
      </PageBody>
    </>
  )
}
