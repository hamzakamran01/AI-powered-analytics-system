'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Check,
  ChevronRight,
  Clock,
  Hourglass,
  Info,
  ListOrdered,
  Loader2,
  LockKeyhole,
  MapPin,
  Navigation,
  ServerCrash,
  Ticket,
  Timer,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { tokensAPI } from '@/lib/api'
import { useAuth, useServiceDetail, type QueueEntry } from '@/hooks/useQueueData'
import { apiErrorMessage, formatClock, formatDistance, formatSeconds, splitMinutes } from '@/lib/queue'
import { Button } from '@/components/ui/button'
import { Badge, Callout, Card, CardHeader, EmptyState, LiveIndicator, Skeleton, StatusBadge } from '@/components/ui/primitives'
import { EmailOtpFlow, type OtpStep } from '@/components/user/EmailOtpFlow'
import { cn } from '@/lib/utils'
import { QueueScene } from '@/components/user/QueueScene'
import { useQueryClient } from '@tanstack/react-query'

interface ExistingToken {
  id: string
  tokenNumber: string
  status: string
  queuePosition: number
  serviceName: string
}

export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: service, isLoading, isError, error, refetch, isLive } = useServiceDetail(id)

  if (isLoading) return <DetailSkeleton />

  if (isError || !service) {
    const notFound = (error as any)?.response?.status === 404
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Card>
          <EmptyState
            icon={<ServerCrash />}
            title={notFound ? 'Service not found' : 'We couldn’t load this service'}
            description={notFound ? 'It may have been removed or the link is incorrect.' : apiErrorMessage(error)}
            action={
              <div className="flex gap-2">
                <Button asChild variant="secondary">
                  <Link href="/services">All services</Link>
                </Button>
                {!notFound && <Button onClick={() => refetch()}>Try again</Button>}
              </div>
            }
          />
        </Card>
      </div>
    )
  }

  const count = service._count?.tokens ?? 0
  const waitSeconds = count * (service.estimatedServiceTime ?? 0)
  const wait = count === 0 ? { value: 'No wait', unit: '' } : splitMinutes(waitSeconds / 60)
  const perVisit = splitMinutes((service.estimatedServiceTime ?? 0) / 60)
  const full = service.maxConcurrentTokens > 0 && count >= service.maxConcurrentTokens

  const serving = service.tokens.filter((t) => t.status === 'CALLED')
  const upNext = service.tokens.filter((t) => t.status === 'ACTIVE')
  const hidden = Math.max(0, count - service.tokens.length)

  return (
    <div>
      {/* Header */}
      <div className="border-b border-ink-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-500">
            <Link href="/services" className="hover:text-ink-900">
              Services
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-ink-300" />
            <span className="truncate font-medium text-ink-800" aria-current="page">
              {service.name}
            </span>
          </nav>

          <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{service.name}</h1>
                {service.isActive ? (
                  <Badge tone={full ? 'danger' : 'brand'} dot pulse={!full}>
                    {full ? 'Queue full' : 'Open'}
                  </Badge>
                ) : (
                  <Badge tone="neutral" dot pulse={false}>
                    Closed
                  </Badge>
                )}
              </div>
              {service.description && <p className="mt-2 max-w-2xl text-ink-500">{service.description}</p>}
              {service.address && (
                <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-600">
                  <MapPin className="h-4 w-4 text-ink-400" />
                  {service.address}
                  {service.latitude != null && service.longitude != null && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${service.latitude},${service.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 inline-flex items-center gap-1 font-medium text-brand-700 hover:text-brand-800"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Directions
                    </a>
                  )}
                </p>
              )}
            </div>
            <LiveIndicator live={isLive} label={isLive ? 'Live updates on' : 'Refreshing periodically'} />
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi icon={<Users />} label="Waiting now" value={String(count)} />
            <Kpi icon={<Hourglass />} label="Wait if you join now" value={wait.value} unit={wait.unit} highlight />
            <Kpi icon={<Timer />} label="Average per visit" value={perVisit.value} unit={perVisit.unit} />
            <Kpi icon={<MapPin />} label="Presence radius" value={formatDistance(service.geofenceRadius)} />
          </dl>
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-start lg:px-8">
        <div className="lg:col-span-7">
        {/* Live queue */}
        <Card>
          <CardHeader
            icon={<ListOrdered />}
            title="Live queue"
            description={`${count} ${count === 1 ? 'person' : 'people'} currently in line`}
            action={<LiveIndicator live={isLive} />}
          />
          <div className="px-5 pt-4 sm:px-6">
            <QueueScene
              serving={serving.map((t) => ({ id: t.id, label: t.tokenNumber }))}
              ahead={upNext.map((t) => ({ id: t.id, label: t.tokenNumber }))}
              aheadTotal={Math.max(0, count - serving.length)}
              you={service.isActive && !full ? { mode: 'ghost' } : undefined}
              caption={
                service.isActive ? (
                  full ? (
                    'This queue is at capacity right now.'
                  ) : (
                    <>
                      Join now and you’d be <span className="font-semibold text-white">#{count + 1}</span> in line
                      {count > 0 && (
                        <>
                          {' '}— about <span className="font-semibold text-white">{`${wait.value} ${wait.unit}`.trim()}</span>
                        </>
                      )}
                      .
                    </>
                  )
                ) : (
                  'This service is closed — the line opens when the counter does.'
                )
              }
            />
          </div>
          <div className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
            {count === 0 ? (
              <div className="rounded-xl border border-dashed border-ink-200 px-6 py-10 text-center">
                <p className="font-semibold text-ink-900">No one is waiting</p>
                <p className="mt-1 text-sm text-ink-500">
                  {service.isActive ? 'Join now and you’ll be first in line.' : 'The queue opens when the service does.'}
                </p>
              </div>
            ) : (
              <>
                {serving.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Now calling</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {serving.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between rounded-xl border border-signal-200 bg-signal-50 px-4 py-3"
                        >
                          <span className="font-mono text-xl font-bold text-signal-900">{t.tokenNumber}</span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-signal-800">
                            <BellRing className="h-3.5 w-3.5" />
                            At counter
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {upNext.length > 0 && (
                  <>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Up next</p>
                    <ol className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-200">
                      <AnimatePresence initial={false}>
                        {upNext.map((t, i) => (
                          <QueueRow key={t.id} entry={t} index={i} />
                        ))}
                      </AnimatePresence>
                    </ol>
                  </>
                )}
                {hidden > 0 && (
                  <p className="mt-3 text-center text-sm text-ink-500">
                    + {hidden} more {hidden === 1 ? 'person' : 'people'} further back
                  </p>
                )}
              </>
            )}
          </div>
        </Card>

        </div>

        {/* Join panel */}
        <div className="lg:col-span-5 lg:row-span-2">
          <div className="lg:sticky lg:top-24">
            <JoinPanel
              serviceId={service.id}
              serviceName={service.name}
              isOpen={service.isActive}
              isFull={full}
              position={count + 1}
              waitLabel={`${wait.value} ${wait.unit}`.trim()}
            />
          </div>
        </div>

        <div className="lg:col-span-7">
        {/* Requirements */}
        <Card>
          <CardHeader icon={<Info />} title="Before you join" description="How this queue works" />
          <ul className="grid gap-4 px-5 pb-6 pt-4 sm:grid-cols-2 sm:px-6">
            <Requirement
              icon={<MapPin />}
              title={`Stay within ${formatDistance(service.geofenceRadius)}`}
              body="We may check your location to confirm you’re near the counter while waiting."
            />
            <Requirement
              icon={<Clock />}
              title={`Reach the counter in ${formatSeconds(service.counterReachTime)}`}
              body="Once you’re called, head straight to the counter so the queue keeps moving."
            />
            <Requirement
              icon={<Timer />}
              title={`${formatSeconds(service.presenceGraceTime)} presence grace`}
              body="If you step out of range briefly, you have this long to return before losing your place."
            />
            <Requirement
              icon={<LockKeyhole />}
              title="One active token per person"
              body="Each verified email can hold one live token for this service per day."
            />
          </ul>
        </Card>
        </div>
      </div>
    </div>
  )
}

/* ================================================================== */
/* Join panel                                                          */
/* ================================================================== */

type Stage = 'start' | 'email' | 'code' | 'creating'

function JoinPanel({
  serviceId,
  serviceName,
  isOpen,
  isFull,
  position,
  waitLabel,
}: {
  serviceId: string
  serviceName: string
  isOpen: boolean
  isFull: boolean
  position: number
  waitLabel: string
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { isAuthenticated, user, hydrated } = useAuth()
  const [stage, setStage] = useState<Stage>('start')
  const [useOtherEmail, setUseOtherEmail] = useState(false)
  const [existing, setExisting] = useState<ExistingToken | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  const signedIn = isAuthenticated && !!user?.email && !useOtherEmail

  const checkExisting = useCallback(
    async (email: string) => {
      try {
        const res = await tokensAPI.checkExisting(email, serviceId)
        if (res.data?.hasToken) {
          setExisting(res.data.token)
          return false
        }
      } catch {
        // Non-blocking: the server enforces uniqueness on create anyway
      }
      setExisting(null)
      return true
    },
    [serviceId]
  )

  const createToken = useCallback(async () => {
    setStage('creating')
    setCreateError(null)
    try {
      const res = await tokensAPI.create(serviceId)
      const tokenId = res.data?.token?.id ?? res.data?.id
      queryClient.invalidateQueries({ queryKey: ['my-tokens'] })
      queryClient.invalidateQueries({ queryKey: ['service', serviceId] })
      toast.success('You’re in the queue', { description: `Token ${res.data?.token?.tokenNumber ?? ''} issued for ${serviceName}.` })
      router.push(`/token/${tokenId}`)
    } catch (err) {
      setCreateError(apiErrorMessage(err, 'We couldn’t issue your token. Please try again.'))
      setStage(signedIn ? 'start' : 'email')
    }
  }, [serviceId, serviceName, router, queryClient, signedIn])

  const handleSignedInJoin = async () => {
    if (!user?.email) return
    setChecking(true)
    const ok = await checkExisting(user.email)
    setChecking(false)
    if (ok) createToken()
  }

  const step = stage === 'creating' ? 3 : stage === 'code' ? 2 : stage === 'email' ? 1 : signedIn ? 2 : 0

  return (
    <Card className="overflow-hidden">
      {/* Panel header */}
      <div className="relative overflow-hidden bg-ink-950 px-6 py-6 text-white">
        <div className="bg-dot-grid absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_90%_at_100%_0%,rgb(23_164_135/0.3),transparent_70%)]" />
        <div className="relative">
          <p className="text-sm font-medium text-ink-300">Get your token</p>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-ink-400">Your position</p>
              <p className="tabular text-3xl font-semibold tracking-tight">#{position}</p>
            </div>
            <div>
              <p className="text-xs text-ink-400">Estimated wait</p>
              <p className="tabular text-3xl font-semibold tracking-tight">{waitLabel}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <ol className="flex items-center gap-2 border-b border-ink-100 px-6 py-4" aria-label="Progress">
        {['Email', 'Verify', 'Token'].map((label, i) => {
          const n = i + 1
          const done = step > n
          const current = step === n
          return (
            <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                  done ? 'bg-brand-600 text-white' : current ? 'bg-ink-950 text-white' : 'bg-ink-100 text-ink-500'
                )}
                aria-current={current ? 'step' : undefined}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : n}
              </span>
              <span className={cn('text-sm font-medium', current || done ? 'text-ink-900' : 'text-ink-400')}>{label}</span>
              {n < 3 && <span className={cn('h-px flex-1', done ? 'bg-brand-500' : 'bg-ink-200')} />}
            </li>
          )
        })}
      </ol>

      <div className="p-6">
        {!isOpen ? (
          <Callout tone="neutral" icon={<Clock />} title="This service is closed">
            Tokens can’t be issued right now. Check back when the counter opens, or choose another service.
          </Callout>
        ) : isFull ? (
          <Callout tone="danger" icon={<AlertTriangle />} title="The queue is full">
            This counter has reached its capacity. Please try again shortly as people are served.
          </Callout>
        ) : stage === 'creating' ? (
          <div className="py-8 text-center" role="status">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-600" />
            <p className="mt-4 font-semibold text-ink-900">Issuing your token…</p>
            <p className="mt-1 text-sm text-ink-500">This only takes a moment.</p>
          </div>
        ) : (
          <>
            {createError && (
              <Callout tone="danger" icon={<AlertTriangle />} className="mb-5">
                {createError}
              </Callout>
            )}

            <AnimatePresence>
              {existing && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-5">
                  <ExistingTokenCard token={existing} />
                </motion.div>
              )}
            </AnimatePresence>

            {!hydrated ? (
              <Skeleton className="h-28 w-full rounded-xl" />
            ) : signedIn ? (
              <div>
                <div className="flex items-center gap-3 rounded-xl border border-ink-200 px-4 py-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                    {user!.email.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-ink-500">Joining as</p>
                    <p className="truncate text-sm font-semibold text-ink-900">{user!.email}</p>
                  </div>
                  <Check className="h-4 w-4 text-brand-600" />
                </div>
                <Button size="lg" block className="mt-5" onClick={handleSignedInJoin} loading={checking} disabled={!!existing}>
                  <Ticket className="h-4 w-4" />
                  Get my token
                </Button>
                <button
                  onClick={() => {
                    setUseOtherEmail(true)
                    setExisting(null)
                    setStage('email')
                  }}
                  className="mt-3 w-full text-center text-sm font-medium text-ink-500 hover:text-ink-800"
                >
                  Use a different email
                </button>
              </div>
            ) : (
              <EmailOtpFlow
                beforeSend={checkExisting}
                onStepChange={(s: OtpStep) => setStage(s)}
                onVerified={() => createToken()}
                verifyLabel="Verify & get token"
              />
            )}
          </>
        )}

        <p className="mt-6 flex items-start gap-2 border-t border-ink-100 pt-5 text-xs leading-relaxed text-ink-500">
          <LockKeyhole className="mt-px h-3.5 w-3.5 shrink-0" />
          Your email is only used to verify your token and send queue updates.
        </p>
      </div>
    </Card>
  )
}

