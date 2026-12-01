'use client'

import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { cn } from '@/lib/utils'

/**
 * QueueScene — a live, data-driven picture of the queue.
 *
 *  [ counter kiosk ] [ serving spot ]  ◂ ◂ ◂  person · person · YOU · person  ◂ lane
 *
 * Every figure is keyed by its real token id. When a token is called, its figure *walks*
 * from the line to the serving spot (shared-layout animation) and everyone behind steps
 * forward. When service completes, the figure leaves. The number of figures drawn adapts
 * to the available width (mobile first) and overflow collapses into "+N" chips.
 */

export interface ScenePerson {
  id: string
  label?: string // token number, when known
}

type Tone = 'waiting' | 'next' | 'you' | 'ghost' | 'behind' | 'serving'

/** "AC-001-3353" → "3353", "A-042" → "A-042" */
function shortLabel(label?: string) {
  if (!label) return ''
  if (label.length <= 6) return label
  const last = label.split('-').pop() ?? label
  return last.length <= 6 ? last : label.slice(-5)
}

export function QueueScene({
  serving,
  ahead,
  aheadTotal,
  behindTotal = 0,
  you,
  caption,
  className,
}: {
  serving: ScenePerson[]
  ahead: ScenePerson[]
  aheadTotal: number
  behindTotal?: number
  you?: { mode: 'token' | 'ghost' | 'serving'; label?: string; id?: string }
  caption?: React.ReactNode
  className?: string
}) {
  const sceneId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [slots, setSlots] = useState(5)
  const [compact, setCompact] = useState(true)

  // Measure the OUTER container — its width never depends on `compact`, so switching modes
  // can't feed back into the measurement (that loop previously made the scene oscillate).
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    let current: boolean | null = null
    const measure = () => {
      const w = el.clientWidth
      // Hysteresis: enter compact below 520px, leave it only above 560px
      const next = current === null ? w < 540 : current ? w < 560 : w < 520
      current = next
      const lineWidth = w - (next ? 70 + 40 + 28 : 88 + 52 + 52) // kiosk + serving spot + padding/margins
      setCompact((c) => (c === next ? c : next))
      const n = Math.max(3, Math.floor(lineWidth / (next ? 42 : 58)))
      setSlots((s) => (s === n ? s : n))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const items = useMemo(() => {
    type Item =
      | { kind: 'person'; id: string; label?: string; role: 'waiting' | 'you' | 'ghost' | 'behind' }
      | { kind: 'gap'; id: string; count: number }
    const out: Item[] = []
    const youInLine = !!you && you.mode !== 'serving'

    const aheadPeople: ScenePerson[] = ahead.slice(0, aheadTotal)
    for (let i = aheadPeople.length; i < aheadTotal; i++) aheadPeople.push({ id: `anon-ahead-${i}` })

    const budget = slots - (youInLine ? 1 : 0)
    if (aheadPeople.length <= budget) {
      aheadPeople.forEach((p) => out.push({ kind: 'person', id: p.id, label: p.label, role: 'waiting' }))
    } else {
      const front = Math.max(1, budget - 1)
      aheadPeople.slice(0, front).forEach((p) => out.push({ kind: 'person', id: p.id, label: p.label, role: 'waiting' }))
      out.push({ kind: 'gap', id: 'gap-ahead', count: aheadPeople.length - front })
    }

    if (youInLine) {
      out.push({ kind: 'person', id: you!.id ?? 'you', label: you!.label, role: you!.mode === 'ghost' ? 'ghost' : 'you' })
    }

    const remaining = Math.max(0, slots - out.length)
    if (behindTotal > 0 && remaining > 0) {
      const show = behindTotal <= remaining ? behindTotal : Math.max(0, remaining - 1)
      for (let i = 0; i < show; i++) out.push({ kind: 'person', id: `behind-${i}`, role: 'behind' })
      if (behindTotal > show) out.push({ kind: 'gap', id: 'gap-behind', count: behindTotal - show })
    }
    return out
  }, [ahead, aheadTotal, behindTotal, you, slots])

  const atCounter: (ScenePerson & { isYou?: boolean }) | undefined =
    you?.mode === 'serving' ? { id: you.id ?? 'you', label: you.label, isYou: true } : serving[0]
  const nowServing = atCounter?.label

  const sceneH = 168 // fixed in both modes so the page never reflows

  return (
    <div ref={rootRef} className={cn('relative overflow-hidden rounded-2xl bg-ink-950 text-white', className)}>
      <div className="bg-dot-grid absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_90%_at_8%_100%,rgb(23_164_135/0.16),transparent_70%)]" />

      <LayoutGroup id={`queue-scene-${sceneId}`}>
        <div className="relative flex items-end px-3 pt-4 sm:px-5" style={{ height: sceneH }}>
          {/* Floor lane */}
          <div className="absolute inset-x-0 bottom-0 h-[38px] border-t border-white/[0.06] bg-white/[0.025]" />
          <div className="absolute bottom-[17px] left-[150px] right-4 hidden items-center justify-between sm:flex" aria-hidden>
            {Array.from({ length: 14 }).map((_, i) => (
              <svg key={i} viewBox="0 0 8 8" className="h-2 w-2 text-white/[0.12]">
                <path d="M6 1L2 4l4 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ))}
          </div>

          {/* Counter kiosk */}
          <div className="relative z-[1] flex shrink-0 flex-col items-center" style={{ width: compact ? 70 : 88 }}>
            <div className="w-full rounded-lg border border-white/10 bg-ink-900 p-1 shadow-[0_8px_24px_-8px_rgb(0_0_0/0.8)]">
              <div className="flex items-center justify-center gap-1 pb-0.5 pt-px">
                <span className={cn('h-1 w-1 rounded-full', nowServing ? 'bg-signal-400' : 'bg-ink-600')} />
                <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-ink-400">Serving</span>
              </div>
              <div className="flex h-7 items-center justify-center overflow-hidden rounded bg-black sm:h-8">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={nowServing ?? 'none'}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className={cn(
                      'font-mono text-[13px] font-bold tracking-tight sm:text-sm',
                      nowServing ? 'text-signal-300 [text-shadow:0_0_10px_rgb(250_159_36/0.7)]' : 'text-ink-600'
                    )}
                  >
                    {nowServing ? shortLabel(nowServing) : '— —'}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
            {/* stand */}
            <div className="h-4 w-1.5 bg-ink-700 sm:h-6" />
            {/* desk */}
            <div className="w-full rounded-t-md border-t border-white/10 bg-gradient-to-b from-ink-600 to-ink-700" style={{ height: 14 }} />
            <div className="w-[90%] rounded-b bg-ink-800" style={{ height: compact ? 28 : 34 }} />
          </div>

          {/* Serving spot (in front of the counter) */}
          <div className="relative z-[1] flex shrink-0 flex-col items-center justify-end" style={{ width: compact ? 40 : 52, height: '100%' }}>
            <div
              className={cn(
                'absolute bottom-[10px] h-3 w-10 rounded-[50%] transition-colors duration-500',
                atCounter ? 'bg-signal-400/30 shadow-[0_0_24px_6px_rgb(250_159_36/0.25)]' : 'border border-dashed border-white/10'
              )}
            />
            <div className="relative mb-[16px] flex flex-col items-center">
              <AnimatePresence>
                {atCounter && (
                  <motion.div
                    key={atCounter.id}
                    layoutId={`person-${atCounter.id}`}
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, y: -24, transition: { duration: 0.5 } }}
                    transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                  >
                    <Figure tone={atCounter.isYou ? 'you' : 'serving'} compact={compact} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Line */}
          <div className="relative z-[1] ml-1 min-w-0 flex-1 sm:ml-3">
            <div className="flex items-end gap-1.5 pb-[16px] sm:gap-2.5">
              <AnimatePresence initial={false} mode="popLayout">
                {items.map((it, i) =>
                  it.kind === 'gap' ? (
                    <motion.div
                      key={it.id}
                      layout
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="mb-3 flex h-6 shrink-0 items-center rounded-full border border-white/10 bg-ink-900 px-2 font-mono text-[11px] font-semibold text-ink-300"
                    >
                      +{it.count}
                    </motion.div>
                  ) : (
                    <motion.div
                      key={it.id}
                      layoutId={it.role === 'waiting' || it.role === 'you' ? `person-${it.id}` : undefined}
                      layout
                      initial={{ opacity: 0, x: 32 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -32 }}
                      transition={{ type: 'spring', stiffness: 150, damping: 22 }}
                      className="relative flex shrink-0 flex-col items-center"
                    >
                      <Figure
                        tone={
                          it.role === 'you' ? 'you' : it.role === 'ghost' ? 'ghost' : it.role === 'behind' ? 'behind' : i === 0 ? 'next' : 'waiting'
                        }
                        compact={compact}
                        delay={i * 0.18}
                      />
                      <span
                        className={cn(
                          'absolute -bottom-[15px] whitespace-nowrap font-mono text-[9.5px] font-semibold sm:text-[10px]',
                          it.role === 'you' ? 'text-brand-300' : it.role === 'ghost' ? 'text-ink-300' : 'text-ink-500'
                        )}
                      >
                        {it.role === 'you' ? shortLabel(it.label) || 'YOU' : it.role === 'ghost' ? 'You?' : shortLabel(it.label)}
                      </span>
                    </motion.div>
                  )
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </LayoutGroup>

      {caption && <div className="relative border-t border-white/10 px-4 py-3 text-sm text-ink-300 sm:px-5">{caption}</div>}
    </div>
  )
}

/** A minimal person figure: head + shoulders. */
function Figure({ tone, compact }: { tone: Tone; compact: boolean; delay?: number }) {
  const head = compact ? 13 : 17
  const body = compact ? 24 : 32
  const styles: Record<Tone, { head: string; body: string }> = {
    waiting: { head: 'bg-ink-400', body: 'bg-ink-500' },
    next: { head: 'bg-ink-200', body: 'bg-ink-300' },
    behind: { head: 'bg-ink-700', body: 'bg-ink-700' },
    you: { head: 'bg-brand-200', body: 'bg-brand-500 shadow-[0_0_20px_rgb(23_164_135/0.6)]' },
    ghost: { head: 'border border-dashed border-ink-400', body: 'border border-dashed border-ink-400' },
    serving: { head: 'bg-signal-200', body: 'bg-signal-400 shadow-[0_0_20px_rgb(250_159_36/0.55)]' },
  }
  const s = styles[tone]

  return (
    <div className="relative flex flex-col items-center">
      {tone === 'you' && (
        <span className="absolute -top-[18px] rounded-sm bg-brand-400 px-1 text-[8.5px] font-bold leading-[13px] tracking-wide text-ink-950">
          YOU
        </span>
      )}
      <div className="flex flex-col items-center">
        <div className={cn('rounded-full', s.head)} style={{ width: head, height: head }} />
        <div className={cn('rounded-b-[4px] rounded-t-[12px]', s.body)} style={{ width: body, height: body * 0.95, marginTop: 3 }} />
      </div>
    </div>
  )
}
