'use client'

import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  LocateFixed,
  MapPin,
  MapPinOff,
  Printer,
  RefreshCw,
  Share2,
  Ticket,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import { useSocket } from '@/lib/socket'
import { presenceAPI, tokensAPI } from '@/lib/api'
import {
  apiErrorMessage,
  formatDistance,
  formatSeconds,
  isLiveStatus,
  splitMinutes,
  statusMeta,
} from '@/lib/queue'
import { Button } from '@/components/ui/button'
import { Callout, Card, CardHeader, EmptyState, LiveIndicator, Skeleton, StatusBadge } from '@/components/ui/primitives'
import { Dialog } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { QueueScene } from '@/components/user/QueueScene'
import { useServiceDetail } from '@/hooks/useQueueData'

interface TokenData {
  id: string
  tokenNumber: string
  status: string
  queuePosition: number
  estimatedWaitTime: number | null
  createdAt: string
  calledAt: string | null
  serviceStartedAt: string | null
  completedAt: string | null
  cancelledAt: string | null
  cancellationReason: string | null
  serviceId: string
  service: {
    id: string
    name: string
    address: string | null
    geofenceRadius: number
    latitude: number
    longitude: number
    estimatedServiceTime: number
    counterReachTime: number
    presenceGraceTime: number
  }
}

interface QueueInfo {
  position: number | null
  ahead: number
  behind: number
  total?: number
}

type Presence =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'in'; distance: number }
  | { state: 'out'; distance: number }
  | { state: 'denied' }
  | { state: 'unsupported' }
  | { state: 'error' }

