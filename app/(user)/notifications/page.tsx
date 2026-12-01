'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Activity, BellRing, CheckCircle2, ChevronRight, CircleSlash, RefreshCw, ServerCrash, Ticket, UserCheck } from 'lucide-react'
import { useAuth, useMyTokens, type MyToken } from '@/hooks/useQueueData'
import { useSocket } from '@/lib/socket'
import { useQueryClient } from '@tanstack/react-query'
import { apiErrorMessage, formatClock, formatDay, relativeTime } from '@/lib/queue'
import { Button } from '@/components/ui/button'
import { Card, EmptyState, Skeleton } from '@/components/ui/primitives'
import { EmailOtpFlow } from '@/components/user/EmailOtpFlow'
import { cn } from '@/lib/utils'

type Kind = 'issued' | 'called' | 'serving' | 'completed' | 'cancelled' | 'missed'

interface Event {
  id: string
  kind: Kind
  at: string
  token: MyToken
}

const KIND: Record<Kind, { title: (t: MyToken) => string; icon: React.ReactNode; tone: string }> = {
  issued: { title: (t) => `Joined the queue at ${t.service?.name ?? 'a service'}`, icon: <Ticket />, tone: 'bg-brand-100 text-brand-700' },
  called: { title: () => 'You were called to the counter', icon: <BellRing />, tone: 'bg-signal-100 text-signal-700' },
  serving: { title: () => 'Service started', icon: <UserCheck />, tone: 'bg-info-100 text-info-700' },
  completed: { title: () => 'Visit completed', icon: <CheckCircle2 />, tone: 'bg-ink-900 text-white' },
  cancelled: { title: () => 'Token cancelled', icon: <CircleSlash />, tone: 'bg-danger-50 text-danger-600' },
  missed: { title: () => 'Marked as a no-show', icon: <CircleSlash />, tone: 'bg-danger-50 text-danger-600' },
}

type Filter = 'all' | 'alerts'

export default function ActivityPage() {
  const { hydrated, isAuthenticated } = useAuth()
  const { data, isLoading, isError, error, refetch, isFetching } = useMyTokens()
  const { socket } = useSocket()
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<Filter>('all')

  // Refresh the feed on any real-time token event
  useEffect(() => {
    if (!socket) return
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['my-tokens'] })
    socket.on('token:your_turn', refresh)
    socket.on('token:cancelled', refresh)
    socket.on('token:update', refresh)
    return () => {
      socket.off('token:your_turn', refresh)
      socket.off('token:cancelled', refresh)
      socket.off('token:update', refresh)
    }
  }, [socket, queryClient])

  const events = useMemo(() => {
    const list: Event[] = []
    for (const t of data ?? []) {
      list.push({ id: `${t.id}-i`, kind: 'issued', at: t.createdAt, token: t })
      if (t.calledAt) list.push({ id: `${t.id}-c`, kind: 'called', at: t.calledAt, token: t })
      if (t.serviceStartedAt) list.push({ id: `${t.id}-s`, kind: 'serving', at: t.serviceStartedAt, token: t })
      if (t.completedAt && t.status === 'COMPLETED') list.push({ id: `${t.id}-d`, kind: 'completed', at: t.completedAt, token: t })
      if (t.status === 'CANCELLED') list.push({ id: `${t.id}-x`, kind: 'cancelled', at: t.cancelledAt ?? t.createdAt, token: t })
      if (t.status === 'NO_SHOW') list.push({ id: `${t.id}-n`, kind: 'missed', at: t.cancelledAt ?? t.calledAt ?? t.createdAt, token: t })
    }
    return list
      .filter((e) => filter === 'all' || ['called', 'cancelled', 'missed'].includes(e.kind))
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
  }, [data, filter])

  const groups = useMemo(() => {
    const map = new Map<string, Event[]>()
    for (const e of events) {
      const key = formatDay(e.at)
      map.set(key, [...(map.get(key) ?? []), e])
    }
    return Array.from(map.entries())
  }, [events])

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="mt-8 h-96 rounded-2xl" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-ink-950 text-white">
            <Activity className="h-5 w-5" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">Sign in to see your activity</h1>
          <p className="mt-2 text-ink-500">Verify your email to view updates about your tokens.</p>
        </div>
        <Card className="mt-8 p-6">
          <EmailOtpFlow onVerified={() => {}} verifyLabel="Verify & view activity" />
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-brand-700">Activity</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your queue updates</h1>
          <p className="mt-1 text-ink-500">Every change to your tokens, newest first.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-ink-100 p-0.5" role="tablist" aria-label="Filter activity">
            {(
              [
                ['all', 'All'],
                ['alerts', 'Alerts'],
              ] as [Filter, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                role="tab"
                aria-selected={filter === k}
                onClick={() => setFilter(k)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium',
                  filter === k ? 'bg-white text-ink-950 shadow-xs' : 'text-ink-500 hover:text-ink-900'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="icon" onClick={() => refetch()} aria-label="Refresh activity" disabled={isFetching}>
            <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
          </Button>
        </div>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <Card className="space-y-6 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </Card>
        ) : isError ? (
          <Card>
            <EmptyState
              icon={<ServerCrash />}
              title="We couldn’t load your activity"
              description={apiErrorMessage(error)}
              action={<Button onClick={() => refetch()}>Try again</Button>}
            />
          </Card>
        ) : events.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Activity />}
              title={filter === 'alerts' ? 'No alerts' : 'No activity yet'}
              description={filter === 'alerts' ? 'Calls and cancellations will show up here.' : 'Join a queue and your updates will appear here.'}
              action={
                filter === 'all' && (
                  <Button asChild>
                    <Link href="/services">Browse services</Link>
                  </Button>
                )
              }
            />
          </Card>
        ) : (
          <div className="space-y-8">
            {groups.map(([day, items]) => (
              <section key={day}>
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-400">{day}</h2>
                <Card>
                  <ol className="relative">
                    {items.map((e, i) => {
                      const k = KIND[e.kind]
                      return (
                        <motion.li
                          key={e.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(i, 10) * 0.03 }}
                          className="relative"
                        >
                          {i < items.length - 1 && <span className="absolute left-[38px] top-14 h-[calc(100%-2.5rem)] w-px bg-ink-100" aria-hidden />}
                          <Link href={`/token/${e.token.id}`} className="group flex items-start gap-4 px-5 py-4 transition-colors hover:bg-ink-50/60">
                            <span className={cn('relative z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&_svg]:h-4 [&_svg]:w-4', k.tone)}>
                              {k.icon}
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <p className="text-sm font-semibold text-ink-900">{k.title(e.token)}</p>
                              <p className="mt-0.5 text-xs text-ink-500">
                                Token <span className="font-mono font-bold text-ink-700">{e.token.tokenNumber}</span>
                                {e.kind !== 'issued' && e.token.service?.name && <> · {e.token.service.name}</>}
                                {e.kind === 'cancelled' && e.token.cancellationReason && <> · {e.token.cancellationReason}</>}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="tabular text-xs font-medium text-ink-600">{formatClock(e.at)}</p>
                              <p className="text-[11px] text-ink-400">{relativeTime(e.at)}</p>
                            </div>
                            <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-ink-300 group-hover:text-ink-600" />
                          </Link>
                        </motion.li>
                      )
                    })}
                  </ol>
                </Card>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
