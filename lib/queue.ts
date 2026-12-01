/**
 * User-facing queue helpers: formatting, status semantics, error copy.
 *
 * Units contract with the backend:
 *  - GET /services            → estimatedWaitTime in MINUTES, estimatedServiceTime in SECONDS
 *  - GET /services/:id         → estimatedServiceTime in SECONDS (no wait estimate)
 *  - GET /tokens/:id, my-tokens → estimatedWaitTime in SECONDS
 */

export type TokenStatusKey =
  | 'ACTIVE'
  | 'CALLED'
  | 'IN_SERVICE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'
  | 'EXPIRED'

export type Tone = 'brand' | 'signal' | 'info' | 'neutral' | 'danger'

export const TOKEN_STATUS: Record<
  TokenStatusKey,
  { label: string; tone: Tone; live: boolean; description: string }
> = {
  ACTIVE: {
    label: 'Waiting',
    tone: 'brand',
    live: true,
    description: 'You are in the queue. We will alert you when it is your turn.',
  },
  CALLED: {
    label: 'Your turn',
    tone: 'signal',
    live: true,
    description: 'Please proceed to the counter now.',
  },
  IN_SERVICE: {
    label: 'Being served',
    tone: 'info',
    live: true,
    description: 'You are currently being served at the counter.',
  },
  COMPLETED: {
    label: 'Completed',
    tone: 'neutral',
    live: false,
    description: 'Your visit is complete. Thank you for using the digital queue.',
  },
  CANCELLED: {
    label: 'Cancelled',
    tone: 'danger',
    live: false,
    description: 'This token was cancelled and is no longer in the queue.',
  },
  NO_SHOW: {
    label: 'Missed',
    tone: 'danger',
    live: false,
    description: 'This token was called but nobody reached the counter in time.',
  },
  EXPIRED: {
    label: 'Expired',
    tone: 'neutral',
    live: false,
    description: 'This token expired at the end of the service day.',
  },
}

export function statusMeta(status: string) {
  return TOKEN_STATUS[status as TokenStatusKey] ?? {
    label: status?.replace(/_/g, ' ').toLowerCase() ?? 'Unknown',
    tone: 'neutral' as Tone,
    live: false,
    description: '',
  }
}

export const LIVE_STATUSES: TokenStatusKey[] = ['ACTIVE', 'CALLED', 'IN_SERVICE']

export function isLiveStatus(status: string) {
  return LIVE_STATUSES.includes(status as TokenStatusKey)
}

/** "Under 1 min", "12 min", "1 h 05 min" */
export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes)) return '—'
  const m = Math.max(0, Math.round(minutes))
  if (m < 1) return 'Under 1 min'
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const rem = m % 60
  return rem ? `${h} h ${String(rem).padStart(2, '0')} min` : `${h} h`
}

/** Wait estimate for a queue: an empty queue reads "No wait" rather than "Under 1 min". */
export function formatWait(minutes: number | null | undefined): string {
  if (minutes != null && Number.isFinite(minutes) && minutes <= 0) return 'No wait'
  return formatMinutes(minutes)
}

export function formatSeconds(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  return formatMinutes(seconds / 60)
}

/** Split minutes into a big number + unit for KPI display */
export function splitMinutes(minutes: number | null | undefined): { value: string; unit: string } {
  if (minutes == null || !Number.isFinite(minutes)) return { value: '—', unit: '' }
  const m = Math.max(0, Math.round(minutes))
  if (m < 60) return { value: String(m), unit: 'min' }
  const h = m / 60
  return { value: h % 1 === 0 ? String(h) : h.toFixed(1), unit: 'h' }
}

export function formatDistance(meters: number | null | undefined): string {
  if (meters == null || !Number.isFinite(meters)) return '—'
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1)} km`
}

export function formatClock(date: string | Date | null | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function formatDay(date: string | number | Date | null | undefined): string {
  if (!date) return '—'
  const d = new Date(date)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' })
}

export function relativeTime(date: string | number | Date | null | undefined): string {
  if (!date) return ''
  const diff = (Date.now() - new Date(date).getTime()) / 1000
  if (diff < 10) return 'just now'
  if (diff < 60) return `${Math.floor(diff)}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`
  return formatDay(date)
}

/** Maps axios errors to calm, actionable copy */
export function apiErrorMessage(error: any, fallback = 'Something went wrong. Please try again.'): string {
  if (!error) return fallback
  if (error.code === 'ECONNABORTED') return 'The request timed out. Check your connection and try again.'
  if (!error.response) return 'We can’t reach the server right now. Please try again in a moment.'
  const msg = error.response?.data?.message
  if (Array.isArray(msg)) return msg[0]
  if (typeof msg === 'string' && msg.length < 160) return msg
  if (error.response.status === 429) return 'Too many attempts. Please wait a minute and try again.'
  if (error.response.status >= 500) return 'The server ran into a problem. Please try again shortly.'
  return fallback
}

export function maskEmail(email?: string | null) {
  if (!email) return ''
  const [name, domain] = email.split('@')
  if (!domain) return email
  const visible = name.slice(0, 2)
  return `${visible}${'•'.repeat(Math.max(1, Math.min(6, name.length - 2)))}@${domain}`
}