export default function TokenPage() {
  const { id: tokenId } = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const isPrintMode = searchParams.get('print') === 'true'
  const { socket, isConnected, joinToken, leaveToken } = useSocket()
  const queryClient = useQueryClient()

  const [token, setToken] = useState<TokenData | null>(null)
  const [queue, setQueue] = useState<QueueInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<any>(null)
  const [presence, setPresence] = useState<Presence>({ state: 'idle' })
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>('default')
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [exporting, setExporting] = useState(false)
  const lastPresenceState = useRef<string>('idle')
  // Live view of the whole line (real token numbers ahead of you) via the service room
  const { data: serviceLive } = useServiceDetail(token?.serviceId ?? '')
  const ticketRef = useRef<HTMLDivElement>(null)

  /* ---------------------------------------------------------------- data */
  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      try {
        const [t, p] = await Promise.all([tokensAPI.getById(tokenId), tokensAPI.getPosition(tokenId)])
        setToken(t.data)
        setQueue(p.data)
        setLoadError(null)
      } catch (err) {
        if (!silent) setLoadError(err)
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [tokenId]
  )

  useEffect(() => {
    if (tokenId) load()
  }, [tokenId, load])

  // Polling fallback when the socket is down (and a light safety refresh when it's up)
  useEffect(() => {
    if (!token || !isLiveStatus(token.status)) return
    const id = setInterval(() => load(true), isConnected ? 45_000 : 12_000)
    return () => clearInterval(id)
  }, [token?.status, isConnected, load]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------------------------------------------------------------- notifications */
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) setNotifPermission('unsupported')
    else setNotifPermission(Notification.permission)
  }, [])

  const notifyTurn = useCallback((title: string, body: string) => {
    if ('vibrate' in navigator) navigator.vibrate?.([200, 100, 200])
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, tag: 'dqms-turn', requireInteraction: true } as NotificationOptions)
      } catch {
        /* some mobile browsers disallow constructor notifications */
      }
    }
  }, [])

  /* ---------------------------------------------------------------- presence */
  const checkPresence = useCallback(
    (manual = false) => {
      if (!('geolocation' in navigator)) {
        setPresence({ state: 'unsupported' })
        return
      }
      if (manual) setPresence({ state: 'checking' })
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const res = await presenceAPI.checkPresence(tokenId, pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy)
            const next: Presence = res.data.isWithinGeofence
              ? { state: 'in', distance: res.data.distance }
              : { state: 'out', distance: res.data.distance }
            // Only alert on a transition into "out of range" — never on every poll
            if (next.state === 'out' && lastPresenceState.current !== 'out') {
              toast.warning('You’re outside the service area', {
                description: `About ${formatDistance(res.data.distance)} away. Please head back to keep your place.`,
              })
            }
            lastPresenceState.current = next.state
            setPresence(next)
          } catch (err) {
            if (manual) toast.error(apiErrorMessage(err, 'Couldn’t confirm your location.'))
            setPresence((p) => (p.state === 'checking' ? { state: 'error' } : p))
          }
        },
        (err) => {
          setPresence(err.code === err.PERMISSION_DENIED ? { state: 'denied' } : { state: 'error' })
        },
        { enableHighAccuracy: true, timeout: 15_000, maximumAge: 20_000 }
      )
    },
    [tokenId]
  )

  // Auto re-check only if the user already granted location access (no surprise prompts)
  useEffect(() => {
    if (!token || token.status !== 'ACTIVE') return
    let cancelled = false
    let interval: ReturnType<typeof setInterval> | undefined
    const perms = (navigator as any).permissions
    if (!perms?.query) return
    perms
      .query({ name: 'geolocation' })
      .then((status: PermissionStatus) => {
        if (cancelled || status.state !== 'granted') return
        checkPresence()
        interval = setInterval(() => checkPresence(), 60_000)
      })
      .catch(() => {})
    return () => {
      cancelled = true
      if (interval) clearInterval(interval)
    }
  }, [token?.status, checkPresence]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------------------------------------------------------------- realtime */
  useEffect(() => {
    if (!tokenId || !socket || !isConnected) return
    joinToken(tokenId)
    return () => leaveToken(tokenId)
  }, [tokenId, socket, isConnected, joinToken, leaveToken])

  useEffect(() => {
    if (!socket || !tokenId) return
    const onTokenUpdate = (data: { token: TokenData; queueInfo: QueueInfo }) => {
      if (data?.token) setToken((prev) => ({ ...(prev as TokenData), ...data.token }))
      if (data?.queueInfo) setQueue(data.queueInfo)
    }
    const onQueueUpdate = () => {
      tokensAPI.getPosition(tokenId).then((r) => setQueue(r.data)).catch(() => {})
    }
    const onYourTurn = () => {
      toast.success('It’s your turn!', { description: 'Please proceed to the counter now.', duration: 15_000 })
      notifyTurn('It’s your turn', 'Please proceed to the counter now.')
      load(true)
    }
    const onPresenceRequired = () => {
      toast.info('Please confirm you’re nearby', { description: 'Tap “Check my location” on your token page.' })
      checkPresence(true)
    }
    const onCancelled = (data: { reason?: string }) => {
      toast.error('Your token was cancelled', { description: data?.reason })
      load(true)
      queryClient.invalidateQueries({ queryKey: ['my-tokens'] })
    }
    socket.on('token:update', onTokenUpdate)
    socket.on('queue:update', onQueueUpdate)
    socket.on('token:your_turn', onYourTurn)
    socket.on('presence:check_required', onPresenceRequired)
    socket.on('token:cancelled', onCancelled)
    return () => {
      socket.off('token:update', onTokenUpdate)
      socket.off('queue:update', onQueueUpdate)
      socket.off('token:your_turn', onYourTurn)
      socket.off('presence:check_required', onPresenceRequired)
      socket.off('token:cancelled', onCancelled)
    }
  }, [socket, tokenId, load, checkPresence, notifyTurn, queryClient])

  // Title reflects state — useful when the tab is in the background
  useEffect(() => {
    if (!token) return
    const prev = document.title
    document.title =
      token.status === 'CALLED'
        ? `🔔 Your turn — ${token.tokenNumber}`
        : `${token.tokenNumber} · ${statusMeta(token.status).label} · DQMS`
    return () => {
      document.title = prev
    }
  }, [token?.status, token?.tokenNumber]) // eslint-disable-line react-hooks/exhaustive-deps

  // Print mode (opened from elsewhere with ?print=true)
  useEffect(() => {
    if (isPrintMode && token) {
      const t = setTimeout(() => window.print(), 600)
      return () => clearTimeout(t)
    }
  }, [isPrintMode, token])

  /* ---------------------------------------------------------------- actions */
  const enableAlerts = async () => {
    if (!('Notification' in window)) return
    const result = await Notification.requestPermission()
    setNotifPermission(result)
    if (result === 'granted') toast.success('Alerts enabled', { description: 'We’ll notify you when it’s your turn.' })
    else toast('Alerts not enabled', { description: 'Keep this page open to see your turn.' })
  }

  const cancelToken = async () => {
    setCancelling(true)
    try {
      await tokensAPI.cancel(tokenId, 'User cancelled')
      toast.success('Token cancelled', { description: 'You’ve left the queue.' })
      setCancelOpen(false)
      await load(true)
      queryClient.invalidateQueries({ queryKey: ['my-tokens'] })
    } catch (err) {
      toast.error(apiErrorMessage(err, 'We couldn’t cancel your token.'))
    } finally {
      setCancelling(false)
    }
  }

  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: `Queue token ${token?.tokenNumber}`, text: `My place in line at ${token?.service.name}`, url })
        return
      } catch {
        return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copied', { description: 'Open it on any device to track this token.' })
    } catch {
      toast.error('Couldn’t copy the link')
    }
  }

  const downloadPdf = async () => {
    if (!ticketRef.current || !token) return
    setExporting(true)
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')])
      const canvas = await html2canvas(ticketRef.current, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true })
      const pdf = new jsPDF('p', 'mm', 'a4')
      const width = 120
      const height = (canvas.height * width) / canvas.width
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', (210 - width) / 2, 20, width, height)
      pdf.save(`token-${token.tokenNumber}.pdf`)
      toast.success('PDF saved')
    } catch {
      toast.error('Couldn’t create the PDF', { description: 'Try Print → Save as PDF instead.' })
    } finally {
      setExporting(false)
    }
  }

  /* ---------------------------------------------------------------- render */
  if (loading) return <TokenSkeleton />

  if (loadError || !token) {
    const notFound = loadError?.response?.status === 404
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Card>
          <EmptyState
            icon={<Ticket />}
            title={notFound ? 'Token not found' : 'We couldn’t load this token'}
            description={notFound ? 'The link may be incorrect or the token was removed.' : apiErrorMessage(loadError)}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild variant="secondary">
                  <Link href="/profile">My tokens</Link>
                </Button>
                {notFound ? (
                  <Button asChild>
                    <Link href="/services">Get a new token</Link>
                  </Button>
                ) : (
                  <Button onClick={() => load()}>
                    <RefreshCw className="h-4 w-4" /> Try again
                  </Button>
                )}
              </div>
            }
          />
        </Card>
      </div>
    )
  }

  const live = isLiveStatus(token.status)
  const ahead = queue?.ahead ?? Math.max(0, token.queuePosition - 1)
  const behind = queue?.behind ?? 0
  const waitSeconds = token.status === 'ACTIVE' ? ahead * (token.service?.estimatedServiceTime ?? 0) : 0
  const wait = token.status === 'ACTIVE' && ahead === 0 ? { value: 'Next', unit: '' } : splitMinutes(waitSeconds / 60)

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      {/* Top bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900">
          <ArrowLeft className="h-4 w-4" />
          My tokens
        </Link>
        <div className="flex items-center gap-2">
          {live && <LiveIndicator live={isConnected} label={isConnected ? 'Live' : 'Reconnecting…'} />}
          <div className="ml-2 flex items-center gap-1 rounded-lg border border-ink-200 bg-white p-0.5 shadow-xs">
            <Button variant="ghost" size="sm" onClick={() => window.print()} aria-label="Print token">
              <Printer className="h-4 w-4" />
              <span className="hidden sm:inline">Print</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={downloadPdf} loading={exporting} aria-label="Save as PDF">
              {!exporting && <Download className="h-4 w-4" />}
              <span className="hidden sm:inline">PDF</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={share} aria-label="Share token link">
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">Share</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-8">
        {/* ------------------------------------------------ Ticket */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <TicketCard token={token} ahead={ahead} wait={wait} ticketRef={ticketRef} />
        </div>

        {/* ------------------------------------------------ Details */}
        <div className="no-print space-y-6">
          <StatusPanel token={token} />

          {(token.status === 'ACTIVE' || token.status === 'CALLED') && (
            <Card>
              <CardHeader title="Live line view" description={`${token.service.name} · updates as the queue moves`} />
              <div className="px-5 pt-4 sm:px-6">
                <QueueScene
                  serving={(serviceLive?.tokens ?? [])
                    .filter((t) => t.status === 'CALLED' && t.id !== token.id)
                    .map((t) => ({ id: t.id, label: t.tokenNumber }))}
                  ahead={(serviceLive?.tokens ?? [])
                    .filter((t) => t.status === 'ACTIVE' && t.id !== token.id && t.queuePosition < token.queuePosition)
                    .map((t) => ({ id: t.id, label: t.tokenNumber }))}
                  aheadTotal={token.status === 'CALLED' ? 0 : ahead}
                  behindTotal={behind}
                  you={{ mode: token.status === 'CALLED' ? 'serving' : 'token', id: token.id, label: token.tokenNumber }}
                  caption={
                    token.status === 'CALLED' ? (
                      <span className="font-semibold text-signal-300">You’re at the front — head to the counter.</span>
                    ) : ahead === 0 ? (
                      <span className="font-semibold text-brand-300">You’re next in line.</span>
                    ) : (
                      <>
                        <span className="font-semibold text-white">{ahead}</span> ahead ·{' '}
                        <span className="font-semibold text-white">{behind}</span> behind · about{' '}
                        <span className="font-semibold text-white">{`${wait.value} ${wait.unit}`.trim()}</span>
                      </>
                    )
                  }
                />
              </div>
              <div className="px-5 pb-6 pt-5 sm:px-6">
                <dl className="grid grid-cols-3 gap-4">
                  <SmallStat label="Ahead of you" value={String(ahead)} />
                  <SmallStat label="Behind you" value={String(behind)} />
                  <SmallStat label="Per visit" value={formatSeconds(token.service.estimatedServiceTime)} />
                </dl>
              </div>
            </Card>
          )}

          {live && (
            <div className="grid gap-6 md:grid-cols-2">
              <PresenceCard presence={presence} radius={token.service.geofenceRadius} onCheck={() => checkPresence(true)} />
              <AlertsCard permission={notifPermission} onEnable={enableAlerts} />
            </div>
          )}

          {live ? (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-ink-900">Can’t make it?</p>
                  <p className="mt-0.5 text-sm text-ink-500">Leaving the queue frees your spot for the next person.</p>
                </div>
                <Button variant="secondary" className="text-danger-600 hover:border-danger-200 hover:bg-danger-50" onClick={() => setCancelOpen(true)}>
                  <XCircle className="h-4 w-4" />
                  Leave queue
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-5 sm:p-6">
              <p className="font-semibold text-ink-900">Need to visit again?</p>
              <p className="mt-0.5 text-sm text-ink-500">Join {token.service.name} again or choose another service.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild>
                  <Link href={`/services/${token.serviceId ?? token.service.id}`}>
                    Get a new token <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/services">All services</Link>
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Dialog
        open={cancelOpen}
        onClose={() => !cancelling && setCancelOpen(false)}
        title={`Leave the queue with ${token.tokenNumber}?`}
        description="Your place will be released immediately and can’t be restored. You can join again, but you’ll go to the back of the line."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)} disabled={cancelling} data-autofocus>
              Keep my place
            </Button>
            <Button variant="danger" onClick={cancelToken} loading={cancelling}>
              Leave queue
            </Button>
          </>
        }
      />
    </div>
  )
}

