'use client'

import analyticsService from '@/lib/api/analytics'
import EnhancedLineChart from '@/components/analytics/EnhancedLineChart'
import EnhancedBarChart from '@/components/analytics/EnhancedBarChart'
import { AnalyticsGate, AnalyticsHeader, fmtDate, isIntraday, round1, useAnalytics } from '@/components/staff/analytics'
import { Kpi, PageBody, Panel } from '@/components/staff/ui'

/** Metrics where a decrease is an improvement */
const LOWER_IS_BETTER = /wait|no.?show|cancel|service time|abandon/i

export default function TrendsPage() {
  const state = useAnalytics('trends', (q) => analyticsService.getTrends(q))
  const d = state.data

  const mk = <T extends { timestamp?: any; date?: any }>(rows: T[] | undefined, map: (r: T) => Record<string, number>) => {
    const ts = (rows ?? []).map((r) => r.timestamp ?? r.date)
    const intraday = isIntraday(ts)
    return (rows ?? []).map((r) => ({ time: fmtDate(r.timestamp ?? r.date, intraday), ...map(r) }))
  }

  const wait = mk(d?.waitTimeTrends, (r) => ({ wait: round1(r.averageWaitTime) }))
  const depth = mk(d?.queueDepthTrends, (r) => ({ depth: r.activeTokens }))
  const svc = mk(d?.serviceTimeTrends, (r) => ({ svc: round1(r.averageServiceTime) }))
  const completion = mk(d?.completionRateTrends, (r) => ({ rate: round1(r.completionRate) }))

  return (
    <>
      <AnalyticsHeader title="Trends" description="How key queue metrics moved compared with the previous period." state={state} />
      <PageBody>
        <AnalyticsGate state={state}>
          {d && (
            <>
              {d.analysis?.length > 0 && (
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                  {d.analysis.map((a) => (
                    <Kpi
                      key={a.metric}
                      label={a.metric}
                      value={round1(a.currentValue).toLocaleString()}
                      delta={a.changePercentage}
                      invert={LOWER_IS_BETTER.test(a.metric)}
                      deltaLabel={`from ${round1(a.previousValue)}`}
                    />
                  ))}
                </div>
              )}

              <div className="grid gap-6 xl:grid-cols-2">
                <Panel title="Average wait" description="Minutes">
                  <EnhancedLineChart data={wait} xKey="time" yKeys={[{ key: 'wait', name: 'Avg. wait (min)', color: '' }]} height={260} />
                </Panel>
                <Panel title="Queue depth" description="Tokens waiting at once">
                  <EnhancedLineChart data={depth} xKey="time" yKeys={[{ key: 'depth', name: 'Active tokens', color: '' }]} height={260} />
                </Panel>
                <Panel title="Average service time" description="Minutes at the counter">
                  <EnhancedLineChart data={svc} xKey="time" yKeys={[{ key: 'svc', name: 'Service time (min)', color: '' }]} height={260} showGradient={false} />
                </Panel>
                <Panel title="Completion rate" description="Share of tokens served, %">
                  <EnhancedBarChart data={completion} xKey="time" yKeys={[{ key: 'rate', name: 'Completion %', color: '' }]} height={260} showLegend={false} />
                </Panel>
              </div>
            </>
          )}
        </AnalyticsGate>
      </PageBody>
    </>
  )
}
