'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, ChevronRight, History, LogOut, RefreshCw, Search, ServerCrash, Ticket, X } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth, useMyTokens, type MyToken } from '@/hooks/useQueueData'
import { apiErrorMessage, formatClock, formatDay, isLiveStatus, statusMeta } from '@/lib/queue'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, EmptyState, Skeleton, StatusBadge } from '@/components/ui/primitives'
import { EmailOtpFlow } from '@/components/user/EmailOtpFlow'
import { cn } from '@/lib/utils'

type Tab = 'all' | 'live' | 'completed' | 'ended'

export default function MyTokensPage() {
  const { hydrated, isAuthenticated } = useAuth()

  if (!hydrated) return <PageSkeleton />
  if (!isAuthenticated) return <SignInView />
  return <TokensView />
}

/* ================================================================== */

function SignInView() {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-24">
      <div>
        <p className="text-sm font-semibold text-brand-700">My tokens</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Find your place in line</h1>
        <p className="mt-4 text-lg text-ink-500">
          Verify the email you used to join a queue and we’ll bring up your live and past tokens — on any device.
        </p>
        <ul className="mt-8 space-y-3 text-sm text-ink-600">
          {['See your live position instantly', 'Review your visit history', 'Leave a queue if plans change'].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M2.5 6.5l2.2 2L9.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              {t}
            </li>
          ))}
        </ul>
      </div>
      <Card className="p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Sign in with your email</h2>
        <p className="mb-6 mt-1 text-sm text-ink-500">We’ll send a one-time code. No password required.</p>
        <EmailOtpFlow
          onVerified={() => {
            toast.success('Signed in')
          }}
          verifyLabel="Verify & view tokens"
        />
        <p className="mt-6 border-t border-ink-100 pt-5 text-center text-sm text-ink-500">
          New here?{' '}
          <Link href="/services" className="font-medium text-brand-700 hover:text-brand-800">
            Get your first token
          </Link>
        </p>
      </Card>
    </div>
  )
}

/* ================================================================== */