/* ================================================================== */
/* Ticket                                                              */
/* ================================================================== */

function TicketCard({
  token,
  ahead,
  wait,
  ticketRef,
}: {
  token: TokenData
  ahead: number
  wait: { value: string; unit: string }
  ticketRef: React.RefObject<HTMLDivElement>
}) {
  const s = token.status
  const issued = new Date(token.createdAt)
  const url = typeof window !== 'undefined' ? window.location.href.split('?')[0] : ''

  const head =
    s === 'CALLED'
      ? 'bg-signal-400 text-ink-950'
      : s === 'IN_SERVICE'
        ? 'bg-info-600 text-white'
        : s === 'ACTIVE'
          ? 'bg-ink-950 text-white'
          : 'bg-ink-200 text-ink-800'

  return (
    <div ref={ticketRef} className="bg-transparent">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn('ticket-cut overflow-hidden rounded-3xl bg-white shadow-raised ring-1 ring-ink-200', s === 'CALLED' && 'ring-2 ring-signal-400')}
      >
        <div className={cn('relative px-6 pb-7 pt-5 transition-colors duration-500 sm:px-7', head)}>
          {s === 'ACTIVE' && <div className="bg-dot-grid absolute inset-0 opacity-60" />}
          <div className="relative">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className={cn('truncate font-semibold', s === 'ACTIVE' ? 'text-ink-300' : 'opacity-80')}>
                {token.service.name}
              </span>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2 py-0.5 font-semibold',
                  s === 'ACTIVE' ? 'bg-brand-500/15 text-brand-300' : 'bg-black/10'
                )}
              >
                {statusMeta(s).label}
              </span>
            </div>
            <p className={cn('mt-6 text-[11px] font-semibold uppercase tracking-[0.14em]', s === 'ACTIVE' ? 'text-ink-400' : 'opacity-70')}>
              Token number
            </p>
            <AnimatePresence mode="wait">
              <motion.p
                key={token.tokenNumber}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  'mt-1 whitespace-nowrap font-mono font-bold leading-none tracking-tight',
                  token.tokenNumber.length <= 6
                    ? 'text-[64px] sm:text-[76px]'
                    : token.tokenNumber.length <= 9
                      ? 'text-[48px] sm:text-[56px]'
                      : 'text-[clamp(28px,9vw,44px)]'
                )}
              >
                {token.tokenNumber}
              </motion.p>
            </AnimatePresence>
            <p className={cn('mt-3 text-xs', s === 'ACTIVE' ? 'text-ink-400' : 'opacity-70')}>
              Issued {issued.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} at{' '}
              {issued.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
            </p>
          </div>
        </div>

        <div className="border-t-2 border-dashed border-ink-200 px-6 py-6 sm:px-7">
          {s === 'ACTIVE' ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <TicketStat label="Position" value={String(ahead + 1)} />
                <TicketStat label="Ahead" value={String(ahead)} />
                <TicketStat label="Est. wait" value={wait.value} unit={wait.unit} />
              </div>
              {ahead === 0 && (
                <div className="mt-5 flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2.5 text-sm font-semibold text-brand-800">
                  <BellRing className="h-4 w-4" /> You’re next — stay close to the counter
                </div>
              )}
            </>
          ) : s === 'CALLED' ? (
            <CalledCountdown calledAt={token.calledAt} reachSeconds={token.service.counterReachTime} />
          ) : s === 'IN_SERVICE' ? (
            <p className="flex items-center gap-2 text-sm font-medium text-info-700">
              <Loader2 className="h-4 w-4 animate-spin" /> You’re being served now
            </p>
          ) : (
            <p className="text-sm text-ink-600">{statusMeta(s).description}</p>
          )}

          {/* Print-only footer */}
          <div className="print-only mt-6 border-t border-ink-200 pt-5 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=0&data=${encodeURIComponent(url)}`}
              alt="QR code linking to this token"
              className="mx-auto h-[120px] w-[120px]"
            />
            <p className="mt-2 text-xs font-semibold text-ink-700">Scan to see your live position</p>
            {token.service.address && <p className="mt-1 text-xs text-ink-500">{token.service.address}</p>}
            <p className="mt-3 text-[10px] text-ink-400">DQMS · Digital Queue Management System</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function TicketStat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-ink-500">{label}</p>
      <p className="tabular mt-0.5 text-[28px] font-semibold leading-tight tracking-tight text-ink-950">
        {value}
        {unit && <span className="ml-0.5 text-sm font-medium text-ink-500">{unit}</span>}
      </p>
    </div>
  )
}