function ExistingTokenCard({ token }: { token: ExistingToken }) {
  return (
    <div className="rounded-xl border border-signal-200 bg-signal-50 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-[18px] w-[18px] shrink-0 text-signal-600" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-signal-900">You already have a token here</p>
          <p className="mt-1 text-sm text-signal-800">
            Only one active token per service is allowed each day. Pick up where you left off:
          </p>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2.5 ring-1 ring-signal-200">
            <div className="flex items-center gap-3">
              <span className="font-mono text-lg font-bold text-ink-950">{token.tokenNumber}</span>
              <StatusBadge status={token.status} />
            </div>
            <span className="tabular text-sm text-ink-600">Position #{token.queuePosition}</span>
          </div>
          <Button asChild block className="mt-3">
            <Link href={`/token/${token.id}`}>
              Open my token
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

/* ================================================================== */

function Kpi({
  icon,
  label,
  value,
  unit,
  highlight,
}: {
  icon: React.ReactNode
  label: string
  value: string
  unit?: string
  highlight?: boolean
}) {
  return (
    <div className={cn('rounded-xl border px-4 py-3.5', highlight ? 'border-brand-200 bg-brand-50/70' : 'border-ink-200 bg-ink-50/50')}>
      <dt className={cn('flex items-center gap-1.5 text-xs font-medium [&_svg]:h-3.5 [&_svg]:w-3.5', highlight ? 'text-brand-800' : 'text-ink-500')}>
        {icon}
        {label}
      </dt>
      <dd className="mt-1 flex items-baseline gap-1">
        <span className="tabular text-2xl font-semibold tracking-tight text-ink-950">{value}</span>
        {unit && <span className="text-sm text-ink-500">{unit}</span>}
      </dd>
    </div>
  )
}

function QueueRow({ entry, index }: { entry: QueueEntry; index: number }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 12 }}
      className={cn('flex items-center gap-4 bg-white px-4 py-3', index === 0 && 'bg-brand-50/50')}
    >
      <span
        className={cn(
          'tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold',
          index === 0 ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-600'
        )}
      >
        {index + 1}
      </span>
      <span className="font-mono text-[15px] font-bold text-ink-900">{entry.tokenNumber}</span>
      <span className="ml-auto text-xs text-ink-500">
        {index === 0 ? <span className="font-semibold text-brand-700">Next up</span> : `Joined ${formatClock(entry.createdAt)}`}
      </span>
    </motion.li>
  )
}

function Requirement({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 [&_svg]:h-4 [&_svg]:w-4">
        {icon}
      </span>
      <div>
        <p className="text-sm font-semibold text-ink-900">{title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-ink-500">{body}</p>
      </div>
    </li>
  )
}

function DetailSkeleton() {
  return (
    <div>
      <div className="border-b border-ink-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:px-8">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-6 h-9 w-72" />
          <Skeleton className="mt-3 h-4 w-96 max-w-full" />
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[76px] rounded-xl" />
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <Skeleton className="h-80 rounded-2xl lg:col-span-7" />
        <Skeleton className="h-96 rounded-2xl lg:col-span-5" />
      </div>
    </div>
  )
}
