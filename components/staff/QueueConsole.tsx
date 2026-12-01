'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BellRing,
  CheckCheck,
  ChevronRight,
  Clock,
  Megaphone,
  MoreHorizontal,
  Play,
  RefreshCw,
  SkipForward,
  Ticket,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useSocket } from '@/lib/socket'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { QueueScene } from '@/components/user/QueueScene'
import { PageBody, PageHeader, Panel, SearchInput, Segmented, Select, tableCls } from './ui'
import { apiErrorMessage, formatClock, formatDay, formatSeconds } from '@/lib/queue'
import { cn } from '@/lib/utils'

export interface QueueApi {
  getServices: () => Promise<{ data: any[] }>
  getTokens: (params?: any) => Promise<{ data: any[] }>
  callNextToken: (serviceId: string) => Promise<any>
  serveToken: (tokenId: string) => Promise<any>
  completeToken: (tokenId: string) => Promise<any>
  notifyUser: (tokenId: string, message: string) => Promise<any>
  cancelToken?: (tokenId: string, reason?: string) => Promise<any>
}

type Group = 'active' | 'completed' | 'no-show'

export function QueueConsole({ api, scope }: { api: QueueApi; scope: 'admin' | 'queue-manager' }) {
  const queryClient = useQueryClient()
  const { socket, isConnected } = useSocket()
  const [serviceId, setServiceId] = useState('all')
  const [group, setGroup] = useState<Group>('active')
  const [query, setQuery] = useState('')
  const [auto, setAuto] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [cancelTarget, setCancelTarget] = useState<any | null>(null)
  const [notifyTarget, setNotifyTarget] = useState<any | null>(null)
  const [text, setText] = useState('')

  const services = useQuery<any[]>({
    queryKey: [scope, 'services'],
    queryFn: async () => (await api.getServices()).data,
  })

  const tokensKey = [scope, 'tokens', serviceId, group]
  const tokens = useQuery<any[]>({
    queryKey: tokensKey,
    queryFn: async () => (await api.getTokens({ serviceId: serviceId === 'all' ? undefined : serviceId, group })).data,
    refetchInterval: auto ? 10_000 : false,
  })

  // Live: refresh when any queue changes
  useEffect(() => {
    if (!socket) return
    const refresh = () => queryClient.invalidateQueries({ queryKey: [scope, 'tokens'] })
    socket.on('queue:update', refresh)
    socket.on('token:called', refresh)
    return () => {
      socket.off('queue:update', refresh)
      socket.off('token:called', refresh)
    }
  }, [socket, queryClient, scope])

  const refresh = useCallback(() => queryClient.invalidateQueries({ queryKey: [scope, 'tokens'] }), [queryClient, scope])

  const run = async (key: string, fn: () => Promise<any>, ok: string) => {
    setBusy(key)
    try {
      await fn()
      toast.success(ok)
      await refresh()
    } catch (err) {
      toast.error(apiErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const list = tokens.data ?? []
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const base = q
      ? list.filter(
          (t) =>
            t.tokenNumber?.toLowerCase().includes(q) ||
            t.user?.email?.toLowerCase().includes(q) ||
            t.user?.phone?.toLowerCase().includes(q) ||
            t.service?.name?.toLowerCase().includes(q)
        )
      : list
    return base.slice().sort((a, b) => {
      if (group !== 'active') return new Date(b.updatedAt ?? b.createdAt).getTime() - new Date(a.updatedAt ?? a.createdAt).getTime()
      const rank = (s: string) => (s === 'IN_SERVICE' ? 0 : s === 'CALLED' ? 1 : 2)
      return rank(a.status) - rank(b.status) || a.queuePosition - b.queuePosition
    })
  }, [list, query, group])

  const counts = {
    waiting: list.filter((t) => t.status === 'ACTIVE').length,
    called: list.filter((t) => t.status === 'CALLED').length,
    serving: list.filter((t) => t.status === 'IN_SERVICE').length,
  }

  // Per-service queue summary for the "call next" rail
  const perService = useMemo(() => {
    const map = new Map<string, { id: string; name: string; waiting: number; called: number }>()
    for (const svc of services.data ?? []) if (svc.isActive !== false) map.set(svc.id, { id: svc.id, name: svc.name, waiting: 0, called: 0 })
    if (group === 'active')
      for (const t of list) {
        const row = map.get(t.serviceId)
        if (!row) continue
        if (t.status === 'ACTIVE') row.waiting++
        if (t.status === 'CALLED') row.called++
      }
    return Array.from(map.values()).sort((a, b) => b.waiting - a.waiting)
  }, [services.data, list, group])

  const selected = serviceId !== 'all' ? (services.data ?? []).find((s) => s.id === serviceId) : null
  const sceneServing = list.filter((t) => t.status === 'CALLED').sort((a, b) => a.queuePosition - b.queuePosition)
  const sceneWaiting = list.filter((t) => t.status === 'ACTIVE').sort((a, b) => a.queuePosition - b.queuePosition)

  return (
    <>
      <PageHeader
        eyebrow={scope === 'admin' ? 'Operations' : 'Counter'}
        title={scope === 'admin' ? 'Live queue' : 'Queue console'}
        description="Call the next visitor, start service and close out tokens in real time."
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500">
              <span className={cn('h-1.5 w-1.5 rounded-full', isConnected ? 'bg-brand-500' : 'bg-ink-300')} />
              {isConnected ? 'Live' : 'Polling'}
            </span>
            <button
              role="switch"
              aria-checked={auto}
              onClick={() => setAuto((a) => !a)}
              className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink-700 shadow-xs hover:border-ink-300"
            >
              <span className={cn('relative h-4 w-7 rounded-full transition-colors', auto ? 'bg-brand-600' : 'bg-ink-300')}>
                <span className={cn('absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all', auto ? 'left-3.5' : 'left-0.5')} />
              </span>
              Auto-refresh
            </button>
            <Button variant="secondary" size="sm" onClick={() => tokens.refetch()} disabled={tokens.isFetching}>
              <RefreshCw className={cn('h-3.5 w-3.5', tokens.isFetching && 'animate-spin')} /> Refresh
            </Button>
          </>
        }
      >
        <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-xl">
          <Counter label="Waiting" value={counts.waiting} tone="brand" />
          <Counter label="Called" value={counts.called} tone="signal" />
          <Counter label="In service" value={counts.serving} tone="info" />
        </div>
      </PageHeader>

      <PageBody>
        {/* Controls */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="sm:w-60" aria-label="Service">
              <option value="all">All services</option>
              {(services.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.isActive === false ? ' (closed)' : ''}
                </option>
              ))}
            </Select>
            <Segmented<Group>
              value={group}
              onChange={setGroup}
              options={[
                { value: 'active', label: 'Live' },
                { value: 'completed', label: 'Completed' },
                { value: 'no-show', label: 'No-shows' },
              ]}
            />
          </div>
          <SearchInput value={query} onChange={setQuery} placeholder="Search token, email or phone" className="lg:w-72" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
          {/* Main */}
          <div className="min-w-0 space-y-6">
            {selected && group === 'active' && (
              <Panel
                title={selected.name}
                description="Live floor view"
                actions={
                  <Button
                    onClick={() => run(`call-${selected.id}`, () => api.callNextToken(selected.id), 'Next visitor called')}
                    loading={busy === `call-${selected.id}`}
                    disabled={!sceneWaiting.length}
                  >
                    <SkipForward className="h-4 w-4" /> Call next
                  </Button>
                }
              >
                <QueueScene
                  serving={sceneServing.map((t) => ({ id: t.id, label: t.tokenNumber }))}
                  ahead={sceneWaiting.map((t) => ({ id: t.id, label: t.tokenNumber }))}
                  aheadTotal={sceneWaiting.length}
                  caption={
                    sceneWaiting.length ? (
                      <>
                        <span className="font-semibold text-white">{sceneWaiting.length}</span> waiting · next up{' '}
                        <span className="font-mono font-semibold text-white">{sceneWaiting[0].tokenNumber}</span>
                      </>
                    ) : (
                      'No one is waiting.'
                    )
                  }
                />
              </Panel>
            )}

            <Panel
              title={group === 'active' ? 'Tokens in progress' : group === 'completed' ? 'Completed tokens' : 'No-shows'}
              description={`${filtered.length} ${filtered.length === 1 ? 'token' : 'tokens'}`}
              flush
            >
              {tokens.isLoading ? (
                <div className="space-y-2 p-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="skeleton h-12 w-full" />
                  ))}
                </div>
              ) : tokens.isError ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-medium text-ink-900">Couldn’t load tokens</p>
                  <p className="mt-1 text-sm text-ink-500">{apiErrorMessage(tokens.error)}</p>
                  <Button className="mt-4" variant="secondary" size="sm" onClick={() => tokens.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink-200 text-ink-400">
                    <Ticket className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-ink-900">{query ? 'No matching tokens' : 'Nothing here right now'}</p>
                  <p className="mt-1 text-sm text-ink-500">
                    {group === 'active' ? 'New tokens appear automatically as visitors join.' : 'Tokens will show here once processed.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className={cn(tableCls.wrap, 'hidden md:block')}>
                    <table className={tableCls.table}>
                      <thead className={tableCls.thead}>
                        <tr>
                          <th className={tableCls.th}>Token</th>
                          <th className={tableCls.th}>Visitor</th>
                          {serviceId === 'all' && <th className={tableCls.th}>Service</th>}
                          <th className={tableCls.th}>Status</th>
                          <th className={tableCls.th}>{group === 'active' ? 'Est. wait' : 'Date'}</th>
                          <th className={cn(tableCls.th, 'text-right')}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((t) => (
                          <tr key={t.id} className={cn(tableCls.tr, t.status === 'CALLED' && 'bg-signal-50/50')}>
                            <td className={tableCls.td}>
                              <div className="flex items-center gap-3">
                                {group === 'active' && t.status === 'ACTIVE' && (
                                  <span className="tabular flex h-6 w-6 items-center justify-center rounded-md bg-ink-100 text-[11px] font-bold text-ink-600">
                                    {t.queuePosition}
                                  </span>
                                )}
                                <span className="font-mono text-sm font-bold text-ink-950">{t.tokenNumber}</span>
                              </div>
                            </td>
                            <td className={cn(tableCls.td, 'max-w-[220px]')}>
                              <p className="truncate text-ink-800">{t.user?.email ?? '—'}</p>
                              {t.user?.phone && <p className="truncate text-xs text-ink-500">{t.user.phone}</p>}
                            </td>
                            {serviceId === 'all' && <td className={cn(tableCls.td, 'max-w-[180px] truncate')}>{t.service?.name ?? '—'}</td>}
                            <td className={tableCls.td}>
                              <StatusBadge status={t.status} />
                            </td>
                            <td className={cn(tableCls.td, 'tabular whitespace-nowrap text-ink-600')}>
                              {group === 'active'
                                ? t.status === 'ACTIVE'
                                  ? formatSeconds(t.estimatedWaitTime)
                                  : `Called ${formatClock(t.calledAt ?? t.updatedAt)}`
                                : `${formatDay(t.updatedAt ?? t.createdAt)} · ${formatClock(t.updatedAt ?? t.createdAt)}`}
                            </td>
                            <td className={cn(tableCls.td, 'text-right')}>
                              <RowActions
                                token={t}
                                busy={busy}
                                canCancel={!!api.cancelToken}
                                onServe={() => run(`serve-${t.id}`, () => api.serveToken(t.id), `${t.tokenNumber} is now being served`)}
                                onComplete={() => run(`done-${t.id}`, () => api.completeToken(t.id), `${t.tokenNumber} completed`)}
                                onNotify={() => {
                                  setText('')
                                  setNotifyTarget(t)
                                }}
                                onCancel={() => {
                                  setText('')
                                  setCancelTarget(t)
                                }}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <ul className="divide-y divide-ink-100 md:hidden">
                    {filtered.map((t) => (
                      <li key={t.id} className={cn('p-4', t.status === 'CALLED' && 'bg-signal-50/50')}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-mono text-base font-bold text-ink-950">{t.tokenNumber}</p>
                            <p className="truncate text-xs text-ink-500">{t.user?.email ?? '—'}</p>
                            {serviceId === 'all' && <p className="truncate text-xs text-ink-500">{t.service?.name}</p>}
                          </div>
                          <StatusBadge status={t.status} />
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-xs text-ink-500">
                            {group === 'active' && t.status === 'ACTIVE' ? `#${t.queuePosition} · ${formatSeconds(t.estimatedWaitTime)}` : formatClock(t.updatedAt ?? t.createdAt)}
                          </span>
                          <RowActions
                            token={t}
                            busy={busy}
                            canCancel={!!api.cancelToken}
                            onServe={() => run(`serve-${t.id}`, () => api.serveToken(t.id), `${t.tokenNumber} is now being served`)}
                            onComplete={() => run(`done-${t.id}`, () => api.completeToken(t.id), `${t.tokenNumber} completed`)}
                            onNotify={() => {
                              setText('')
                              setNotifyTarget(t)
                            }}
                            onCancel={() => {
                              setText('')
                              setCancelTarget(t)
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>
          </div>

          {/* Call-next rail */}
          <Panel title="Call next" description="Per counter" flush className="h-fit">
            {services.isLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-12 w-full" />
                ))}
              </div>
            ) : perService.length === 0 ? (
              <p className="p-5 text-sm text-ink-500">No open services.</p>
            ) : (
              <ul className="divide-y divide-ink-100">
                {perService.map((row) => (
                  <li key={row.id} className="flex items-center gap-3 px-4 py-3">
                    <button onClick={() => setServiceId(row.id)} className="group min-w-0 flex-1 text-left">
                      <p className="flex items-center gap-1 truncate text-sm font-medium text-ink-900 group-hover:text-brand-700">
                        {row.name}
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-300" />
                      </p>
                      <p className="text-xs text-ink-500">
                        {group === 'active' ? (
                          <>
                            <span className="tabular font-semibold text-ink-700">{row.waiting}</span> waiting
                            {row.called > 0 && <> · <span className="text-signal-700">{row.called} called</span></>}
                          </>
                        ) : (
                          'Switch to Live to call'
                        )}
                      </p>
                    </button>
                    <Button
                      size="sm"
                      variant={row.waiting ? 'primary' : 'secondary'}
                      disabled={group !== 'active' || row.waiting === 0}
                      loading={busy === `call-${row.id}`}
                      onClick={() => run(`call-${row.id}`, () => api.callNextToken(row.id), `Next visitor called for ${row.name}`)}
                    >
                      <Megaphone className="h-3.5 w-3.5" />
                      Call
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </PageBody>

      {/* Notify */}
      <Dialog
        open={!!notifyTarget}
        onClose={() => setNotifyTarget(null)}
        title={`Message ${notifyTarget?.tokenNumber ?? ''}`}
        description={notifyTarget?.user?.email ? `Sent to ${notifyTarget.user.email}` : 'Sent to the visitor holding this token'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setNotifyTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={!text.trim()}
              loading={busy === 'notify'}
              onClick={async () => {
                const t = notifyTarget
                await run('notify', () => api.notifyUser(t.id, text.trim()), 'Message sent')
                setNotifyTarget(null)
              }}
            >
              <BellRing className="h-4 w-4" /> Send
            </Button>
          </>
        }
      >
        <div className="mb-3 flex flex-wrap gap-2">
          {['Please proceed to the counter now.', 'You’re next — please stay nearby.', 'We’re running a few minutes behind.'].map((q) => (
            <button key={q} onClick={() => setText(q)} className="rounded-full border border-ink-200 px-2.5 py-1 text-xs text-ink-700 hover:border-ink-300 hover:bg-ink-50">
              {q}
            </button>
          ))}
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          maxLength={280}
          placeholder="Write a short message…"
          className="w-full resize-none rounded-lg border border-ink-200 p-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          data-autofocus
        />
        <p className="mt-1 text-right text-xs text-ink-400">{text.length}/280</p>
      </Dialog>

      {/* Cancel */}
      <Dialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title={`Cancel ${cancelTarget?.tokenNumber ?? ''}?`}
        description="The visitor loses their place and is notified. This can’t be undone."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>
              Keep token
            </Button>
            <Button
              variant="danger"
              disabled={!text.trim()}
              loading={busy === 'cancel'}
              onClick={async () => {
                const t = cancelTarget
                await run('cancel', () => api.cancelToken!(t.id, text.trim()), `${t.tokenNumber} cancelled`)
                setCancelTarget(null)
              }}
            >
              Cancel token
            </Button>
          </>
        }
      >
        <label className="mb-1.5 block text-sm font-medium text-ink-800">Reason (shown to the visitor)</label>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Visitor left the premises"
          className="h-10 w-full rounded-lg border border-ink-200 px-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          data-autofocus
        />
      </Dialog>
    </>
  )
}

function Counter({ label, value, tone }: { label: string; value: number; tone: 'brand' | 'signal' | 'info' }) {
  return (
    <div className="rounded-xl border border-ink-200 bg-ink-50/50 px-4 py-3">
      <p className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
        <span className={cn('h-1.5 w-1.5 rounded-full', tone === 'brand' && 'bg-brand-500', tone === 'signal' && 'bg-signal-500', tone === 'info' && 'bg-info-500')} />
        {label}
      </p>
      <p className="tabular mt-0.5 text-2xl font-semibold tracking-tight text-ink-950">{value}</p>
    </div>
  )
}

function RowActions({
  token,
  busy,
  canCancel,
  onServe,
  onComplete,
  onNotify,
  onCancel,
}: {
  token: any
  busy: string | null
  canCancel: boolean
  onServe: () => void
  onComplete: () => void
  onNotify: () => void
  onCancel: () => void
}) {
  const [open, setOpen] = useState(false)
  const live = ['ACTIVE', 'CALLED', 'IN_SERVICE'].includes(token.status)
  if (!live) return <span className="text-xs text-ink-400">—</span>

  return (
    <div className="relative inline-flex items-center justify-end gap-1.5">
      {token.status === 'CALLED' && (
        <Button size="sm" onClick={onServe} loading={busy === `serve-${token.id}`}>
          <Play className="h-3.5 w-3.5" /> Start
        </Button>
      )}
      {token.status === 'IN_SERVICE' && (
        <Button size="sm" onClick={onComplete} loading={busy === `done-${token.id}`}>
          <CheckCheck className="h-3.5 w-3.5" /> Complete
        </Button>
      )}
      {token.status === 'ACTIVE' && (
        <span className="hidden items-center gap-1 text-xs text-ink-400 lg:inline-flex">
          <Clock className="h-3 w-3" /> Waiting
        </span>
      )}
      <Button size="icon-sm" variant="ghost" onClick={() => setOpen((o) => !o)} aria-label={`More actions for ${token.tokenNumber}`} aria-haspopup="menu" aria-expanded={open}>
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-xl border border-ink-200 bg-white p-1 text-left shadow-overlay">
            <button role="menuitem" onClick={() => { setOpen(false); onNotify() }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-ink-700 hover:bg-ink-50">
              <BellRing className="h-4 w-4 text-ink-400" /> Send message
            </button>
            {canCancel && (
              <button role="menuitem" onClick={() => { setOpen(false); onCancel() }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-danger-600 hover:bg-danger-50">
                <XCircle className="h-4 w-4" /> Cancel token
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