function CalledCountdown({ calledAt, reachSeconds }: { calledAt: string | null; reachSeconds: number }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const deadline = calledAt ? new Date(calledAt).getTime() + (reachSeconds || 120) * 1000 : null
  const remaining = deadline ? Math.max(0, Math.round((deadline - now) / 1000)) : null
  const mm = remaining != null ? Math.floor(remaining / 60) : 0
  const ss = remaining != null ? String(remaining % 60).padStart(2, '0') : '00'
  const pct = remaining != null && reachSeconds ? (remaining / reachSeconds) * 100 : 100

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold text-signal-800">
          <BellRing className="h-4 w-4" /> Head to the counter now
        </p>
        {remaining != null && (
          <p className="tabular font-mono text-2xl font-bold text-ink-950" aria-live="polite">
            {mm}:{ss}
          </p>
        )}
      </div>
      {remaining != null && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-signal-100">
          <div className="h-full rounded-full bg-signal-500 transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
        </div>
      )}
      {remaining === 0 && <p className="mt-2 text-xs text-signal-800">Time’s up — please reach the counter as soon as possible.</p>}
    </div>
  )
}

/* ================================================================== */
/* Status + cards                                                      */
/* ================================================================== */

function StatusPanel({ token }: { token: TokenData }) {
  const meta = statusMeta(token.status)
  const s = token.status
  const icon =
    s === 'CALLED' ? <BellRing /> : s === 'IN_SERVICE' ? <Loader2 className="animate-spin" /> : s === 'COMPLETED' ? <CheckCircle2 /> : s === 'ACTIVE' ? <Ticket /> : <XCircle />

  return (
    <motion.div
      key={s}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'flex items-start gap-4 rounded-2xl border p-5 sm:p-6',
        s === 'CALLED' && 'animate-signal-pulse border-signal-300 bg-signal-50',
        s === 'ACTIVE' && 'border-brand-200 bg-brand-50/60',
        s === 'IN_SERVICE' && 'border-info-200 bg-info-50',
        !isLiveStatus(s) && 'border-ink-200 bg-white'
      )}
      role="status"
      aria-live="polite"
    >
      <div
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl [&_svg]:h-5 [&_svg]:w-5',
          s === 'CALLED' && 'bg-signal-500 text-ink-950',
          s === 'ACTIVE' && 'bg-brand-600 text-white',
          s === 'IN_SERVICE' && 'bg-info-600 text-white',
          s === 'COMPLETED' && 'bg-ink-900 text-white',
          ['CANCELLED', 'NO_SHOW', 'EXPIRED'].includes(s) && 'bg-ink-100 text-ink-500'
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold text-ink-950">
            {s === 'CALLED' ? 'It’s your turn' : s === 'ACTIVE' ? 'You’re in the queue' : meta.label}
          </h1>
          <StatusBadge status={s} />
        </div>
        <p className="mt-1 text-[15px] text-ink-600">{meta.description}</p>
        {token.cancellationReason && ['CANCELLED', 'NO_SHOW'].includes(s) && (
          <p className="mt-2 text-sm text-ink-500">Reason: {token.cancellationReason}</p>
        )}
      </div>
    </motion.div>
  )
}

function SmallStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className="tabular mt-0.5 text-lg font-semibold text-ink-950">{value}</dd>
    </div>
  )
}

function PresenceCard({ presence, radius, onCheck }: { presence: Presence; radius: number; onCheck: () => void }) {
  const p = presence
  const ui = {
    idle: { icon: <MapPin />, tone: 'bg-ink-100 text-ink-500', title: 'Location not checked', body: `Confirm you’re within ${formatDistance(radius)} of the counter.` },
    checking: { icon: <Loader2 className="animate-spin" />, tone: 'bg-ink-100 text-ink-500', title: 'Checking your location…', body: 'This takes a few seconds.' },
    in: { icon: <Check />, tone: 'bg-brand-100 text-brand-700', title: 'You’re within range', body: `About ${formatDistance((p as any).distance)} from the counter.` },
    out: { icon: <AlertTriangle />, tone: 'bg-signal-100 text-signal-700', title: 'Outside the service area', body: `About ${formatDistance((p as any).distance)} away — the limit is ${formatDistance(radius)}.` },
    denied: { icon: <MapPinOff />, tone: 'bg-danger-50 text-danger-600', title: 'Location access is blocked', body: 'Allow location for this site in your browser settings, then try again.' },
    unsupported: { icon: <MapPinOff />, tone: 'bg-ink-100 text-ink-500', title: 'Location unavailable', body: 'This browser doesn’t support location checks.' },
    error: { icon: <AlertTriangle />, tone: 'bg-ink-100 text-ink-500', title: 'Couldn’t get your location', body: 'Move to an open area or check your connection, then try again.' },
  }[p.state]

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start gap-3">
        <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&_svg]:h-[18px] [&_svg]:w-[18px]', ui.tone)}>{ui.icon}</div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-900">{ui.title}</p>
          <p className="mt-0.5 text-sm text-ink-500">{ui.body}</p>
        </div>
      </div>
      {p.state !== 'unsupported' && (
        <Button variant="secondary" size="sm" className="mt-4 self-start" onClick={onCheck} disabled={p.state === 'checking'}>
          <LocateFixed className="h-3.5 w-3.5" />
          {p.state === 'idle' ? 'Check my location' : 'Check again'}
        </Button>
      )}
    </Card>
  )
}

