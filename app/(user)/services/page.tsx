'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpDown,
  Clock,
  Hourglass,
  MapPin,
  RefreshCw,
  Search,
  SearchX,
  ServerCrash,
  Users,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge, Card, EmptyState, LiveIndicator, Skeleton } from '@/components/ui/primitives'
import { useServices, type ServiceSummary } from '@/hooks/useQueueData'
import { apiErrorMessage, formatWait, relativeTime, splitMinutes } from '@/lib/queue'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'open' | 'closed'
type Sort = 'recommended' | 'wait' | 'queue' | 'name'

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'wait', label: 'Shortest wait' },
  { value: 'queue', label: 'Fewest waiting' },
  { value: 'name', label: 'Name (A–Z)' },
]

export default function ServicesPage() {
  const { data, isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = useServices()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('recommended')
  const [, forceTick] = useState(0)

  // Keep the "updated x ago" label fresh
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 10_000)
    return () => clearInterval(id)
  }, [])

  const services = data ?? []
  const counts = {
    all: services.length,
    open: services.filter((s) => s.isActive).length,
    closed: services.filter((s) => !s.isActive).length,
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = services.filter((s) => {
      if (filter === 'open' && !s.isActive) return false
      if (filter === 'closed' && s.isActive) return false
      if (!q) return true
      return [s.name, s.description, s.address].some((f) => f?.toLowerCase().includes(q))
    })
    const wait = (s: ServiceSummary) => s.estimatedWaitTime ?? 0
    const len = (s: ServiceSummary) => s._count?.tokens ?? 0
    return list.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'wait') return Number(b.isActive) - Number(a.isActive) || wait(a) - wait(b)
      if (sort === 'queue') return Number(b.isActive) - Number(a.isActive) || len(a) - len(b)
      return Number(b.isActive) - Number(a.isActive) || wait(a) - wait(b) || a.name.localeCompare(b.name)
    })
  }, [services, query, filter, sort])

  const open = services.filter((s) => s.isActive)
  const waiting = open.reduce((n, s) => n + (s._count?.tokens ?? 0), 0)
  const avgWait = open.length ? open.reduce((n, s) => n + (s.estimatedWaitTime ?? 0), 0) / open.length : null
  const avg = splitMinutes(avgWait)

  return (
    <div>
      {/* Page header */}
      <div className="border-b border-ink-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-brand-700">Services</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Choose a service</h1>
              <p className="mt-2 max-w-xl text-ink-500">
                Compare live queues and estimated waits, then join the one you need.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <LiveIndicator live={!isError} label={dataUpdatedAt ? `Updated ${relativeTime(dataUpdatedAt)}` : 'Loading…'} />
              <Button variant="secondary" size="sm" onClick={() => refetch()} disabled={isFetching} aria-label="Refresh services">
                <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Summary */}
          <dl className="mt-8 grid grid-cols-3 gap-3 sm:gap-4">
            <SummaryStat icon={<span className="h-2 w-2 rounded-full bg-brand-500" />} label="Open now" value={isLoading ? null : `${counts.open}`} suffix={isLoading ? '' : `of ${counts.all}`} />
            <SummaryStat icon={<Users className="h-4 w-4" />} label="Waiting" value={isLoading ? null : `${waiting}`} />
            <SummaryStat icon={<Hourglass className="h-4 w-4" />} label="Avg. wait" value={isLoading ? null : avg.value} suffix={avg.unit} />
          </dl>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, description or location"
              aria-label="Search services"
              className="h-10 w-full rounded-lg border border-ink-200 bg-white pl-10 pr-9 text-sm shadow-xs outline-none transition placeholder:text-ink-400 hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex w-full items-center gap-2 md:w-auto">
            <div className="inline-flex flex-1 rounded-lg border border-ink-200 bg-white p-0.5 shadow-xs md:flex-none" role="tablist" aria-label="Filter by status">
              {(['all', 'open', 'closed'] as Filter[]).map((f) => (
                <button
                  key={f}
                  role="tab"
                  aria-selected={filter === f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    'flex-1 rounded-md px-2.5 py-1.5 text-sm font-medium capitalize transition-colors md:flex-none md:px-3',
                    filter === f ? 'bg-ink-950 text-white shadow-xs' : 'text-ink-600 hover:text-ink-950'
                  )}
                >
                  {f}
                  <span className={cn('tabular ml-1.5 text-xs', filter === f ? 'text-ink-300' : 'text-ink-400')}>{counts[f]}</span>
                </button>
              ))}
            </div>

            <label className="relative shrink-0">
              <span className="sr-only">Sort services</span>
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-10 w-[7.5rem] appearance-none truncate rounded-lg border border-ink-200 bg-white pl-8 pr-7 text-sm font-medium sm:w-auto sm:pr-8 text-ink-700 shadow-xs outline-none hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
              </svg>
            </label>
          </div>
        </div>

        {/* Results */}
        <div className="mt-6">
          {isLoading ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ServiceCardSkeleton key={i} />
              ))}
            </div>
          ) : isError ? (
            <Card>
              <EmptyState
                icon={<ServerCrash />}
                title="We couldn’t load services"
                description={apiErrorMessage(error)}
                action={
                  <Button onClick={() => refetch()} loading={isFetching}>
                    <RefreshCw className="h-4 w-4" />
                    Try again
                  </Button>
                }
              />
            </Card>
          ) : visible.length === 0 ? (
            <Card>
              <EmptyState
                icon={<SearchX />}
                title={services.length === 0 ? 'No services yet' : 'No matching services'}
                description={
                  services.length === 0
                    ? 'Services will appear here once an organization publishes them.'
                    : 'Try a different search term or show all services.'
                }
                action={
                  services.length > 0 && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setQuery('')
                        setFilter('all')
                      }}
                    >
                      Clear filters
                    </Button>
                  )
                }
              />
            </Card>
          ) : (
            <>
              <p className="mb-4 text-sm text-ink-500" aria-live="polite">
                Showing <span className="font-medium text-ink-800">{visible.length}</span>{' '}
                {visible.length === 1 ? 'service' : 'services'}
              </p>
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {visible.map((s, i) => (
                  <ServiceCard key={s.id} service={s} index={i} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ================================================================== */

function SummaryStat({
  icon,
  label,
  value,
  suffix,
}: {
  icon: React.ReactNode
  label: string
  value: string | null
  suffix?: string
}) {
  return (
    <div className="rounded-xl border border-ink-200 bg-ink-50/50 px-4 py-3 sm:px-5 sm:py-4">
      <dt className="flex items-center gap-2 text-xs font-medium text-ink-500 sm:text-sm">
        <span className="hidden text-ink-400 sm:inline-flex">{icon}</span>
        {label}
      </dt>
      <dd className="mt-1 flex items-baseline gap-1">
        {value == null ? (
          <Skeleton className="h-7 w-12" />
        ) : (
          <>
            <span className="tabular text-2xl font-semibold tracking-tight text-ink-950 sm:text-[28px]">{value}</span>
            {suffix && <span className="text-sm text-ink-500">{suffix}</span>}
          </>
        )}
      </dd>
    </div>
  )
}

function ServiceCard({ service: s, index }: { service: ServiceSummary; index: number }) {
  const count = s._count?.tokens ?? 0
  const capacity = s.maxConcurrentTokens || 0
  const load = capacity ? Math.min(1, count / capacity) : 0
  const perVisit = s.estimatedServiceTimeMinutes ?? Math.round((s.estimatedServiceTime ?? 0) / 60)
  const busy = load >= 0.8
  const full = capacity > 0 && count >= capacity

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[17px] font-semibold text-ink-950 group-hover:text-brand-800">{s.name}</h2>
          {s.address && (
            <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-ink-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{s.address}</span>
            </p>
          )}
        </div>
        {s.isActive ? (
          full ? (
            <Badge tone="danger" dot pulse={false}>Full</Badge>
          ) : busy ? (
            <Badge tone="signal" dot>Busy</Badge>
          ) : (
            <Badge tone="brand" dot>Open</Badge>
          )
        ) : (
          <Badge tone="neutral" dot pulse={false}>Closed</Badge>
        )}
      </div>

      <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-ink-600">
        {s.description || 'Walk-in service with digital queuing.'}
      </p>

      <dl className="mt-5 grid grid-cols-3 divide-x divide-ink-100 rounded-xl border border-ink-100 bg-ink-50/60">
        <MiniStat label="Waiting" value={s.isActive ? String(count) : '—'} />
        <MiniStat label="Est. wait" value={s.isActive ? formatWait(s.estimatedWaitTime ?? 0) : '—'} />
        <MiniStat label="Per visit" value={perVisit ? `${perVisit} min` : '—'} />
      </dl>

      {s.isActive && capacity > 0 && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-ink-500">
            <span>Queue capacity</span>
            <span className="tabular">
              {count} / {capacity}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100">
            <div
              className={cn('h-full rounded-full transition-all', full ? 'bg-danger-500' : busy ? 'bg-signal-400' : 'bg-brand-500')}
              style={{ width: `${Math.max(3, load * 100)}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-auto pt-5">
        <div
          className={cn(
            'flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors',
            s.isActive
              ? 'border-transparent bg-ink-950 text-white group-hover:bg-brand-700'
              : 'border-ink-200 bg-white text-ink-400'
          )}
        >
          {s.isActive ? (full ? 'View queue' : 'Join queue') : 'Currently closed'}
          {s.isActive ? (
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          ) : (
            <Clock className="h-4 w-4" />
          )}
        </div>
      </div>
    </>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.04 }}
    >
      {s.isActive ? (
        <Link
          href={`/services/${s.id}`}
          className="group flex h-full flex-col rounded-2xl border border-ink-200 bg-white p-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-raised sm:p-6"
        >
          {body}
        </Link>
      ) : (
        <div className="flex h-full flex-col rounded-2xl border border-dashed border-ink-200 bg-white/60 p-5 opacity-80 sm:p-6" aria-disabled>
          {body}
        </div>
      )}
    </motion.div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-3 py-2.5">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</dt>
      <dd className="tabular mt-0.5 truncate text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  )
}

function ServiceCardSkeleton() {
  return (
    <div className="rounded-2xl border border-ink-200 bg-white p-6 shadow-card">
      <div className="flex justify-between">
        <div className="space-y-2">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-5 w-14 rounded-full" />
      </div>
      <Skeleton className="mt-4 h-4 w-full" />
      <Skeleton className="mt-2 h-4 w-2/3" />
      <Skeleton className="mt-5 h-14 w-full rounded-xl" />
      <Skeleton className="mt-5 h-10 w-full rounded-lg" />
    </div>
  )
}
