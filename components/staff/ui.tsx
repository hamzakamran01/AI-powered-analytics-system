'use client'

import * as React from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/* Page scaffolding                                                     */
/* ------------------------------------------------------------------ */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  children,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  eyebrow?: React.ReactNode
  actions?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="border-b border-ink-200 bg-white">
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            {eyebrow && <div className="mb-1 text-xs font-semibold text-brand-700">{eyebrow}</div>}
            <h1 className="text-2xl font-semibold tracking-tight text-ink-950 sm:text-[28px]">{title}</h1>
            {description && <p className="mt-1 max-w-2xl text-sm text-ink-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
      </div>
    </div>
  )
}

export function PageBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-8', className)}>{children}</div>
}

/* ------------------------------------------------------------------ */
/* KPI                                                                  */
/* ------------------------------------------------------------------ */
export function Kpi({
  label,
  value,
  unit,
  delta,
  deltaLabel,
  invert,
  icon,
  hint,
  loading,
  accent,
}: {
  label: string
  value: React.ReactNode
  unit?: string
  /** percent change; positive = up */
  delta?: number | null
  deltaLabel?: string
  /** when true, "down" is good (e.g. wait time) */
  invert?: boolean
  icon?: React.ReactNode
  hint?: React.ReactNode
  loading?: boolean
  accent?: 'brand' | 'signal' | 'danger' | 'info'
}) {
  const hasDelta = delta != null && Number.isFinite(delta)
  const up = (delta ?? 0) > 0.05
  const down = (delta ?? 0) < -0.05
  const good = invert ? down : up
  const bad = invert ? up : down
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-200/80 bg-white p-5 shadow-card">
      {accent && (
        <span
          className={cn(
            'absolute inset-x-0 top-0 h-0.5',
            accent === 'brand' && 'bg-brand-500',
            accent === 'signal' && 'bg-signal-400',
            accent === 'danger' && 'bg-danger-500',
            accent === 'info' && 'bg-info-500'
          )}
        />
      )}
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-ink-500">{label}</p>
        {icon && (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-500 [&_svg]:h-4 [&_svg]:w-4">{icon}</span>
        )}
      </div>
      {loading ? (
        <div className="skeleton mt-2 h-8 w-24" />
      ) : (
        <p className="mt-1.5 flex items-baseline gap-1">
          <span className="tabular text-[28px] font-semibold leading-tight tracking-tight text-ink-950">{value}</span>
          {unit && <span className="text-sm font-medium text-ink-500">{unit}</span>}
        </p>
      )}
      {(hasDelta || hint) && (
        <div className="mt-2 flex items-center gap-2 text-xs">
          {hasDelta && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold',
                good && 'bg-brand-50 text-brand-700',
                bad && 'bg-danger-50 text-danger-700',
                !good && !bad && 'bg-ink-100 text-ink-600'
              )}
            >
              {up ? <ArrowUpRight className="h-3 w-3" /> : down ? <ArrowDownRight className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
              {Math.abs(delta!).toFixed(1)}%
            </span>
          )}
          {(deltaLabel || hint) && <span className="text-ink-500">{deltaLabel ?? hint}</span>}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Panels                                                               */
/* ------------------------------------------------------------------ */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  flush,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
  /** no body padding (tables) */
  flush?: boolean
}) {
  return (
    <section className={cn('overflow-hidden rounded-2xl border border-ink-200/80 bg-white shadow-card', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold text-ink-950">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn(!flush && 'p-5', bodyClassName)}>{children}</div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Tables                                                               */
/* ------------------------------------------------------------------ */
export const tableCls = {
  wrap: 'overflow-x-auto',
  table: 'w-full min-w-[640px] text-left text-sm',
  thead: 'border-b border-ink-100 bg-ink-50/70',
  th: 'whitespace-nowrap px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-500',
  tr: 'border-b border-ink-100 last:border-0 transition-colors hover:bg-ink-50/60',
  td: 'px-5 py-3 align-middle text-ink-700',
}

/* ------------------------------------------------------------------ */
/* Controls                                                             */
/* ------------------------------------------------------------------ */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = 'md',
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: React.ReactNode; count?: number }[]
  className?: string
  size?: 'sm' | 'md'
}) {
  return (
    <div className={cn('scrollbar-none inline-flex max-w-full overflow-x-auto rounded-lg bg-ink-100 p-0.5', className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'whitespace-nowrap rounded-md font-medium transition-colors',
            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            value === o.value ? 'bg-white text-ink-950 shadow-xs' : 'text-ink-500 hover:text-ink-900'
          )}
        >
          {o.label}
          {o.count != null && <span className="tabular ml-1.5 text-xs text-ink-400">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search',
  className,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <circle cx="9" cy="9" r="6" />
        <path d="M14 14l3.5 3.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-lg border border-ink-200 bg-white pl-9 pr-3 text-sm shadow-xs outline-none placeholder:text-ink-400 hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
      />
    </div>
  )
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cn('relative', className)}>
      <select
        {...props}
        className="h-9 w-full appearance-none rounded-lg border border-ink-200 bg-white pl-3 pr-8 text-sm font-medium text-ink-700 shadow-xs outline-none hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
      >
        {children}
      </select>
      <svg className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
      </svg>
    </div>
  )
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string
  hint?: React.ReactNode
  error?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-ink-800">{label}</label>
      {children}
      {error ? <p className="mt-1.5 text-xs text-danger-600">{error}</p> : hint ? <p className="mt-1.5 text-xs text-ink-500">{hint}</p> : null}
    </div>
  )
}

export const inputCls =
  'h-10 w-full rounded-lg border border-ink-200 bg-white px-3 text-sm text-ink-950 shadow-xs outline-none transition placeholder:text-ink-400 hover:border-ink-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 disabled:bg-ink-50'

/* ------------------------------------------------------------------ */
/* Misc                                                                 */
/* ------------------------------------------------------------------ */
export function Avatar({ name, className }: { name?: string | null; className?: string }) {
  const text = (name || '?').trim()
  const initials = text.includes('@')
    ? text[0].toUpperCase()
    : text
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
  // stable hue from string
  let h = 0
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360
  return (
    <span
      className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white', className)}
      style={{ background: `hsl(${h} 35% 38%)` }}
      aria-hidden
    >
      {initials}
    </span>
  )
}

export function Meter({ value, max = 100, tone = 'brand' }: { value: number; max?: number; tone?: 'brand' | 'signal' | 'danger' | 'info' }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100))
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-700',
          tone === 'brand' && 'bg-brand-500',
          tone === 'signal' && 'bg-signal-400',
          tone === 'danger' && 'bg-danger-500',
          tone === 'info' && 'bg-info-500'
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
