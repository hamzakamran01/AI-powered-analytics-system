'use client'

import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Crosshair, MapPin, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { Field, inputCls, Kpi, Meter, PageBody, PageHeader, Panel, SearchInput, Segmented, tableCls } from '@/components/staff/ui'
import { apiErrorMessage, formatDistance, formatSeconds } from '@/lib/queue'
import { cn } from '@/lib/utils'

/**
 * Field contract with CreateServiceDto / UpdateServiceDto:
 *   estimatedServiceTime → MINUTES on write (server stores seconds)
 *   presenceGraceTime, counterReachTime → seconds (min 30)
 *   geofenceRadius → metres (min 10)
 */
interface FormState {
  name: string
  description: string
  address: string
  latitude: string
  longitude: string
  geofenceRadius: string
  maxDailyTokens: string
  maxConcurrentTokens: string
  estimatedServiceTime: string // minutes
  counterReachTime: string // seconds
  presenceGraceTime: string // seconds
  isActive: boolean
}

const EMPTY: FormState = {
  name: '',
  description: '',
  address: '',
  latitude: '',
  longitude: '',
  geofenceRadius: '100',
  maxDailyTokens: '200',
  maxConcurrentTokens: '50',
  estimatedServiceTime: '5',
  counterReachTime: '120',
  presenceGraceTime: '120',
  isActive: true,
}

type Filter = 'all' | 'active' | 'inactive'

