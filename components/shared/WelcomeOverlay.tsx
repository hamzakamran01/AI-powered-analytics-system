'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Copy, Database, Lock, Radio, ShieldCheck, Workflow } from 'lucide-react'
import { LogoMark } from '@/components/user/Logo'

const CREDENTIALS = [
  { portal: 'Admin console', path: '/admin/login', email: 'testingadmin@gmail.com', password: 'abc123' },
  { portal: 'Queue manager', path: '/queue-manager/login', email: 'testingadmin@gmail.com', password: 'abc123' },
]

export default function WelcomeOverlay() {
  const [show, setShow] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    try {
      if (!localStorage.getItem('dqms_visited')) setShow(true)
    } catch {
      /* storage unavailable */
    }
  }, [])

  useEffect(() => {
    if (!show) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [show])

  const close = () => {
    try {
      localStorage.setItem('dqms_visited', 'true')
    } catch {}
    setShow(false)
  }

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(key)
      setTimeout(() => setCopied(null), 1400)
    } catch {}
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] overflow-y-auto bg-ink-950/85"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-title"
        >
          <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-overlay"
            >
              {/* Header */}
              <div className="relative overflow-hidden bg-ink-950 px-6 py-8 text-white sm:px-10 sm:py-10">
                <div className="bg-dot-grid absolute inset-0 opacity-70" />
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_90%_at_100%_0%,rgb(23_164_135/0.32),transparent_70%)]" />
                <div className="relative">
                  <div className="flex items-center gap-3">
                    <LogoMark className="h-10 w-10 [&>rect:first-child]:fill-white/10" />
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-ink-300">
                      Portfolio showcase
                    </span>
                  </div>
                  <h1 id="welcome-title" className="mt-6 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                    Digital Queue Management System
                  </h1>
                  <p className="mt-3 max-w-xl text-ink-300">
                    A production-style queuing platform with visitor, queue manager and admin experiences. Sample data is
                    loaded so every panel can be explored end-to-end.
                  </p>
                </div>
              </div>

              <div className="grid gap-8 px-6 py-8 sm:px-10 md:grid-cols-[1fr_1.15fr]">
                {/* Architecture */}
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Architecture</h2>
                  <ul className="mt-4 space-y-4">
                    {[
                      { icon: Radio, label: 'Real-time sync', desc: 'WebSockets + Redis pub/sub' },
                      { icon: Workflow, label: 'Background jobs', desc: 'Bull queue processing' },
                      { icon: ShieldCheck, label: 'Security', desc: 'JWT, OTP, rate limiting, Helmet' },
                      { icon: Database, label: 'Data layer', desc: 'PostgreSQL + Prisma, Redis cache' },
                    ].map((f) => (
                      <li key={f.label} className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                          <f.icon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-ink-900">{f.label}</p>
                          <p className="text-sm text-ink-500">{f.desc}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Credentials */}
                <div>
                  <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
                    <Lock className="h-3.5 w-3.5" /> Demo credentials
                  </h2>
                  <div className="mt-4 space-y-3">
                    {CREDENTIALS.map((c) => (
                      <div key={c.portal} className="rounded-xl border border-ink-200 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-ink-900">{c.portal}</p>
                          <a href={c.path} onClick={close} className="font-mono text-xs text-brand-700 hover:underline">
                            {c.path}
                          </a>
                        </div>
                        <dl className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 text-sm">
                          {(['email', 'password'] as const).map((field) => {
                            const key = `${c.portal}-${field}`
                            return (
                              <div key={field} className="contents">
                                <dt className="text-xs text-ink-500 capitalize">{field}</dt>
                                <dd className="truncate rounded-md bg-ink-50 px-2 py-1 font-mono text-[13px] text-ink-800">{c[field]}</dd>
                                <button
                                  onClick={() => copy(c[field], key)}
                                  className="rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                                  aria-label={`Copy ${c.portal} ${field}`}
                                >
                                  {copied === key ? <Check className="h-3.5 w-3.5 text-brand-600" /> : <Copy className="h-3.5 w-3.5" />}
                                </button>
                              </div>
                            )
                          })}
                        </dl>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse items-center justify-between gap-4 border-t border-ink-100 bg-ink-50/60 px-6 py-5 sm:flex-row sm:px-10">
                <p className="text-sm text-ink-500">
                  Designed &amp; engineered by <span className="font-semibold text-ink-900">Hamza Kamran</span>
                </p>
                <button
                  onClick={close}
                  autoFocus
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-800 sm:w-auto"
                >
                  Explore the app
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
