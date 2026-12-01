'use client'

import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, BadgeCheck, Mail, MoreHorizontal, Phone, ShieldCheck, Ticket, UserCheck, Users } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { Avatar, Kpi, PageBody, PageHeader, Panel, SearchInput, Segmented, tableCls } from '@/components/staff/ui'
import { apiErrorMessage, formatDay } from '@/lib/queue'
import { cn } from '@/lib/utils'

interface Visitor {
  id: string
  email: string | null
  phone: string | null
  emailVerified: boolean
  phoneVerified: boolean
  isBlocked: boolean
  createdAt: string
  _count?: { tokens: number }
}

type StatusFilter = 'all' | 'active' | 'restricted'
type VerifyFilter = 'all' | 'verified' | 'unverified'

export default function AdminVisitorsPage() {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [verify, setVerify] = useState<VerifyFilter>('all')
  const [menu, setMenu] = useState<string | null>(null)
  const [detail, setDetail] = useState<Visitor | null>(null)
  const [banTarget, setBanTarget] = useState<Visitor | null>(null)
  const [unbanTarget, setUnbanTarget] = useState<Visitor | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const PAGE = 25

  const users = useQuery<Visitor[]>({
    queryKey: ['admin', 'users'],
    queryFn: async () => (await adminAPI.getUsers()).data,
  })
  const list = users.data ?? []
  const reload = () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return list.filter((u) => {
      if (status === 'active' && u.isBlocked) return false
      if (status === 'restricted' && !u.isBlocked) return false
      if (verify === 'verified' && !u.emailVerified) return false
      if (verify === 'unverified' && u.emailVerified) return false
      return !q || u.email?.toLowerCase().includes(q) || u.phone?.includes(q)
    })
  }, [list, query, status, verify])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const current = Math.min(page, pages - 1)
  const rows = filtered.slice(current * PAGE, current * PAGE + PAGE)

  const weekAgo = Date.now() - 7 * 864e5
  const stats = {
    total: list.length,
    verified: list.filter((u) => u.emailVerified).length,
    restricted: list.filter((u) => u.isBlocked).length,
    newWeek: list.filter((u) => new Date(u.createdAt).getTime() >= weekAgo).length,
  }

  const run = async (key: string, fn: () => Promise<any>, ok: string) => {
    setBusy(key)
    try {
      await fn()
      toast.success(ok)
      reload()
      return true
    } catch (err) {
      toast.error(apiErrorMessage(err))
      return false
    } finally {
      setBusy(null)
    }
  }

  const label = (u: Visitor) => u.email || u.phone || 'Unknown visitor'

  return (
    <>
      <PageHeader eyebrow="Manage" title="Visitors" description="Everyone who has verified an email to join a queue." />
      <PageBody>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi label="Total visitors" value={stats.total.toLocaleString()} icon={<Users />} loading={users.isLoading} accent="brand" />
          <Kpi label="Email verified" value={stats.verified.toLocaleString()} icon={<BadgeCheck />} loading={users.isLoading} hint={stats.total ? `${Math.round((stats.verified / stats.total) * 100)}% of visitors` : undefined} />
          <Kpi label="New this week" value={stats.newWeek} icon={<UserCheck />} loading={users.isLoading} />
          <Kpi label="Restricted" value={stats.restricted} icon={<Ban />} loading={users.isLoading} accent={stats.restricted ? 'danger' : undefined} />
        </div>

        <Panel
          flush
          title="Visitor directory"
          description={`${filtered.length.toLocaleString()} ${filtered.length === 1 ? 'visitor' : 'visitors'}`}
          actions={
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <Segmented<StatusFilter>
                size="sm"
                value={status}
                onChange={(v) => {
                  setStatus(v)
                  setPage(0)
                }}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'active', label: 'Active' },
                  { value: 'restricted', label: 'Restricted', count: stats.restricted },
                ]}
              />
              <Segmented<VerifyFilter>
                size="sm"
                value={verify}
                onChange={(v) => {
                  setVerify(v)
                  setPage(0)
                }}
                options={[
                  { value: 'all', label: 'Any' },
                  { value: 'verified', label: 'Verified' },
                  { value: 'unverified', label: 'Unverified' },
                ]}
              />
              <SearchInput
                value={query}
                onChange={(v) => {
                  setQuery(v)
                  setPage(0)
                }}
                placeholder="Search email or phone"
                className="sm:w-56"
              />
            </div>
          }
        >
          {users.isLoading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton h-12 w-full" />
              ))}
            </div>
          ) : users.isError ? (
            <div className="p-10 text-center text-sm">
              <p className="font-medium text-ink-900">Couldn’t load visitors</p>
              <p className="mt-1 text-ink-500">{apiErrorMessage(users.error)}</p>
              <Button className="mt-4" size="sm" variant="secondary" onClick={() => users.refetch()}>
                Try again
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink-200 text-ink-400">
                <Users className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink-900">{list.length ? 'No matching visitors' : 'No visitors yet'}</p>
              <p className="mt-1 text-sm text-ink-500">{list.length ? 'Try a different filter or search.' : 'Visitors appear after verifying an email.'}</p>
            </div>
          ) : (
            <>
              <div className={cn(tableCls.wrap, 'hidden md:block')}>
                <table className={tableCls.table}>
                  <thead className={tableCls.thead}>
                    <tr>
                      <th className={tableCls.th}>Visitor</th>
                      <th className={tableCls.th}>Verification</th>
                      <th className={tableCls.th}>Tokens</th>
                      <th className={tableCls.th}>Joined</th>
                      <th className={tableCls.th}>Status</th>
                      <th className={cn(tableCls.th, 'text-right')}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((u) => (
                      <tr key={u.id} className={cn(tableCls.tr, 'cursor-pointer')} onClick={() => setDetail(u)}>
                        <td className={tableCls.td}>
                          <div className="flex items-center gap-3">
                            <Avatar name={label(u)} />
                            <div className="min-w-0">
                              <p className="max-w-[260px] truncate font-medium text-ink-900">{u.email ?? '—'}</p>
                              <p className="text-xs text-ink-500">{u.phone || 'No phone'}</p>
                            </div>
                          </div>
                        </td>
                        <td className={tableCls.td}>
                          <div className="flex flex-wrap gap-1.5">
                            <VerifyChip ok={u.emailVerified} icon={<Mail className="h-3 w-3" />} label="Email" />
                            {u.phone && <VerifyChip ok={u.phoneVerified} icon={<Phone className="h-3 w-3" />} label="Phone" />}
                          </div>
                        </td>
                        <td className={cn(tableCls.td, 'tabular')}>{u._count?.tokens ?? 0}</td>
                        <td className={cn(tableCls.td, 'whitespace-nowrap text-ink-600')}>{formatDay(u.createdAt)}</td>
                        <td className={tableCls.td}>
                          {u.isBlocked ? (
                            <Badge tone="danger" dot pulse={false}>
                              Restricted
                            </Badge>
                          ) : (
                            <Badge tone="brand" dot pulse={false}>
                              Active
                            </Badge>
                          )}
                        </td>
                        <td className={cn(tableCls.td, 'text-right')} onClick={(e) => e.stopPropagation()}>
                          <UserMenu
                            user={u}
                            open={menu === u.id}
                            onOpen={() => setMenu(menu === u.id ? null : u.id)}
                            onClose={() => setMenu(null)}
                            onVerifyEmail={() => run(`ve-${u.id}`, () => adminAPI.verifyUserEmail(u.id), 'Email marked as verified')}
                            onVerifyPhone={() => run(`vp-${u.id}`, () => adminAPI.verifyUserPhone(u.id), 'Phone marked as verified')}
                            onBan={() => {
                              setReason('')
                              setBanTarget(u)
                            }}
                            onUnban={() => setUnbanTarget(u)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-ink-100 md:hidden">
                {rows.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 p-4">
                    <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setDetail(u)}>
                      <Avatar name={label(u)} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-ink-900">{u.email ?? u.phone}</span>
                        <span className="block text-xs text-ink-500">
                          {u._count?.tokens ?? 0} tokens · {u.isBlocked ? <span className="text-danger-600">Restricted</span> : 'Active'}
                        </span>
                      </span>
                    </button>
                    <UserMenu
                      user={u}
                      open={menu === u.id}
                      onOpen={() => setMenu(menu === u.id ? null : u.id)}
                      onClose={() => setMenu(null)}
                      onVerifyEmail={() => run(`ve-${u.id}`, () => adminAPI.verifyUserEmail(u.id), 'Email marked as verified')}
                      onVerifyPhone={() => run(`vp-${u.id}`, () => adminAPI.verifyUserPhone(u.id), 'Phone marked as verified')}
                      onBan={() => {
                        setReason('')
                        setBanTarget(u)
                      }}
                      onUnban={() => setUnbanTarget(u)}
                    />
                  </li>
                ))}
              </ul>

              {pages > 1 && (
                <div className="flex items-center justify-between border-t border-ink-100 px-5 py-3 text-sm">
                  <span className="text-ink-500">
                    {current * PAGE + 1}–{Math.min(filtered.length, (current + 1) * PAGE)} of {filtered.length}
                  </span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" disabled={current === 0} onClick={() => setPage(current - 1)}>
                      Previous
                    </Button>
                    <Button size="sm" variant="secondary" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </Panel>
      </PageBody>

      {/* Details */}
      <Dialog open={!!detail} onClose={() => setDetail(null)} title="Visitor details" size="sm">
        {detail && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Avatar name={label(detail)} className="h-11 w-11 text-sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink-900">{detail.email ?? '—'}</p>
                <p className="text-sm text-ink-500">Joined {new Date(detail.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <DetailItem label="Phone" value={detail.phone || '—'} />
              <DetailItem label="Tokens issued" value={String(detail._count?.tokens ?? 0)} icon={<Ticket className="h-3.5 w-3.5" />} />
              <DetailItem label="Email" value={detail.emailVerified ? 'Verified' : 'Not verified'} />
              <DetailItem label="Status" value={detail.isBlocked ? 'Restricted' : 'Active'} />
            </dl>
            <p className="break-all rounded-lg bg-ink-50 px-3 py-2 font-mono text-[11px] text-ink-500">ID {detail.id}</p>
          </div>
        )}
      </Dialog>

      {/* Restrict */}
      <Dialog
        open={!!banTarget}
        onClose={() => setBanTarget(null)}
        size="sm"
        title="Restrict this visitor?"
        description={`${banTarget ? label(banTarget) : ''} won’t be able to take new tokens until the restriction is lifted.`}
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
                const u = banTarget!
                if (await run('ban', () => adminAPI.banUser(u.id, reason.trim()), 'Visitor restricted')) setBanTarget(null)
              }}
            >
              Restrict visitor
            </Button>
          </>
        }
      >
        <label className="mb-1.5 block text-sm font-medium text-ink-800">Reason (kept in the audit log)</label>
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Repeated no-shows"
          className="h-10 w-full rounded-lg border border-ink-200 px-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          data-autofocus
        />
      </Dialog>

      {/* Lift restriction */}
      <Dialog
        open={!!unbanTarget}
        onClose={() => setUnbanTarget(null)}
        size="sm"
        title="Lift restriction?"
        description={`${unbanTarget ? label(unbanTarget) : ''} will be able to join queues again.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setUnbanTarget(null)}>
              Cancel
            </Button>
            <Button
              loading={busy === 'unban'}
              onClick={async () => {
                const u = unbanTarget!
                if (await run('unban', () => adminAPI.unbanUser(u.id), 'Restriction lifted')) setUnbanTarget(null)
              }}
            >
              Lift restriction
            </Button>
          </>
        }
      />
    </>
  )
}

function VerifyChip({ ok, icon, label }: { ok: boolean; icon: React.ReactNode; label: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
        ok ? 'bg-brand-50 text-brand-700' : 'bg-ink-100 text-ink-500'
      )}
      title={`${label} ${ok ? 'verified' : 'not verified'}`}
    >
      {icon}
      {label}
      {ok && <ShieldCheck className="h-3 w-3" />}
    </span>
  )
}

function DetailItem({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-ink-200 px-3 py-2">
      <dt className="flex items-center gap-1 text-xs text-ink-500">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 truncate font-medium text-ink-900">{value}</dd>
    </div>
  )
}

function UserMenu({
  user,
  open,
  onOpen,
  onClose,
  onVerifyEmail,
  onVerifyPhone,
  onBan,
  onUnban,
}: {
  user: Visitor
  open: boolean
  onOpen: () => void
  onClose: () => void
  onVerifyEmail: () => void
  onVerifyPhone: () => void
  onBan: () => void
  onUnban: () => void
}) {
  const item = 'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-ink-50'
  return (
    <div className="relative inline-block">
      <Button size="icon-sm" variant="ghost" onClick={onOpen} aria-label="Visitor actions" aria-haspopup="menu" aria-expanded={open}>
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={onClose} />
          <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-48 overflow-hidden rounded-xl border border-ink-200 bg-white p-1 text-left shadow-overlay">
            {!user.emailVerified && (
              <button role="menuitem" className={cn(item, 'text-ink-700')} onClick={() => { onClose(); onVerifyEmail() }}>
                <Mail className="h-4 w-4 text-ink-400" /> Mark email verified
              </button>
            )}
            {user.phone && !user.phoneVerified && (
              <button role="menuitem" className={cn(item, 'text-ink-700')} onClick={() => { onClose(); onVerifyPhone() }}>
                <Phone className="h-4 w-4 text-ink-400" /> Mark phone verified
              </button>
            )}
            {user.isBlocked ? (
              <button role="menuitem" className={cn(item, 'text-ink-700')} onClick={() => { onClose(); onUnban() }}>
                <UserCheck className="h-4 w-4 text-ink-400" /> Lift restriction
              </button>
            ) : (
              <button role="menuitem" className={cn(item, 'text-danger-600 hover:bg-danger-50')} onClick={() => { onClose(); onBan() }}>
                <Ban className="h-4 w-4" /> Restrict visitor
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
