'use client'

import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Ban, CheckCircle2, Download, Eye, Gauge, MapPinOff, ShieldAlert, ShieldCheck, UserX, XCircle, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { Kpi, PageBody, PageHeader, Panel, SearchInput, Segmented, Select, tableCls } from '@/components/staff/ui'
import { apiErrorMessage, formatClock, formatDay, relativeTime } from '@/lib/queue'
import { cn } from '@/lib/utils'

interface AbuseLog {
  id: string
  userId: string | null
  user?: { id?: string; email?: string | null; phone?: string | null; isBlocked?: boolean } | null
  eventType: string
  severity: number
  description: string | null
  metadata: any
  actionTaken: string | null
  resolved: boolean
  resolvedAt: string | null
  createdAt: string
}

type StatusFilter = 'open' | 'resolved' | 'all'

const EVENT_LABEL: Record<string, string> = {
  NO_SHOW: 'No-show',
  RAPID_CANCELLATION: 'Rapid cancellation',
  MULTIPLE_CANCELLATIONS: 'Repeated cancellations',
  RATE_LIMIT_HIT: 'Rate limit hit',
  RATE_LIMIT_EXCEEDED: 'Rate limit exceeded',
  GEOFENCE_SPOOF: 'Location spoofing',
  PRESENCE_VIOLATION: 'Presence violation',
  OTP_ABUSE: 'OTP abuse',
  DUPLICATE_TOKEN: 'Duplicate token',
  SUSPICIOUS_PATTERN: 'Suspicious pattern',
  SUSPICIOUS_ACTIVITY: 'Suspicious activity',
  USER_BANNED: 'Visitor restricted',
}

const eventLabel = (t: string) => EVENT_LABEL[t] ?? t.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())

function eventIcon(t: string) {
  if (t.includes('NO_SHOW')) return <UserX />
  if (t.includes('CANCEL')) return <XCircle />
  if (t.includes('RATE')) return <Gauge />
  if (t.includes('GEOFENCE') || t.includes('PRESENCE')) return <MapPinOff />
  if (t.includes('BANNED')) return <Ban />
  if (t.includes('OTP')) return <Zap />
  return <AlertTriangle />
}

function severityMeta(s: number) {
  if (s >= 8) return { label: 'Critical', tone: 'danger' as const }
  if (s >= 5) return { label: 'High', tone: 'signal' as const }
  if (s >= 3) return { label: 'Medium', tone: 'info' as const }
  return { label: 'Low', tone: 'neutral' as const }
}

const who = (l: AbuseLog) => l.user?.email || l.user?.phone || 'Unknown visitor'

