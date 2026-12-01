'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ListOrdered,
  RefreshCw,
  ShieldAlert,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react'
import { adminAPI, servicesAPI } from '@/lib/api'
import { analyticsService } from '@/lib/api/analytics'
import { DateRangePreset } from '@/types/analytics'
import { useSocket } from '@/lib/socket'
import { Button } from '@/components/ui/button'
import { Kpi, Meter, PageBody, PageHeader, Panel } from '@/components/staff/ui'
import BarChart from '@/components/analytics/BarChart'
import { ChartEmpty } from '@/components/analytics/chart-kit'
import { formatWait, relativeTime } from '@/lib/queue'
import { cn } from '@/lib/utils'

interface DashboardStats {
  totalUsers: number
  totalServices: number
  activeTokens: number
  completedToday: number
  avgWaitTime: number
  systemHealth: number
}

interface ActivityItem {
  id: string
  type: string
  message: string
  timestamp: string
  severity: 'info' | 'warning' | 'error' | 'success'
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function AdminOverviewPage() {
  const { socket } = useSocket()
  const [name, setName] = useState('')
  const [, tick] = useState(0)

  useEffect(() => {
    setName(localStorage.getItem('adminName') ?? '')
    const id = setInterval(() => tick((n) => n + 1), 20_000)
    return () => clearInterval(id)
  }, [])

  const stats = useQuery<DashboardStats>({
    queryKey: ['admin', 'stats'],
    queryFn: async () => (await adminAPI.getStats()).data,
    refetchInterval: 30_000,
  })
  const activity = useQuery<ActivityItem[]>({
    queryKey: ['admin', 'activity'],
    queryFn: async () => (await adminAPI.getRecentActivity()).data,
    refetchInterval: 30_000,
  })
  const services = useQuery<any[]>({
    queryKey: ['services'],
    queryFn: async () => (await servicesAPI.getAll()).data,
    refetchInterval: 30_000,
  })
  const hourly = useQuery({
    queryKey: ['admin', 'peak-today'],
    queryFn: () => analyticsService.getPeakHours({ preset: DateRangePreset.TODAY }),
    refetchInterval: 120_000,
  })

  // Real-time pushes (if the backend emits them) refresh the cached queries
  useEffect(() => {
    if (!socket) return
    const refresh = () => {
      stats.refetch()
      activity.refetch()
      services.refetch()
    }
    socket.on('admin:stats_update', refresh)
    socket.on('admin:activity', refresh)
    socket.on('queue:update', refresh)
    return () => {
      socket.off('admin:stats_update', refresh)
      socket.off('admin:activity', refresh)
      socket.off('queue:update', refresh)
    }
  }, [socket]) // eslint-disable-line react-hooks/exhaustive-deps

  const s = stats.data
  const board = useMemo(
    () =>
      (services.data ?? [])
        .slice()
        .sort((a, b) => Number(b.isActive) - Number(a.isActive) || (b._count?.tokens ?? 0) - (a._count?.tokens ?? 0)),
    [services.data]
  )
  const busiest = board.filter((x) => x.isActive && (x._count?.tokens ?? 0) > 0).length
  const hourData = (hourly.data?.hourlyDistribution ?? [])
    .filter((h) => h.hour >= 6 && h.hour <= 21)
    .map((h) => ({ hour: `${String(h.hour).padStart(2, '0')}:00`, tokens: h.tokenCount }))
  const refreshing = stats.isFetching || activity.isFetching || services.isFetching

  return (
    <>
      <PageHeader
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        title={`${greeting()}${name ? `, ${name.split(' ')[0]}` : ''}`}
        description="Here’s what’s happening across your queues right now."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                stats.refetch()
                activity.refetch()
                services.refetch()
                hourly.refetch()
              }}
              disabled={refreshing}
            >
              <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} /> Refresh
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/queue">
                <ListOrdered className="h-3.5 w-3.5" /> Open live queue
              </Link>
            </Button>
          </>
        }
      />

      <PageBody>
        {stats.isError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Couldn’t load live statistics.
            </span>
            <Button size="sm" variant="secondary" onClick={() => stats.refetch()}>
              Retry
            </Button>
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Kpi label="In queue now" value={s?.activeTokens ?? '—'} icon={<Ticket />} loading={stats.isLoading} accent="brand" hint={`${busiest} services with people waiting`} />
          <Kpi label="Served today" value={s?.completedToday ?? '—'} icon={<CheckCircle2 />} loading={stats.isLoading} hint="Completed since midnight" />
          <Kpi label="Average wait" value={s ? formatWait(s.avgWaitTime) : '—'} icon={<Clock />} loading={stats.isLoading} hint="Across services with a queue" />
          <Kpi label="Registered visitors" value={s?.totalUsers?.toLocaleString() ?? '—'} icon={<Users />} loading={stats.isLoading} hint={`${s?.totalServices ?? '—'} services open`} />
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          {/* Today's traffic */}
          <Panel
            className="xl:col-span-2"
            title="Today’s traffic"
            description="Tokens issued per hour"
            actions={
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/analytics/peak-hours">
                  Peak hours <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            }
          >
            {hourly.isLoading ? (
              <div className="skeleton h-[260px] w-full rounded-xl" />
            ) : hourly.isError ? (
              <ChartEmpty height={260} label="Analytics are unavailable right now" />
            ) : hourData.every((d) => d.tokens === 0) ? (
              <ChartEmpty height={260} label="No tokens issued yet today" />
            ) : (
              <BarChart data={hourData} xKey="hour" yKeys={[{ key: 'tokens', name: 'Tokens', color: '' }]} height={260} showLegend={false} />
            )}
          </Panel>

          {/* Activity */}
          <Panel title="Recent activity" description="Latest token events" flush>
            {activity.isLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton h-10 w-full" />
                ))}
              </div>
            ) : !activity.data?.length ? (
              <p className="px-5 py-10 text-center text-sm text-ink-500">No activity yet.</p>
            ) : (
              <ul className="max-h-[316px] divide-y divide-ink-100 overflow-y-auto">
                {activity.data.slice(0, 14).map((a) => (
                  <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                    <span
                      className={cn(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg [&_svg]:h-3.5 [&_svg]:w-3.5',
                        a.severity === 'success' && 'bg-brand-50 text-brand-700',
                        a.severity === 'warning' && 'bg-signal-50 text-signal-700',
                        a.severity === 'error' && 'bg-danger-50 text-danger-600',
                        a.severity === 'info' && 'bg-info-50 text-info-600'
                      )}
                    >
                      {a.severity === 'success' ? <CheckCircle2 /> : a.severity === 'warning' ? <AlertTriangle /> : a.severity === 'error' ? <XCircle /> : <Activity />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-ink-800">{a.message}</p>
                      <p className="mt-0.5 text-xs text-ink-400">{relativeTime(a.timestamp)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Live service board */}
        <Panel
          title="Service load"
          description="Live queue length against each counter’s capacity"
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/services">
                Manage services <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          }
          flush
        >
          {services.isLoading ? (
            <div className="grid gap-px bg-ink-100 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white p-5">
                  <div className="skeleton h-4 w-40" />
                  <div className="skeleton mt-3 h-2 w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-px bg-ink-100 sm:grid-cols-2 lg:grid-cols-3">
              {board.map((svc) => {
                const n = svc._count?.tokens ?? 0
                const cap = svc.maxConcurrentTokens || 0
                const load = cap ? n / cap : 0
                return (
                  <div key={svc.id} className={cn('bg-white p-5', !svc.isActive && 'bg-ink-50/60')}>
                    <div className="flex items-center justify-between gap-3">
                      <p className={cn('truncate text-sm font-semibold', svc.isActive ? 'text-ink-900' : 'text-ink-400')}>{svc.name}</p>
                      {svc.isActive ? (
                        <span className="tabular shrink-0 text-sm font-semibold text-ink-950">
                          {n}
                          <span className="font-normal text-ink-400"> / {cap || '∞'}</span>
                        </span>
                      ) : (
                        <span className="shrink-0 text-xs font-medium text-ink-400">Closed</span>
                      )}
                    </div>
                    <div className="mt-3">
                      <Meter value={svc.isActive ? n : 0} max={cap || Math.max(n, 1)} tone={load >= 1 ? 'danger' : load >= 0.8 ? 'signal' : 'brand'} />
                    </div>
                    <p className="mt-2 text-xs text-ink-500">{svc.isActive ? `Est. wait ${formatWait(svc.estimatedWaitTime ?? 0)}` : 'Not accepting tokens'}</p>
                  </div>
                )
              })}
            </div>
          )}
        </Panel>

        {/* Shortcuts */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: '/admin/services', icon: Building2, title: 'Services', body: 'Create counters, set capacity and geofences' },
            { href: '/admin/queue', icon: ListOrdered, title: 'Live queue', body: 'Call, serve and complete tokens' },
            { href: '/admin/users', icon: Users, title: 'Visitors', body: 'Verify, review and restrict accounts' },
            { href: '/admin/abuse', icon: ShieldAlert, title: 'Abuse & risk', body: 'Investigate flagged behaviour' },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="group flex items-start gap-3 rounded-2xl border border-ink-200/80 bg-white p-4 shadow-card transition hover:border-ink-300 hover:shadow-raised"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-950 text-white">
                <l.icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-semibold text-ink-900">
                  {l.title}
                  <ArrowRight className="h-3.5 w-3.5 text-ink-400 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="mt-0.5 block text-xs text-ink-500">{l.body}</span>
              </span>
            </Link>
          ))}
        </div>
      </PageBody>
    </>
  )
}
