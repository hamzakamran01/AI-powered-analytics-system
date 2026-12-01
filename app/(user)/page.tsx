'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Building2,
  Clock,
  FileDown,
  LayoutGrid,
  MailCheck,
  MapPin,
  Radio,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LiveDot, Skeleton } from '@/components/ui/primitives'
import { useServices, type ServiceSummary } from '@/hooks/useQueueData'
import { formatWait } from '@/lib/queue'
import { cn } from '@/lib/utils'

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
}

export default function HomePage() {
  const { data: services, isLoading, isError } = useServices()

  const open = (services ?? []).filter((s) => s.isActive)
  const waiting = open.reduce((sum, s) => sum + (s._count?.tokens ?? 0), 0)
  const shortest = open.length ? Math.min(...open.map((s) => s.estimatedWaitTime ?? 0)) : null

  return (
    <>
      {/* ------------------------------------------------------------ HERO */}
      <section className="relative overflow-hidden bg-ink-950 text-white">
        <div className="bg-dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_-5%,rgb(23_164_135/0.28),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_40%_at_95%_100%,rgb(238_132_11/0.12),transparent_70%)]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 md:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8 lg:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-ink-200">
              <LiveDot className="bg-brand-400" />
              Real-time digital queuing
            </span>
            <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-6xl lg:text-[4.25rem]">
              Skip the line.
              <br />
              <span className="text-brand-300">Keep your place.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-300">
              Take a token from your phone, follow your live position, and get called the moment it’s your turn.
              No crowded waiting rooms, no guessing.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="xl" className="bg-brand-500 text-ink-950 hover:bg-brand-400">
                <Link href="/services">
                  Get a token
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="xl" variant="inverse-ghost">
                <Link href="/profile">Track my token</Link>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-400">
              {['No app to install', 'Email verification only', 'Free for visitors'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-brand-400" />
                  {t}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          >
            <LiveBoard services={services} isLoading={isLoading} isError={isError} />
          </motion.div>
        </div>

        {/* KPI strip */}
        <div className="relative border-t border-white/10 bg-white/[0.02]">
          <dl className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-white/10 px-4 sm:px-6 lg:px-8">
            <HeroStat label="Services open now" value={isLoading ? null : String(open.length)} />
            <HeroStat label="People waiting" value={isLoading ? null : String(waiting)} />
            <HeroStat label="Shortest wait" value={isLoading ? null : shortest == null ? '—' : formatWait(shortest)} />
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------------ HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <motion.div {...fadeUp} className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-700">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Three steps. About thirty seconds.</h2>
          <p className="mt-4 text-lg text-ink-500">
            You hold your place in line digitally, so you can wait wherever you’re comfortable.
          </p>
        </motion.div>

        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: LayoutGrid,
              title: 'Pick a service',
              body: 'See every open counter with its live queue length and estimated wait before you commit.',
            },
            {
              icon: MailCheck,
              title: 'Verify & get your token',
              body: 'Confirm your email with a 6-digit code. Your token is issued instantly with your position.',
            },
            {
              icon: BellRing,
              title: 'Get called',
              body: 'Watch your position update live. We alert you when you’re next — then head to the counter.',
            },
          ].map((s, i) => (
            <motion.li
              key={s.title}
              {...fadeUp}
              transition={{ ...fadeUp.transition, delay: i * 0.08 }}
              className="relative rounded-2xl border border-ink-200 bg-white p-6 shadow-card"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <s.icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-sm font-bold text-ink-300">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-500">{s.body}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* ------------------------------------------------------------ TOKEN SHOWCASE */}
      <section className="border-y border-ink-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28">
          <motion.div {...fadeUp}>
            <p className="text-sm font-semibold text-brand-700">Your token, live</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything you need to know, at a glance.
            </h2>
            <p className="mt-4 text-lg text-ink-500">
              Your token page updates the moment the queue moves — no refreshing, no standing around watching a
              screen.
            </p>
            <dl className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {[
                { icon: Radio, title: 'Live position', body: 'See exactly how many people are ahead of you.' },
                { icon: MapPin, title: 'Presence check', body: 'Optional location check confirms you’re nearby.' },
                { icon: BellRing, title: 'Turn alerts', body: 'An in-page and browser alert when you’re called.' },
                { icon: FileDown, title: 'Print or save', body: 'Keep a PDF or printed copy with a QR code.' },
              ].map((f) => (
                <div key={f.title} className="flex gap-3">
                  <f.icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                  <div>
                    <dt className="font-semibold text-ink-900">{f.title}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-ink-500">{f.body}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }} className="relative">
            <div className="bg-dot-grid-light absolute -inset-6 rounded-[2rem]" />
            <SampleTicket />
          </motion.div>
        </div>
      </section>

      {/* ------------------------------------------------------------ PRINCIPLES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <motion.div {...fadeUp} className="max-w-2xl">
          <p className="text-sm font-semibold text-brand-700">Built for fairness</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">A queue everyone can trust.</h2>
        </motion.div>
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-ink-200 bg-ink-200 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Users, title: 'First come, first served', body: 'Positions are assigned in order and re-flow automatically when someone leaves.' },
            { icon: ShieldCheck, title: 'One token per person', body: 'Email verification prevents duplicate tokens for the same service.' },
            { icon: MapPin, title: 'Presence-aware', body: 'Geofenced counters keep places reserved for people who are actually nearby.' },
            { icon: Clock, title: 'Honest estimates', body: 'Wait times are calculated from the live queue and each counter’s service time.' },
            { icon: Radio, title: 'Real-time by default', body: 'WebSocket updates push every change to your screen within a second.' },
            { icon: Building2, title: 'Multi-service', body: 'One place for every counter at your organization, each with its own queue.' },
          ].map((p) => (
            <motion.div key={p.title} {...fadeUp} className="bg-white p-6">
              <p.icon className="h-5 w-5 text-ink-400" />
              <h3 className="mt-4 font-semibold">{p.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{p.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ CTA */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8 lg:pb-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-ink-950 px-6 py-14 sm:px-12 lg:py-16">
          <div className="bg-dot-grid absolute inset-0 opacity-60" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_70%_at_100%_0%,rgb(23_164_135/0.3),transparent_70%)]" />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Ready when you are.</h2>
              <p className="mt-3 text-lg text-ink-300">
                Choose a service and hold your place in line in under a minute.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="xl" className="bg-brand-500 text-ink-950 hover:bg-brand-400">
                <Link href="/services">
                  Browse services
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="xl" variant="inverse-ghost">
                <Link href="/admin/login">
                  For organizations
                  <ArrowUpRight className="h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

/* ================================================================== */

function HeroStat({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="px-3 py-6 first:pl-0 sm:px-8 sm:first:pl-0">
      <dt className="text-xs font-medium text-ink-400 sm:text-sm">{label}</dt>
      <dd className="tabular mt-1 text-xl font-semibold tracking-tight text-white sm:text-3xl">
        {value ?? <span className="inline-block h-7 w-14 animate-pulse rounded bg-white/10 align-middle" />}
      </dd>
    </div>
  )
}

function LiveBoard({
  services,
  isLoading,
  isError,
}: {
  services?: ServiceSummary[]
  isLoading: boolean
  isError: boolean
}) {
  const rows = (services ?? [])
    .slice()
    .sort((a, b) => Number(b.isActive) - Number(a.isActive) || (b._count?.tokens ?? 0) - (a._count?.tokens ?? 0))
    .slice(0, 5)
  const max = Math.max(1, ...rows.map((r) => r._count?.tokens ?? 0))

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 shadow-overlay">
      <div className="rounded-xl border border-white/10 bg-ink-900/80">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-white">Live queues</p>
            <p className="text-xs text-ink-400">Updates automatically</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/10 px-2.5 py-1 text-xs font-semibold text-brand-300">
            <LiveDot className="bg-brand-400" />
            Live
          </span>
        </div>

        <ul className="divide-y divide-white/5">
          {isLoading &&
            Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-40 animate-pulse rounded bg-white/10" />
                  <div className="h-1.5 w-full animate-pulse rounded bg-white/5" />
                </div>
                <div className="h-6 w-12 animate-pulse rounded bg-white/10" />
              </li>
            ))}

          {!isLoading && (isError || rows.length === 0) && (
            <li className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-ink-200">
                {isError ? 'Live data is temporarily unavailable' : 'No services are listed yet'}
              </p>
              <p className="mt-1 text-xs text-ink-400">You can still browse services and join a queue.</p>
            </li>
          )}

          {!isLoading &&
            rows.map((s) => {
              const count = s._count?.tokens ?? 0
              return (
                <li key={s.id}>
                  <Link
                    href={s.isActive ? `/services/${s.id}` : '/services'}
                    className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-white/[0.03]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', s.isActive ? 'bg-brand-400' : 'bg-ink-600')} />
                        <p className="truncate text-sm font-medium text-white">{s.name}</p>
                      </div>
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/5">
                        <motion.div
                          className={cn('h-full rounded-full', s.isActive ? 'bg-brand-400/80' : 'bg-ink-600')}
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(4, (count / max) * 100)}%` }}
                          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                    <div className="w-24 text-right">
                      {s.isActive ? (
                        <>
                          <p className="tabular text-sm font-semibold text-white">
                            {count} <span className="font-normal text-ink-400">waiting</span>
                          </p>
                          <p className="tabular text-xs text-ink-400">{count === 0 ? 'No wait' : `~${formatWait(s.estimatedWaitTime ?? 0)}`}</p>
                        </>
                      ) : (
                        <p className="text-xs font-medium text-ink-500">Closed</p>
                      )}
                    </div>
                  </Link>
                </li>
              )
            })}
        </ul>

        <Link
          href="/services"
          className="flex items-center justify-between border-t border-white/10 px-5 py-3.5 text-sm font-medium text-ink-300 transition-colors hover:text-white"
        >
          View all services
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}

function SampleTicket() {
  return (
    <div className="relative mx-auto max-w-sm">
      <div className="absolute -right-3 -top-3 z-10 rounded-full bg-ink-950 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-300">
        Example
      </div>
      <div className="ticket-cut overflow-hidden rounded-2xl bg-white shadow-raised ring-1 ring-ink-200">
        <div className="bg-ink-950 px-6 pb-6 pt-5 text-white">
          <div className="flex items-center justify-between text-xs text-ink-400">
            <span className="font-medium">Passport Renewals</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-brand-300">
              <LiveDot className="bg-brand-400" /> Waiting
            </span>
          </div>
          <p className="mt-5 text-xs font-medium uppercase tracking-wider text-ink-400">Your token</p>
          <p className="font-mono text-6xl font-bold tracking-tight">A-042</p>
        </div>
        <div className="border-t-2 border-dashed border-ink-200 px-6 py-5">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-ink-500">Position</p>
              <p className="tabular text-2xl font-semibold">4</p>
            </div>
            <div>
              <p className="text-xs text-ink-500">Ahead</p>
              <p className="tabular text-2xl font-semibold">3</p>
            </div>
            <div>
              <p className="text-xs text-ink-500">Est. wait</p>
              <p className="tabular text-2xl font-semibold">
                12<span className="text-sm font-medium text-ink-500"> min</span>
              </p>
            </div>
          </div>
          <div className="mt-5 flex gap-1.5" aria-hidden>
            {Array.from({ length: 8 }).map((_, i) => (
              <span
                key={i}
                className={cn('h-1.5 flex-1 rounded-full', i < 4 ? 'bg-brand-500' : i === 4 ? 'bg-signal-400' : 'bg-ink-100')}
              />
            ))}
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-xs font-medium text-brand-800">
            <MapPin className="h-3.5 w-3.5" />
            You’re within range of the counter
          </div>
        </div>
      </div>
      <div className="mx-auto -mt-1 h-3 w-[88%] rounded-b-2xl bg-white/70 shadow-card ring-1 ring-ink-200" />
      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-ink-500">
        <Ticket className="h-3.5 w-3.5" /> Updated live as the queue moves
      </div>
    </div>
  )
}
