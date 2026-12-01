'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, BellRing, X } from 'lucide-react'
import { useActiveTokens } from '@/hooks/useQueueData'
import { statusMeta } from '@/lib/queue'
import { cn } from '@/lib/utils'

/** Floating reminder of the visitor's live token on every page except the token page itself. */
export default function ActiveTokenBar() {
  const pathname = usePathname()
  const { active } = useActiveTokens()
  const [dismissedId, setDismissedId] = useState<string | null>(null)

  const token = active.find((t) => t.status === 'CALLED') ?? active[0]
  const hidden = !token || pathname.startsWith('/token/') || (dismissedId === token.id && token.status !== 'CALLED')
  const called = token?.status === 'CALLED'

  return (
    <AnimatePresence>
      {!hidden && token && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          className="no-print fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-4 sm:left-auto sm:right-4 sm:px-0 sm:pb-0"
          role="status"
        >
          <div
            className={cn(
              'flex items-center gap-3 rounded-2xl border p-2 pl-3 shadow-overlay sm:w-[380px]',
              called ? 'animate-signal-pulse border-signal-300 bg-signal-50' : 'border-ink-800 bg-ink-950 text-white'
            )}
          >
            <div
              className={cn(
                'flex h-10 min-w-[3.25rem] items-center justify-center rounded-lg px-2 font-mono text-sm font-bold',
                called ? 'bg-signal-500 text-ink-950' : 'bg-brand-500/15 text-brand-300'
              )}
            >
              {token.tokenNumber}
            </div>
            <div className="min-w-0 flex-1">
              <p className={cn('flex items-center gap-1.5 text-sm font-semibold', called ? 'text-signal-900' : 'text-white')}>
                {called && <BellRing className="h-4 w-4" />}
                {called ? 'It’s your turn' : statusMeta(token.status).label}
                {active.length > 1 && (
                  <span className={cn('text-xs font-medium', called ? 'text-signal-800' : 'text-ink-400')}>
                    · +{active.length - 1} more
                  </span>
                )}
              </p>
              <p className={cn('truncate text-xs', called ? 'text-signal-800' : 'text-ink-400')}>
                {token.service?.name ?? 'Your queue'}
              </p>
            </div>
            <Link
              href={`/token/${token.id}`}
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors',
                called ? 'bg-ink-950 text-white hover:bg-ink-800' : 'bg-white text-ink-950 hover:bg-ink-100'
              )}
            >
              Track
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!called && (
              <button
                onClick={() => setDismissedId(token.id)}
                className="rounded-md p-1.5 text-ink-400 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