function TokensView() {
  const { user, logout } = useAuth()
  const queryClient = useQueryClient()
  const { data, isLoading, isError, error, refetch, isFetching } = useMyTokens()
  const [tab, setTab] = useState<Tab>('all')
  const [query, setQuery] = useState('')

  const tokens = data ?? []
  const live = tokens.filter((t) => isLiveStatus(t.status))
  const completed = tokens.filter((t) => t.status === 'COMPLETED')
  const ended = tokens.filter((t) => ['CANCELLED', 'NO_SHOW', 'EXPIRED'].includes(t.status))
  const finished = completed.length + ended.length
  const completionRate = finished ? Math.round((completed.length / finished) * 100) : null

  const filtered = useMemo(() => {
    const base = tab === 'live' ? live : tab === 'completed' ? completed : tab === 'ended' ? ended : tokens
    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter((t) => t.tokenNumber.toLowerCase().includes(q) || t.service?.name?.toLowerCase().includes(q))
  }, [tab, query, tokens, live, completed, ended])

  const handleLogout = () => {
    logout()
    queryClient.removeQueries({ queryKey: ['my-tokens'] })
    toast.success('Signed out')
  }

  const initial = (user?.email ?? 'U').charAt(0).toUpperCase()

  return (
    <div>
      {/* Header */}
      <div className="border-b border-ink-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-950 text-xl font-semibold text-white">
                {initial}
              </span>
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">My tokens</h1>
                <p className="truncate text-sm text-ink-500">{user?.email}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button asChild>
                <Link href="/services">
                  <Ticket className="h-4 w-4" />
                  New token
                </Link>
              </Button>
              <Button variant="secondary" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Live now" value={isLoading ? null : live.length} accent />
            <Stat label="Completed" value={isLoading ? null : completed.length} />
            <Stat label="Cancelled or missed" value={isLoading ? null : ended.length} />
            <Stat label="Completion rate" value={isLoading ? null : completionRate == null ? '—' : `${completionRate}%`} />
          </dl>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {isError ? (
          <Card>
            <EmptyState
              icon={<ServerCrash />}
              title="We couldn’t load your tokens"
              description={apiErrorMessage(error)}
              action={
                <Button onClick={() => refetch()} loading={isFetching}>
                  <RefreshCw className="h-4 w-4" /> Try again
                </Button>
              }
            />
          </Card>
        ) : (
          <>
            {/* Live tokens */}
            {(isLoading || live.length > 0) && (
              <section aria-labelledby="live-heading">
                <h2 id="live-heading" className="mb-3 text-sm font-semibold text-ink-900">
                  Live tokens
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {isLoading
                    ? Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)
                    : live.map((t) => <LiveTokenCard key={t.id} token={t} />)}
                </div>
              </section>
            )}

            {/* History */}
            <Card>
              <CardHeader icon={<History />} title="Token history" description="Your 20 most recent tokens" />
              <div className="flex flex-col gap-3 border-b border-ink-100 px-5 pb-4 pt-4 sm:px-6 md:flex-row md:items-center md:justify-between">
                <div className="scrollbar-none -mx-1 flex overflow-x-auto px-1" role="tablist" aria-label="Filter tokens">
                  <div className="inline-flex rounded-lg bg-ink-100 p-0.5">
                    {(
                      [
                        ['all', 'All', tokens.length],
                        ['live', 'Live', live.length],
                        ['completed', 'Completed', completed.length],
                        ['ended', 'Cancelled', ended.length],
                      ] as [Tab, string, number][]
                    ).map(([key, label, n]) => (
                      <button
                        key={key}
                        role="tab"
                        aria-selected={tab === key}
                        onClick={() => setTab(key)}
                        className={cn(
                          'whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                          tab === key ? 'bg-white text-ink-950 shadow-xs' : 'text-ink-500 hover:text-ink-900'
                        )}
                      >
                        {label} <span className="tabular text-xs text-ink-400">{n}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative md:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search token or service"
                    aria-label="Search tokens"
                    className="h-9 w-full rounded-lg border border-ink-200 bg-white pl-9 pr-8 text-sm outline-none placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 [&::-webkit-search-cancel-button]:hidden"
                  />
                  {query && (
                    <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-400 hover:text-ink-700" aria-label="Clear search">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {isLoading ? (
                <div className="divide-y divide-ink-100">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 px-6 py-4">
                      <Skeleton className="h-10 w-16 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon={<Ticket />}
                  title={tokens.length === 0 ? 'No tokens yet' : 'Nothing matches'}
                  description={tokens.length === 0 ? 'When you join a queue, your tokens will appear here.' : 'Try another filter or search term.'}
                  action={
                    tokens.length === 0 ? (
                      <Button asChild>
                        <Link href="/services">Browse services</Link>
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-ink-100">
                  {filtered.map((t) => (
                    <HistoryRow key={t.id} token={t} />
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}
      </div>
    </div>
  )
}

/* ================================================================== */

function Stat({ label, value, accent }: { label: string; value: number | string | null; accent?: boolean }) {
  return (
    <div className={cn('rounded-xl border px-4 py-3.5', accent ? 'border-brand-200 bg-brand-50/70' : 'border-ink-200 bg-ink-50/50')}>
      <dt className={cn('text-xs font-medium', accent ? 'text-brand-800' : 'text-ink-500')}>{label}</dt>
      <dd className="tabular mt-1 text-2xl font-semibold tracking-tight text-ink-950">
        {value == null ? <Skeleton className="h-7 w-10" /> : value}
      </dd>
    </div>
  )
}

function LiveTokenCard({ token }: { token: MyToken }) {
  const called = token.status === 'CALLED'
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Link
        href={`/token/${token.id}`}
        className={cn(
          'group flex items-center gap-5 rounded-2xl border p-5 shadow-card transition-[box-shadow,border-color] hover:shadow-raised',
          called ? 'animate-signal-pulse border-signal-300 bg-signal-50' : 'border-ink-200 bg-white hover:border-ink-300'
        )}
      >
        <div
          className={cn(
            'flex h-16 min-w-[5.5rem] items-center justify-center rounded-xl px-3 font-mono text-2xl font-bold',
            called ? 'bg-signal-500 text-ink-950' : 'bg-ink-950 text-white'
          )}
        >
          {token.tokenNumber}
        </div>
        <div className="min-w-0 flex-1">
          <StatusBadge status={token.status} />
          <p className="mt-1.5 truncate font-semibold text-ink-900">{token.service?.name ?? 'Service'}</p>
          <p className="text-sm text-ink-500">
            {called ? 'Proceed to the counter now' : `Position #${token.queuePosition} · joined ${formatClock(token.createdAt)}`}
          </p>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-700" />
      </Link>
    </motion.div>
  )
}

function HistoryRow({ token }: { token: MyToken }) {
  const ended = token.completedAt || token.cancelledAt
  return (
    <li>
      <Link href={`/token/${token.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ink-50/70 sm:px-6">
        <span className="flex h-10 min-w-[4.25rem] items-center justify-center rounded-lg bg-ink-100 px-2 font-mono text-sm font-bold text-ink-800">
          {token.tokenNumber}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink-900">{token.service?.name ?? 'Service'}</p>
          <p className="text-xs text-ink-500">
            {formatDay(token.createdAt)} · {formatClock(token.createdAt)}
            {ended && ` → ${formatClock(ended)}`}
          </p>
        </div>
        <StatusBadge status={token.status} className="hidden sm:inline-flex" />
        <span className={cn('text-xs font-semibold sm:hidden', statusMeta(token.status).tone === 'danger' ? 'text-danger-600' : 'text-ink-500')}>
          {statusMeta(token.status).label}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-300 group-hover:text-ink-600" />
      </Link>
    </li>
  )
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Skeleton className="h-14 w-64" />
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
      <Skeleton className="mt-8 h-80 rounded-2xl" />
    </div>
  )
}
