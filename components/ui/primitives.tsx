'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { statusMeta, type Tone } from '@/lib/queue'

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-ink-200/80 bg-white shadow-card', className)} {...props} />
}

export function CardHeader({
  title,
  description,
  action,
  className,
  icon,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
  icon?: React.ReactNode
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-600 [&_svg]:h-4 [&_svg]:w-4">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink-950">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */
const toneClasses: Record<Tone, { badge: string; dot: string }> = {
  brand: { badge: 'bg-brand-50 text-brand-800 ring-brand-600/20', dot: 'bg-brand-500' },
  signal: { badge: 'bg-signal-50 text-signal-800 ring-signal-500/30', dot: 'bg-signal-500' },
  info: { badge: 'bg-info-50 text-info-700 ring-info-600/20', dot: 'bg-info-500' },
  neutral: { badge: 'bg-ink-100 text-ink-700 ring-ink-500/15', dot: 'bg-ink-400' },
  danger: { badge: 'bg-danger-50 text-danger-700 ring-danger-600/20', dot: 'bg-danger-500' },
}

export function Badge({
  tone = 'neutral',
  dot,
  pulse,
  className,
  children,
}: {
  tone?: Tone
  dot?: boolean
  pulse?: boolean
  className?: string
  children: React.ReactNode
}) {
  const t = toneClasses[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
        t.badge,
        className
      )}
    >
      {dot && <LiveDot className={t.dot} pulse={pulse} />}
      {children}
    </span>
  )
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = statusMeta(status)
  return (
    <Badge tone={meta.tone} dot pulse={meta.live} className={className}>
      {meta.label}
    </Badge>
  )
}

export function LiveDot({ className, pulse = true }: { className?: string; pulse?: boolean }) {
  return (
    <span className="relative inline-flex h-1.5 w-1.5" aria-hidden>
      {pulse && <span className={cn('absolute inline-flex h-full w-full rounded-full opacity-60 animate-live-ping', className)} />}
      <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', className)} />
    </span>
  )
}

export function LiveIndicator({ live, label }: { live: boolean; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500" role="status">
      <LiveDot className={live ? 'bg-brand-500' : 'bg-ink-300'} pulse={live} />
      {label ?? (live ? 'Live' : 'Reconnecting…')}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Form controls                                                       */
/* ------------------------------------------------------------------ */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ className, invalid, ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        'h-11 w-full rounded-lg border bg-white px-3.5 text-[15px] text-ink-950 shadow-xs outline-none transition-[border-color,box-shadow] placeholder:text-ink-400',
        'focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15',
        invalid ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/15' : 'border-ink-200 hover:border-ink-300',
        'disabled:cursor-not-allowed disabled:bg-ink-50 disabled:text-ink-400',
        className
      )}
      {...props}
    />
  )
)
Input.displayName = 'Input'

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('mb-1.5 block text-sm font-medium text-ink-800', className)} {...props} />
}

/** Six-box one-time-code input with paste, arrow-key and backspace support. */
export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled,
  invalid,
  autoFocus,
  onComplete,
}: {
  value: string
  onChange: (v: string) => void
  length?: number
  disabled?: boolean
  invalid?: boolean
  autoFocus?: boolean
  onComplete?: (v: string) => void
}) {
  const refs = React.useRef<Array<HTMLInputElement | null>>([])
  const digits = Array.from({ length }, (_, i) => value[i] ?? '')

  React.useEffect(() => {
    if (autoFocus) refs.current[0]?.focus()
  }, [autoFocus])

  const setAt = (index: number, char: string) => {
    const next = digits.slice()
    next[index] = char
    const joined = next.join('').slice(0, length)
    onChange(joined)
    if (joined.length === length) onComplete?.(joined)
  }

  return (
    <div className="flex justify-between gap-2" role="group" aria-label="Verification code">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${i + 1}`}
          maxLength={1}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '')
            if (!v) return
            if (v.length > 1) {
              // Autofill / paste into a single box
              const filled = (value.slice(0, i) + v).slice(0, length)
              onChange(filled)
              refs.current[Math.min(filled.length, length - 1)]?.focus()
              if (filled.length === length) onComplete?.(filled)
              return
            }
            setAt(i, v)
            if (i < length - 1) refs.current[i + 1]?.focus()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace') {
              e.preventDefault()
              if (digits[i]) {
                onChange(value.slice(0, i) + value.slice(i + 1))
              } else if (i > 0) {
                onChange(value.slice(0, i - 1) + value.slice(i))
                refs.current[i - 1]?.focus()
              }
            } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus()
            else if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus()
          }}
          onPaste={(e) => {
            e.preventDefault()
            const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
            if (!pasted) return
            onChange(pasted)
            refs.current[Math.min(pasted.length, length - 1)]?.focus()
            if (pasted.length === length) onComplete?.(pasted)
          }}
          onFocus={(e) => e.target.select()}
          className={cn(
            'h-12 w-full min-w-0 rounded-lg border bg-white text-center font-mono text-xl font-bold text-ink-950 shadow-xs outline-none transition-[border-color,box-shadow] sm:h-14 sm:text-2xl',
            'focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15',
            invalid ? 'border-danger-500' : d ? 'border-ink-300' : 'border-ink-200',
            'disabled:bg-ink-50'
          )}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-ink-200 bg-white text-ink-400 shadow-xs [&_svg]:h-5 [&_svg]:w-5">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-ink-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Callout({
  tone = 'neutral',
  icon,
  title,
  children,
  className,
}: {
  tone?: Tone
  icon?: React.ReactNode
  title?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  const styles: Record<Tone, string> = {
    brand: 'border-brand-200 bg-brand-50 text-brand-900 [&_.callout-icon]:text-brand-600',
    signal: 'border-signal-200 bg-signal-50 text-signal-900 [&_.callout-icon]:text-signal-600',
    info: 'border-info-200 bg-info-50 text-info-700 [&_.callout-icon]:text-info-600',
    neutral: 'border-ink-200 bg-ink-50 text-ink-800 [&_.callout-icon]:text-ink-500',
    danger: 'border-danger-200 bg-danger-50 text-danger-700 [&_.callout-icon]:text-danger-600',
  }
  return (
    <div className={cn('flex gap-3 rounded-xl border p-4 text-sm', styles[tone], className)} role={tone === 'danger' ? 'alert' : undefined}>
      {icon && <div className="callout-icon mt-px shrink-0 [&_svg]:h-[18px] [&_svg]:w-[18px]">{icon}</div>}
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'mt-1', 'opacity-90')}>{children}</div>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Metric                                                              */
/* ------------------------------------------------------------------ */
export function Metric({
  label,
  value,
  unit,
  hint,
  icon,
  className,
}: {
  label: string
  value: React.ReactNode
  unit?: string
  hint?: React.ReactNode
  icon?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex items-center gap-1.5 text-xs font-medium text-ink-500 [&_svg]:h-3.5 [&_svg]:w-3.5">
        {icon}
        {label}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="tabular text-2xl font-semibold tracking-tight text-ink-950">{value}</span>
        {unit && <span className="text-sm font-medium text-ink-500">{unit}</span>}
      </div>
      {hint && <div className="mt-0.5 text-xs text-ink-500">{hint}</div>}
    </div>
  )
}
