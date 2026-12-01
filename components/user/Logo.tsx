import { cn } from '@/lib/utils'

/** DQMS mark: three queue lanes advancing toward a signal dot. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('h-8 w-8', className)} aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-ink-950" />
      <rect x="7" y="9" width="12" height="3" rx="1.5" className="fill-brand-400" />
      <rect x="7" y="14.5" width="15" height="3" rx="1.5" className="fill-brand-400" opacity=".7" />
      <rect x="7" y="20" width="9" height="3" rx="1.5" className="fill-brand-400" opacity=".45" />
      <circle cx="24.5" cy="10.5" r="2.5" className="fill-signal-400" />
    </svg>
  )
}

export function Logo({ inverse, className }: { inverse?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={inverse ? '[&>rect:first-child]:fill-white/10' : undefined} />
      <span className="flex flex-col leading-none">
        <span className={cn('text-[15px] font-bold tracking-tight', inverse ? 'text-white' : 'text-ink-950')}>DQMS</span>
        <span className={cn('mt-0.5 text-[10.5px] font-medium tracking-wide', inverse ? 'text-ink-400' : 'text-ink-500')}>
          Digital Queue
        </span>
      </span>
    </span>
  )
}
