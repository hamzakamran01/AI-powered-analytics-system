'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { servicesAPI } from '@/lib/api'
import { AnalyticsQuery, DateRangePreset } from '@/types/analytics'
import DateRangePicker from '@/components/analytics/DateRangePicker'
import { Button } from '@/components/ui/button'
import { PageHeader, Select } from './ui'
import { apiErrorMessage, relativeTime } from '@/lib/queue'
import { cn } from '@/lib/utils'

type Range = { preset?: DateRangePreset; startDate?: string; endDate?: string }

/** Shared filter state + query for every analytics page. */
export function useAnalytics<T>(key: string, fetcher: (q: AnalyticsQuery) => Promise<T>, initial: DateRangePreset = DateRangePreset.LAST_7_DAYS) {
  const [range, setRange] = useState<Range>({ preset: initial })
  const [serviceId, setServiceId] = useState('all')
  const ready = range.preset !== DateRangePreset.CUSTOM || (!!range.startDate && !!range.endDate)
  const query: AnalyticsQuery = {
    ...(range.preset === DateRangePreset.CUSTOM ? range : { preset: range.preset }),
    serviceId: serviceId === 'all' ? undefined : serviceId,
  }
  const q = useQuery<T>({
    queryKey: ['analytics', key, query],
    queryFn: () => fetcher(query),
    enabled: ready,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
  return { ...q, range, setRange, serviceId, setServiceId, ready }
}

export function AnalyticsHeader({
  title,
  description,
  state,
  hideService,
}: {
  title: string
  description: string
  state: ReturnType<typeof useAnalytics<any>>
  hideService?: boolean
}) {
  const services = useQuery<any[]>({ queryKey: ['services'], queryFn: async () => (await servicesAPI.getAll()).data, staleTime: 300_000 })
  return (
    <PageHeader
      eyebrow="Analytics"
      title={title}
      description={description}
      actions={
        <>
          {state.dataUpdatedAt > 0 && <span className="hidden text-xs text-ink-400 sm:inline">Updated {relativeTime(state.dataUpdatedAt)}</span>}
          <Button variant="secondary" size="sm" onClick={() => state.refetch()} disabled={state.isFetching || !state.ready}>
            <RefreshCw className={cn('h-3.5 w-3.5', state.isFetching && 'animate-spin')} /> Refresh
          </Button>
        </>
      }
    >
      <div className="mt-5 flex flex-col gap-2 border-t border-ink-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
        <DateRangePicker value={state.range} onChange={state.setRange} />
        {!hideService && (
          <Select value={state.serviceId} onChange={(e) => state.setServiceId(e.target.value)} className="lg:w-56" aria-label="Service">
            <option value="all">All services</option>
            {(services.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        )}
      </div>
    </PageHeader>
  )
}

/** Loading / error / waiting-for-dates gate. Renders children only when data is present. */
export function AnalyticsGate({ state, children }: { state: ReturnType<typeof useAnalytics<any>>; children: React.ReactNode }) {
  if (!state.ready)
    return <div className="rounded-2xl border border-dashed border-ink-200 bg-white p-10 text-center text-sm text-ink-500">Choose a start and end date to load this report.</div>
  if (state.isLoading)
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-[118px] rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="skeleton h-80 rounded-2xl" />
          <div className="skeleton h-80 rounded-2xl" />
        </div>
      </div>
    )
  if (state.isError && !state.data)
    return (
      <div role="alert" className="flex flex-col items-center rounded-2xl border border-danger-200 bg-white p-10 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-danger-50 text-danger-600">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <p className="mt-3 text-sm font-semibold text-ink-900">Couldn’t load this report</p>
        <p className="mt-1 max-w-md text-sm text-ink-500">{apiErrorMessage(state.error)}</p>
        <Button className="mt-4" size="sm" variant="secondary" onClick={() => state.refetch()}>
          Try again
        </Button>
      </div>
    )
  return <div className={cn('space-y-6 transition-opacity', state.isFetching && 'opacity-70')}>{children}</div>
}

/* ------------------------------------------------------------------ */
export function fmtDate(ts: string | Date, withHour = false) {
  const d = new Date(ts)
  return withHour
    ? d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric' })
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export const round1 = (n: number) => Math.round((Number(n) || 0) * 10) / 10

export function hourLabel(h: number) {
  const suffix = h < 12 ? 'am' : 'pm'
  const hh = h % 12 === 0 ? 12 : h % 12
  return `${hh}${suffix}`
}

/** Do timestamps in a series fall within one day? (choose hourly vs daily labels) */
export function isIntraday(ts: (string | Date)[]) {
  if (ts.length < 2) return false
  const days = new Set(ts.map((t) => new Date(t).toDateString()))
  return days.size <= 2 && ts.length > days.size
}
