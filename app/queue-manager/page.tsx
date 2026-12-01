'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, ArrowRight, CheckCircle2, Hourglass, ListOrdered, Megaphone, RefreshCw, Ticket } from 'lucide-react'
import { toast } from 'sonner'
import { queueManagerAPI, servicesAPI } from '@/lib/api'
import { useSocket } from '@/lib/socket'
import { Button } from '@/components/ui/button'
import { Kpi, Meter, PageBody, PageHeader, Panel } from '@/components/staff/ui'
import { apiErrorMessage, formatWait, relativeTime } from '@/lib/queue'
import { cn } from '@/lib/utils'

export default function QueueManagerOverview() {
  const queryClient = useQueryClient()
  const { socket } = useSocket()
  const [name, setName] = useState('')
  const [calling, setCalling] = useState<string | null>(null)

  useEffect(() => setName(localStorage.getItem('queueManagerName') ?? ''), [])

  const stats = useQuery<{ activeTokens: number; completedToday: number; totalTokens: number }>({
    queryKey: ['qm', 'stats'],
    queryFn: async () => (await queueManagerAPI.getStats()).data,
    refetchInterval: 20_000,
  })
  const activity = useQuery<any[]>({
    queryKey: ['qm', 'activity'],
    queryFn: async () => (await queueManagerAPI.getRecentActivity()).data,
    refetchInterval: 20_000,
  })
  const services = useQuery<any[]>({
    queryKey: ['services'],
    queryFn: async () => (await servicesAPI.getAll()).data,
    refetchInterval: 20_000,
  })

  useEffect(() => {
    if (!socket) return
    const refresh = () => queryClient.invalidateQueries()
    socket.on('queue:update', refresh)
    return () => {
      socket.off('queue:update', refresh)
    }
  }, [socket, queryClient])

  const open = (services.data ?? []).filter((s) => s.isActive).sort((a, b) => (b._count?.tokens ?? 0) - (a._count?.tokens ?? 0))
  const longest = open[0]

  const callNext = async (svc: any) => {
    setCalling(svc.id)
    try {
      await queueManagerAPI.callNextToken(svc.id)
      toast.success(`Next visitor called for ${svc.name}`)
      queryClient.invalidateQueries()
    } catch (err) {
      toast.error(apiErrorMessage(err))
    } finally {
      setCalling(null)
    }
  }

  const s = stats.data
  const fetching = stats.isFetching || services.isFetching

  return (
    <>
      <PageHeader
        eyebrow="Queue manager"
        title={name ? `Hi ${name.split(' ')[0]}` : 'Overview'}
        description="Your counters at a glance. Call the next visitor right from here."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => queryClient.invalidateQueries()} disabled={fetching}>
              <RefreshCw className={cn('h-3.5 w-3.5', fetching && 'animate-spin')} /> Refresh
            </Button>
            <Button asChild size="sm">
              <Link href="/queue-manager/queue">
                <ListOrdered className="h-3.5 w-3.5" /> Open console
              </Link>
            </Button>
          </>
        }
      />
      <PageBody>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Kpi label="In progress" value={s?.activeTokens ?? '—'} icon={<Ticket />} loading={stats.isLoading} accent="brand" hint="Waiting, called or being served" />
          <Kpi label="Served today" value={s?.completedToday ?? '—'} icon={<CheckCircle2 />} loading={stats.isLoading} />
          <Kpi label="Longest queue" value={longest ? longest._count?.tokens ?? 0 : '—'} icon={<Hourglass />} loading={services.isLoading} hint={longest?.name} />
          <Kpi label="All-time tokens" value={s?.totalTokens?.toLocaleString() ?? '—'} loading={stats.isLoading} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <Panel title="Counters" description="Open services, busiest first" flush>
            {services.isLoading ? (
              <div className="space-y-2 p-5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="skeleton h-14 w-full" />
                ))}
              </div>
            ) : open.length === 0 ? (
              <p className="p-10 text-center text-sm text-ink-500">No services are open right now.</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {open.map((svc) => {
                  const n = svc._count?.tokens ?? 0
                  const cap = svc.maxConcurrentTokens || 0
                  return (
                    <li key={svc.id} className="flex items-center gap-4 px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="truncate text-sm font-semibold text-ink-900">{svc.name}</p>
                          <p className="tabular shrink-0 text-xs text-ink-500">
                            <span className="text-sm font-semibold text-ink-950">{n}</span> waiting · {formatWait(svc.estimatedWaitTime ?? 0)}
                          </p>
                        </div>
                        <div className="mt-2">
                          <Meter value={n} max={cap || Math.max(n, 1)} tone={cap && n / cap >= 1 ? 'danger' : cap && n / cap >= 0.8 ? 'signal' : 'brand'} />
                        </div>
                      </div>
                      <Button size="sm" variant={n ? 'primary' : 'secondary'} disabled={!n} loading={calling === svc.id} onClick={() => callNext(svc)}>
                        <Megaphone className="h-3.5 w-3.5" /> Call next
                      </Button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>

          <Panel
            title="Recent activity"
            flush
            actions={
              <Link href="/queue-manager/queue" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
                Console <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            {activity.isLoading ? (
              <div className="space-y-2 p-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="skeleton h-9 w-full" />
                ))}
              </div>
            ) : !activity.data?.length ? (
              <p className="p-10 text-center text-sm text-ink-500">No activity yet.</p>
            ) : (
              <ul className="max-h-[420px] divide-y divide-ink-100 overflow-y-auto">
                {activity.data.slice(0, 15).map((a) => (
                  <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-500">
                      <Activity className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-ink-800">{String(a.message).replace(/_/g, ' ')}</p>
                      <p className="text-xs text-ink-400">{relativeTime(a.timestamp ?? a.updatedAt ?? a.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </PageBody>
    </>
  )
}
