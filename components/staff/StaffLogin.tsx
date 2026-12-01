'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LogoMark } from '@/components/user/Logo'
import { cn } from '@/lib/utils'

export function StaffLogin({
  portal,
  onSubmit,
  loading,
  error,
  showRemember,
}: {
  portal: 'admin' | 'queue-manager'
  onSubmit: (v: { email: string; password: string; remember: boolean }) => void
  loading: boolean
  error?: string | null
  showRemember?: boolean
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [show, setShow] = useState(false)
  const [touched, setTouched] = useState(false)

  const emailErr = touched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a valid work email' : null
  const passErr = touched && password.length < 6 ? 'Password must be at least 6 characters' : null

  const copy =
    portal === 'admin'
      ? {
          title: 'Admin console',
          heading: 'Sign in to manage your queues',
          points: ['Configure services and counters', 'Monitor every live queue', 'Analytics, visitors and risk signals'],
          other: { href: '/queue-manager/login', label: 'Queue manager sign-in' },
        }
      : {
          title: 'Queue manager',
          heading: 'Run the counter, call the next visitor',
          points: ['Call, serve and complete tokens', 'See who’s waiting in real time', 'Notify visitors instantly'],
          other: { href: '/admin/login', label: 'Admin sign-in' },
        }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="bg-dot-grid absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_0%_100%,rgb(23_164_135/0.25),transparent_70%)]" />
        <div className="relative flex items-center gap-3">
          <LogoMark className="h-10 w-10 [&>rect:first-child]:fill-white/10" />
          <div>
            <p className="font-semibold">DQMS</p>
            <p className="text-xs text-ink-400">{copy.title}</p>
          </div>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight text-white">{copy.heading}</h2>
          <ul className="mt-8 space-y-3">
            {copy.points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-ink-300">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-500/15 text-brand-300">
                  <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M2.5 6.5l2.2 2L9.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-ink-500">
          <ShieldCheck className="h-4 w-4" /> Staff access only · Sessions are signed with JWT
        </p>
      </div>

      {/* Form */}
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/" className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-ink-500 hover:text-ink-900">
          <ArrowLeft className="h-4 w-4" /> Visitor site
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <LogoMark className="mb-6 h-10 w-10 lg:hidden" />
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 text-sm text-ink-500">{copy.title} · use your staff credentials</p>

          <form
            className="mt-8 space-y-5"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              setTouched(true)
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) return
              onSubmit({ email: email.trim(), password, remember })
            }}
          >
            <div>
              <label htmlFor="staff-email" className="mb-1.5 block text-sm font-medium text-ink-800">
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  id="staff-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@organization.com"
                  aria-invalid={!!emailErr}
                  className={cn(
                    'h-11 w-full rounded-lg border bg-white pl-10 pr-3 text-[15px] shadow-xs outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15',
                    emailErr ? 'border-danger-500' : 'border-ink-200 hover:border-ink-300'
                  )}
                />
              </div>
              {emailErr && <p className="mt-1.5 text-xs text-danger-600">{emailErr}</p>}
            </div>

            <div>
              <label htmlFor="staff-password" className="mb-1.5 block text-sm font-medium text-ink-800">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  id="staff-password"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  aria-invalid={!!passErr}
                  className={cn(
                    'h-11 w-full rounded-lg border bg-white pl-10 pr-11 text-[15px] shadow-xs outline-none transition placeholder:text-ink-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15',
                    passErr ? 'border-danger-500' : 'border-ink-200 hover:border-ink-300'
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                  aria-label={show ? 'Hide password' : 'Show password'}
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {passErr && <p className="mt-1.5 text-xs text-danger-600">{passErr}</p>}
            </div>

            {showRemember && (
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-ink-300 text-brand-600 accent-brand-600"
                />
                Keep me signed in on this device
              </label>
            )}

            {error && (
              <div role="alert" className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" block loading={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-8 text-center text-sm text-ink-500">
            Looking for something else?{' '}
            <Link href={copy.other.href} className="font-medium text-brand-700 hover:text-brand-800">
              {copy.other.label}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