export default function AdminAbusePage() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<StatusFilter>('open')
  const [type, setType] = useState('all')
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState<AbuseLog | null>(null)
  const [banTarget, setBanTarget] = useState<AbuseLog | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const logs = useQuery<AbuseLog[]>({
    queryKey: ['admin', 'abuse'],
    queryFn: async () => (await adminAPI.getAbuseLogs()).data,
    refetchInterval: 60_000,
  })
  const list = logs.data ?? []
  const types = useMemo(() => Array.from(new Set(list.map((l) => l.eventType))).sort(), [list])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return list
      .filter((l) => (status === 'all' ? true : status === 'open' ? !l.resolved : l.resolved))
      .filter((l) => type === 'all' || l.eventType === type)
      .filter((l) => !q || who(l).toLowerCase().includes(q) || l.description?.toLowerCase().includes(q))
      .sort((a, b) => Number(a.resolved) - Number(b.resolved) || b.severity - a.severity || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [list, status, type, query])

  const open = list.filter((l) => !l.resolved)
  const critical = open.filter((l) => l.severity >= 8).length
  const dayAgo = Date.now() - 864e5
  const last24 = list.filter((l) => new Date(l.createdAt).getTime() >= dayAgo).length
  const topType = useMemo(() => {
    const m = new Map<string, number>()
    open.forEach((l) => m.set(l.eventType, (m.get(l.eventType) ?? 0) + 1))
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1])[0]
  }, [open])

  const run = async (key: string, fn: () => Promise<any>, ok: string) => {
    setBusy(key)
    try {
      await fn()
      toast.success(ok)
      queryClient.invalidateQueries({ queryKey: ['admin', 'abuse'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
      return true
    } catch (err) {
      toast.error(apiErrorMessage(err))
      return false
    } finally {
      setBusy(null)
    }
  }

  const exportCsv = () => {
    const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [
      ['Date', 'Event', 'Severity', 'Visitor', 'Description', 'Status'].join(','),
      ...filtered.map((l) =>
        [new Date(l.createdAt).toISOString(), eventLabel(l.eventType), l.severity, who(l), l.description ?? '', l.resolved ? 'Resolved' : 'Open'].map((v) => esc(String(v))).join(',')
      ),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `abuse-reports-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filtered.length} reports`)
  }

  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Abuse & risk"
        description="Signals raised automatically by the queue engine — no-shows, spoofed locations, rate limits."
        actions={
          <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!filtered.length}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        }
      />
      <PageBody>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi label="Open reports" value={open.length} icon={<ShieldAlert />} loading={logs.isLoading} accent={open.length ? 'signal' : 'brand'} />
          <Kpi label="Critical" value={critical} icon={<AlertTriangle />} loading={logs.isLoading} accent={critical ? 'danger' : undefined} hint="Severity 8 or above" />
          <Kpi label="Last 24 hours" value={last24} loading={logs.isLoading} />
          <Kpi label="Most common" value={topType ? eventLabel(topType[0]) : '—'} loading={logs.isLoading} hint={topType ? `${topType[1]} open` : 'Nothing open'} />
        </div>

        <Panel
          flush
          title="Reports"
          description={`${filtered.length} shown`}
          actions={
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <Segmented<StatusFilter>
                size="sm"
                value={status}
                onChange={setStatus}
                options={[
                  { value: 'open', label: 'Open', count: open.length },
                  { value: 'resolved', label: 'Resolved' },
                  { value: 'all', label: 'All' },
                ]}
              />
              <Select value={type} onChange={(e) => setType(e.target.value)} className="sm:w-48" aria-label="Event type">
                <option value="all">All event types</option>
                {types.map((t) => (
                  <option key={t} value={t}>
                    {eventLabel(t)}
                  </option>
                ))}
              </Select>
              <SearchInput value={query} onChange={setQuery} placeholder="Search visitor or detail" className="sm:w-52" />
            </div>
          }
        >
          {logs.isLoading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton h-14 w-full" />
              ))}
            </div>
          ) : logs.isError ? (
            <div className="p-10 text-center text-sm">
              <p className="font-medium text-ink-900">Couldn’t load reports</p>
              <p className="mt-1 text-ink-500">{apiErrorMessage(logs.error)}</p>
              <Button className="mt-4" size="sm" variant="secondary" onClick={() => logs.refetch()}>
                Try again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink-900">{status === 'open' && !query && type === 'all' ? 'All clear' : 'No matching reports'}</p>
              <p className="mt-1 text-sm text-ink-500">{status === 'open' && !query && type === 'all' ? 'There are no open abuse reports.' : 'Try a different filter.'}</p>
            </div>
          ) : (
            <ul className="divide-y divide-ink-100">
              {filtered.map((l) => {
                const sev = severityMeta(l.severity)
                return (
                  <li key={l.id} className={cn('flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center', l.resolved && 'opacity-70')}>
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className={cn(
                          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&_svg]:h-4 [&_svg]:w-4',
                          sev.tone === 'danger' && 'bg-danger-50 text-danger-600',
                          sev.tone === 'signal' && 'bg-signal-50 text-signal-700',
                          sev.tone === 'info' && 'bg-info-50 text-info-600',
                          sev.tone === 'neutral' && 'bg-ink-100 text-ink-500'
                        )}
                      >
                        {eventIcon(l.eventType)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink-900">{eventLabel(l.eventType)}</p>
                          <Badge tone={sev.tone} pulse={false}>
                            {sev.label} · {l.severity}
                          </Badge>
                          {l.resolved && (
                            <Badge tone="brand" pulse={false}>
                              Resolved
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-sm text-ink-600">{l.description || 'No description'}</p>
                        <p className="mt-0.5 text-xs text-ink-400">
                          {who(l)} · {relativeTime(l.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 sm:justify-end">
                      <Button size="sm" variant="ghost" onClick={() => setDetail(l)}>
                        <Eye className="h-3.5 w-3.5" /> Details
                      </Button>
                      {l.userId && !l.user?.isBlocked && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="text-danger-600 hover:border-danger-200 hover:bg-danger-50"
                          onClick={() => {
                            setReason(eventLabel(l.eventType))
                            setBanTarget(l)
                          }}
                        >
                          <Ban className="h-3.5 w-3.5" /> Restrict
                        </Button>
                      )}
                      {!l.resolved && (
                        <Button size="sm" loading={busy === `res-${l.id}`} onClick={() => run(`res-${l.id}`, () => adminAPI.resolveAbuseLog(l.id), 'Report resolved')}>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                        </Button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </PageBody>

      <Dialog open={!!detail} onClose={() => setDetail(null)} title={detail ? eventLabel(detail.eventType) : ''} description={detail ? `${formatDay(detail.createdAt)} at ${formatClock(detail.createdAt)}` : ''}>
        {detail && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-ink-200 px-3 py-2">
                <dt className="text-xs text-ink-500">Visitor</dt>
                <dd className="truncate font-medium text-ink-900">{who(detail)}</dd>
              </div>
              <div className="rounded-lg border border-ink-200 px-3 py-2">
                <dt className="text-xs text-ink-500">Severity</dt>
                <dd className="font-medium text-ink-900">
                  {severityMeta(detail.severity).label} ({detail.severity}/10)
                </dd>
              </div>
              <div className="col-span-2 rounded-lg border border-ink-200 px-3 py-2">
                <dt className="text-xs text-ink-500">Description</dt>
                <dd className="text-ink-900">{detail.description || '—'}</dd>
              </div>
              {detail.actionTaken && (
                <div className="col-span-2 rounded-lg border border-ink-200 px-3 py-2">
                  <dt className="text-xs text-ink-500">Action taken</dt>
                  <dd className="text-ink-900">{detail.actionTaken}</dd>
                </div>
              )}
            </dl>
            {detail.metadata && Object.keys(detail.metadata).length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">Signal data</p>
                <dl className="divide-y divide-ink-100 rounded-lg border border-ink-200">
                  {Object.entries(detail.metadata).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 px-3 py-2">
                      <dt className="text-ink-500">{k}</dt>
                      <dd className="truncate text-right font-mono text-xs text-ink-800">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        )}
      </Dialog>

      <Dialog
        open={!!banTarget}
        onClose={() => setBanTarget(null)}
        size="sm"
        title="Restrict this visitor?"
        description={`${banTarget ? who(banTarget) : ''} won’t be able to take new tokens until the restriction is lifted.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setBanTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!reason.trim()}
              loading={busy === 'ban'}
              onClick={async () => {
                const l = banTarget!
                if (await run('ban', () => adminAPI.banUser(l.userId!, reason.trim()), 'Visitor restricted')) setBanTarget(null)
              }}
            >
              Restrict visitor
            </Button>
          </>
        }
      >
        <label className="mb-1.5 block text-sm font-medium text-ink-800">Reason</label>
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="h-10 w-full rounded-lg border border-ink-200 px-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          data-autofocus
        />
      </Dialog>
    </>
  )
}