export default function AdminServicesPage() {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<any | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<any | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [toggling, setToggling] = useState<string | null>(null)
  const [menu, setMenu] = useState<string | null>(null)

  const services = useQuery<any[]>({
    queryKey: ['admin', 'services'],
    queryFn: async () => (await adminAPI.getServices()).data,
    refetchInterval: 30_000,
  })
  const list = services.data ?? []
  const reload = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'services'] })
    queryClient.invalidateQueries({ queryKey: ['services'] })
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return list
      .filter((s) => (filter === 'all' ? true : filter === 'active' ? s.isActive : !s.isActive))
      .filter((s) => !q || [s.name, s.description, s.address].some((f: string) => f?.toLowerCase().includes(q)))
  }, [list, query, filter])

  const open = list.filter((s) => s.isActive)
  const waiting = open.reduce((n, s) => n + (s._count?.tokens ?? 0), 0)
  const capacity = open.reduce((n, s) => n + (s.maxConcurrentTokens ?? 0), 0)

  /* ---------------------------------------------------------------- form */
  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setErrors({})
    setFormOpen(true)
  }
  const openEdit = (s: any) => {
    setEditing(s)
    setForm({
      name: s.name ?? '',
      description: s.description ?? '',
      address: s.address ?? '',
      latitude: String(s.latitude ?? ''),
      longitude: String(s.longitude ?? ''),
      geofenceRadius: String(s.geofenceRadius ?? 100),
      maxDailyTokens: String(s.maxDailyTokens ?? 200),
      maxConcurrentTokens: String(s.maxConcurrentTokens ?? 50),
      estimatedServiceTime: String(Math.max(1, Math.round((s.estimatedServiceTime ?? 300) / 60))),
      counterReachTime: String(s.counterReachTime ?? 120),
      presenceGraceTime: String(s.presenceGraceTime ?? 120),
      isActive: !!s.isActive,
    })
    setErrors({})
    setFormOpen(true)
  }
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const validate = () => {
    const e: Partial<Record<keyof FormState, string>> = {}
    const num = (k: keyof FormState, min: number, label: string, opts: { int?: boolean; max?: number } = {}) => {
      const v = Number(form[k])
      if (form[k] === '' || !Number.isFinite(v)) e[k] = `${label} is required`
      else if (v < min) e[k] = `Must be at least ${min}`
      else if (opts.max != null && v > opts.max) e[k] = `Must be at most ${opts.max}`
      else if (opts.int && !Number.isInteger(v)) e[k] = 'Use a whole number'
    }
    if (!form.name.trim()) e.name = 'Name is required'
    num('latitude', -90, 'Latitude', { max: 90 })
    num('longitude', -180, 'Longitude', { max: 180 })
    num('geofenceRadius', 10, 'Radius', { int: true })
    num('maxDailyTokens', 1, 'Daily limit', { int: true })
    num('maxConcurrentTokens', 1, 'Queue capacity', { int: true })
    num('estimatedServiceTime', 1, 'Service time', { int: true })
    num('counterReachTime', 30, 'Reach time', { int: true })
    num('presenceGraceTime', 30, 'Grace period', { int: true })
    if (!e.maxConcurrentTokens && !e.maxDailyTokens && Number(form.maxConcurrentTokens) > Number(form.maxDailyTokens))
      e.maxConcurrentTokens = 'Can’t exceed the daily limit'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const save = async () => {
    if (!validate()) return
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      address: form.address.trim() || undefined,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      geofenceRadius: Number(form.geofenceRadius),
      maxDailyTokens: Number(form.maxDailyTokens),
      maxConcurrentTokens: Number(form.maxConcurrentTokens),
      estimatedServiceTime: Number(form.estimatedServiceTime),
      counterReachTime: Number(form.counterReachTime),
      presenceGraceTime: Number(form.presenceGraceTime),
    }
    setSaving(true)
    try {
      if (editing) {
        await adminAPI.updateService(editing.id, { ...payload, isActive: form.isActive })
        toast.success(`${payload.name} updated`)
      } else {
        const created = await adminAPI.createService(payload)
        if (!form.isActive && created.data?.id) await adminAPI.updateService(created.data.id, { isActive: false })
        toast.success(`${payload.name} created`)
      }
      setFormOpen(false)
      reload()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Couldn’t save the service.'))
    } finally {
      setSaving(false)
    }
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error('Location isn’t available in this browser')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setForm((f) => ({ ...f, latitude: p.coords.latitude.toFixed(6), longitude: p.coords.longitude.toFixed(6) }))
        setErrors((x) => ({ ...x, latitude: undefined, longitude: undefined }))
      },
      () => toast.error('Couldn’t read your location'),
      { enableHighAccuracy: true, timeout: 10_000 }
    )
  }

  const toggle = async (s: any) => {
    setToggling(s.id)
    try {
      await adminAPI.updateService(s.id, { isActive: !s.isActive })
      toast.success(`${s.name} ${s.isActive ? 'closed' : 'opened'}`)
      reload()
    } catch (err) {
      toast.error(apiErrorMessage(err))
    } finally {
      setToggling(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await adminAPI.deleteService(deleting.id)
      toast.success(`${deleting.name} deleted`)
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Couldn’t delete the service.'))
    } finally {
      setDeleteBusy(false)
    }
  }

  /* ---------------------------------------------------------------- render */
  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Services"
        description="Counters visitors can queue for — capacity, timing and presence rules."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New service
          </Button>
        }
      />
      <PageBody>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi label="Open services" value={`${open.length}`} unit={`of ${list.length}`} loading={services.isLoading} accent="brand" />
          <Kpi label="Waiting now" value={waiting} loading={services.isLoading} />
          <Kpi label="Live capacity used" value={capacity ? `${Math.round((waiting / capacity) * 100)}` : '0'} unit="%" loading={services.isLoading} />
          <Kpi label="Closed" value={list.length - open.length} loading={services.isLoading} />
        </div>

        <Panel
          flush
          title="All services"
          actions={
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <Segmented<Filter>
                size="sm"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'all', label: 'All', count: list.length },
                  { value: 'active', label: 'Open', count: open.length },
                  { value: 'inactive', label: 'Closed', count: list.length - open.length },
                ]}
              />
              <SearchInput value={query} onChange={setQuery} placeholder="Search services" className="sm:w-56" />
            </div>
          }
        >
          {services.isLoading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-14 w-full" />
              ))}
            </div>
          ) : services.isError ? (
            <div className="p-10 text-center text-sm">
              <p className="font-medium text-ink-900">Couldn’t load services</p>
              <p className="mt-1 text-ink-500">{apiErrorMessage(services.error)}</p>
              <Button className="mt-4" size="sm" variant="secondary" onClick={() => services.refetch()}>
                Try again
              </Button>
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-ink-200 text-ink-400">
                <Building2 className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink-900">{list.length ? 'No matching services' : 'No services yet'}</p>
              <p className="mt-1 text-sm text-ink-500">{list.length ? 'Try another search or filter.' : 'Create your first counter to start issuing tokens.'}</p>
              {!list.length && (
                <Button className="mt-4" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" /> New service
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className={cn(tableCls.wrap, 'hidden md:block')}>
                <table className={tableCls.table}>
                  <thead className={tableCls.thead}>
                    <tr>
                      <th className={tableCls.th}>Service</th>
                      <th className={tableCls.th}>Status</th>
                      <th className={tableCls.th}>Queue</th>
                      <th className={tableCls.th}>Per visit</th>
                      <th className={tableCls.th}>Presence</th>
                      <th className={tableCls.th}>Daily limit</th>
                      <th className={cn(tableCls.th, 'text-right')}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((s) => {
                      const n = s._count?.tokens ?? 0
                      const cap = s.maxConcurrentTokens || 0
                      return (
                        <tr key={s.id} className={tableCls.tr}>
                          <td className={cn(tableCls.td, 'max-w-[280px]')}>
                            <p className="truncate font-semibold text-ink-900">{s.name}</p>
                            <p className="flex items-center gap-1 truncate text-xs text-ink-500">
                              {s.address ? (
                                <>
                                  <MapPin className="h-3 w-3 shrink-0" />
                                  {s.address}
                                </>
                              ) : (
                                s.description || '—'
                              )}
                            </p>
                          </td>
                          <td className={tableCls.td}>
                            <StatusSwitch active={s.isActive} busy={toggling === s.id} onToggle={() => toggle(s)} />
                          </td>
                          <td className={cn(tableCls.td, 'w-40')}>
                            <div className="flex justify-between text-xs">
                              <span className="tabular font-semibold text-ink-900">{n}</span>
                              <span className="tabular text-ink-400">/ {cap}</span>
                            </div>
                            <div className="mt-1.5">
                              <Meter value={n} max={cap || 1} tone={cap && n / cap >= 1 ? 'danger' : cap && n / cap >= 0.8 ? 'signal' : 'brand'} />
                            </div>
                          </td>
                          <td className={cn(tableCls.td, 'tabular whitespace-nowrap')}>{formatSeconds(s.estimatedServiceTime)}</td>
                          <td className={cn(tableCls.td, 'whitespace-nowrap text-xs')}>
                            <p className="tabular text-ink-800">{formatDistance(s.geofenceRadius)}</p>
                            <p className="text-ink-500">grace {formatSeconds(s.presenceGraceTime)}</p>
                          </td>
                          <td className={cn(tableCls.td, 'tabular')}>{s.maxDailyTokens}</td>
                          <td className={cn(tableCls.td, 'text-right')}>
                            <RowMenu
                              open={menu === s.id}
                              onOpen={() => setMenu(menu === s.id ? null : s.id)}
                              onClose={() => setMenu(null)}
                              onEdit={() => openEdit(s)}
                              onDelete={() => setDeleting(s)}
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-ink-100 md:hidden">
                {visible.map((s) => {
                  const n = s._count?.tokens ?? 0
                  return (
                    <li key={s.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink-900">{s.name}</p>
                          <p className="truncate text-xs text-ink-500">{s.address || s.description || '—'}</p>
                        </div>
                        <RowMenu
                          open={menu === s.id}
                          onOpen={() => setMenu(menu === s.id ? null : s.id)}
                          onClose={() => setMenu(null)}
                          onEdit={() => openEdit(s)}
                          onDelete={() => setDeleting(s)}
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <StatusSwitch active={s.isActive} busy={toggling === s.id} onToggle={() => toggle(s)} />
                        <span className="tabular text-xs text-ink-600">
                          {n}/{s.maxConcurrentTokens} waiting · {formatSeconds(s.estimatedServiceTime)}
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </Panel>
      </PageBody>

      {/* Create / edit */}
      <Dialog
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        size="lg"
        title={editing ? `Edit ${editing.name}` : 'New service'}
        description="Visitors see the name, description and address when choosing where to queue."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
              {editing ? 'Save changes' : 'Create service'}
            </Button>
          </>
        }
      >
        <div className="-mx-6 max-h-[60vh] space-y-6 overflow-y-auto px-6 pb-1">
          <FormSection title="Basics">
            <Field label="Name" error={errors.name} className="sm:col-span-2">
              <input className={inputCls} value={form.name} onChange={set('name')} placeholder="e.g. Passport Renewals" data-autofocus />
            </Field>
            <Field label="Description" hint="Optional — one short sentence." className="sm:col-span-2">
              <textarea
                className={cn(inputCls, 'h-20 resize-none py-2')}
                value={form.description}
                onChange={set('description')}
                placeholder="What visitors can do at this counter"
              />
            </Field>
            <label className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 px-3 py-2.5 sm:col-span-2">
              <span>
                <span className="block text-sm font-medium text-ink-900">Accepting tokens</span>
                <span className="block text-xs text-ink-500">Closed services are visible but can’t be joined.</span>
              </span>
              <Switch checked={form.isActive} onChange={(v) => setForm((f) => ({ ...f, isActive: v }))} />
            </label>
          </FormSection>

          <FormSection title="Location & presence" action={<Button size="sm" variant="ghost" onClick={useMyLocation}><Crosshair className="h-3.5 w-3.5" /> Use my location</Button>}>
            <Field label="Address" className="sm:col-span-2">
              <input className={inputCls} value={form.address} onChange={set('address')} placeholder="Street, city" />
            </Field>
            <Field label="Latitude" error={errors.latitude}>
              <input className={inputCls} inputMode="decimal" value={form.latitude} onChange={set('latitude')} placeholder="24.8607" />
            </Field>
            <Field label="Longitude" error={errors.longitude}>
              <input className={inputCls} inputMode="decimal" value={form.longitude} onChange={set('longitude')} placeholder="67.0011" />
            </Field>
            <Field label="Presence radius (m)" error={errors.geofenceRadius} hint="Visitors must stay within this distance.">
              <input className={inputCls} inputMode="numeric" value={form.geofenceRadius} onChange={set('geofenceRadius')} />
            </Field>
            <Field label="Presence grace (sec)" error={errors.presenceGraceTime} hint="Time allowed outside the radius.">
              <input className={inputCls} inputMode="numeric" value={form.presenceGraceTime} onChange={set('presenceGraceTime')} />
            </Field>
          </FormSection>

          <FormSection title="Capacity & timing">
            <Field label="Queue capacity" error={errors.maxConcurrentTokens} hint="Max people waiting at once.">
              <input className={inputCls} inputMode="numeric" value={form.maxConcurrentTokens} onChange={set('maxConcurrentTokens')} />
            </Field>
            <Field label="Daily token limit" error={errors.maxDailyTokens}>
              <input className={inputCls} inputMode="numeric" value={form.maxDailyTokens} onChange={set('maxDailyTokens')} />
            </Field>
            <Field label="Avg. service time (min)" error={errors.estimatedServiceTime} hint="Used for wait estimates.">
              <input className={inputCls} inputMode="numeric" value={form.estimatedServiceTime} onChange={set('estimatedServiceTime')} />
            </Field>
            <Field label="Counter reach time (sec)" error={errors.counterReachTime} hint="After being called.">
              <input className={inputCls} inputMode="numeric" value={form.counterReachTime} onChange={set('counterReachTime')} />
            </Field>
          </FormSection>
        </div>
      </Dialog>

      {/* Delete */}
      <Dialog
        open={!!deleting}
        onClose={() => !deleteBusy && setDeleting(null)}
        size="sm"
        title={`Delete ${deleting?.name ?? ''}?`}
        description="This permanently removes the service. Consider closing it instead if you may reopen it later."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)} disabled={deleteBusy}>
              Keep service
            </Button>
            {deleting?.isActive && (
              <Button
                variant="secondary"
                onClick={async () => {
                  const s = deleting
                  setDeleting(null)
                  await toggle(s)
                }}
              >
                Close instead
              </Button>
            )}
            <Button variant="danger" onClick={confirmDelete} loading={deleteBusy}>
              Delete
            </Button>
          </>
        }
      />
    </>
  )
}

/* ================================================================== */

function FormSection({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <fieldset>
      <div className="mb-3 flex items-center justify-between">
        <legend className="text-xs font-semibold uppercase tracking-wider text-ink-400">{title}</legend>
        {action}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}

function Switch({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-brand-600' : 'bg-ink-300')}
    >
      <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-all', checked ? 'left-[18px]' : 'left-0.5')} />
    </button>
  )
}

function StatusSwitch({ active, busy, onToggle }: { active: boolean; busy: boolean; onToggle: () => void }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Switch checked={active} onChange={onToggle} disabled={busy} />
      <Badge tone={active ? 'brand' : 'neutral'} dot pulse={false}>
        {active ? 'Open' : 'Closed'}
      </Badge>
    </span>
  )
}

function RowMenu({
  open,
  onOpen,
  onClose,
  onEdit,
  onDelete,
}: {
  open: boolean
  onOpen: () => void
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="relative inline-block">
      <Button size="icon-sm" variant="ghost" onClick={onOpen} aria-label="Service actions" aria-haspopup="menu" aria-expanded={open}>
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={onClose} />
          <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-xl border border-ink-200 bg-white p-1 text-left shadow-overlay">
            <button role="menuitem" onClick={() => { onClose(); onEdit() }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-ink-700 hover:bg-ink-50">
              <Pencil className="h-4 w-4 text-ink-400" /> Edit
            </button>
            <button role="menuitem" onClick={() => { onClose(); onDelete() }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-danger-600 hover:bg-danger-50">
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </>
      )}
    </div>
  )
}