function AlertsCard({ permission, onEnable }: { permission: NotificationPermission | 'unsupported'; onEnable: () => void }) {
  const granted = permission === 'granted'
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg [&_svg]:h-[18px] [&_svg]:w-[18px]',
            granted ? 'bg-brand-100 text-brand-700' : 'bg-ink-100 text-ink-500'
          )}
        >
          {granted ? <Bell /> : <BellOff />}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-900">
            {granted ? 'Turn alerts are on' : permission === 'denied' ? 'Browser alerts are blocked' : 'Get alerted on your turn'}
          </p>
          <p className="mt-0.5 text-sm text-ink-500">
            {granted
              ? 'We’ll send a notification the moment you’re called.'
              : permission === 'unsupported'
                ? 'Keep this page open — it updates live.'
                : permission === 'denied'
                  ? 'Enable notifications for this site in browser settings.'
                  : 'Allow notifications so you can wait in another tab.'}
          </p>
        </div>
      </div>
      {permission === 'default' && (
        <Button variant="secondary" size="sm" className="mt-4 self-start" onClick={onEnable}>
          <BellRing className="h-3.5 w-3.5" />
          Enable alerts
        </Button>
      )}
    </Card>
  )
}

function TokenSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <Skeleton className="mb-6 h-8 w-40" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-8">
        <Skeleton className="h-[420px] rounded-3xl" />
        <div className="space-y-6">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-36 rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  )
}
