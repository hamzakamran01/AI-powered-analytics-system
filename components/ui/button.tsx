'use client'

import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:translate-y-px [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-600 text-white shadow-xs hover:bg-brand-700 [box-shadow:inset_0_1px_0_rgb(255_255_255/0.12),0_1px_2px_rgb(10_14_22/0.1)]',
        secondary:
          'border border-ink-200 bg-white text-ink-800 shadow-xs hover:border-ink-300 hover:bg-ink-50',
        ghost: 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
        subtle: 'bg-brand-50 text-brand-800 hover:bg-brand-100',
        danger: 'bg-danger-600 text-white shadow-xs hover:bg-danger-700',
        'danger-ghost': 'text-danger-600 hover:bg-danger-50',
        signal: 'bg-signal-500 text-ink-950 shadow-xs hover:bg-signal-400',
        inverse: 'bg-white text-ink-950 shadow-xs hover:bg-ink-100',
        'inverse-ghost': 'border border-white/15 text-white hover:border-white/25 hover:bg-white/10',
        link: 'h-auto px-0 text-brand-700 underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 rounded-md px-3 text-[13px]',
        md: 'h-10 rounded-lg px-4 text-sm',
        lg: 'h-12 rounded-xl px-5 text-[15px]',
        xl: 'h-14 rounded-xl px-6 text-base',
        icon: 'h-10 w-10 rounded-lg',
        'icon-sm': 'h-8 w-8 rounded-md',
      },
      block: { true: 'w-full' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, block, asChild, loading, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    if (asChild) {
      return (
        <Comp ref={ref} className={cn(buttonVariants({ variant, size, block }), className)} {...props}>
          {children}
        </Comp>
      )
    }
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, block }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'

export { buttonVariants }
