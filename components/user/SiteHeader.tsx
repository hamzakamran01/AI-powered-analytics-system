'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Activity, ChevronDown, LogOut, Menu, Ticket, X, LayoutGrid, Home, UserRound } from 'lucide-react'
import { Logo } from './Logo'
import { Button } from '@/components/ui/button'
import { useActiveTokens, useAuth } from '@/hooks/useQueueData'
import { cn } from '@/lib/utils'
import { statusMeta } from '@/lib/queue'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

const NAV = [
  { name: 'Home', href: '/', icon: Home, auth: false },
  { name: 'Services', href: '/services', icon: LayoutGrid, auth: false },
  { name: 'My tokens', href: '/profile', icon: Ticket, auth: true },
  { name: 'Activity', href: '/notifications', icon: Activity, auth: true },
]

export default function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { isAuthenticated, user, logout, hydrated } = useAuth()
  const { active } = useActiveTokens()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const onDark = pathname === '/' && !scrolled

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))
  const nav = NAV.filter((n) => !n.auth || isAuthenticated)
  const primaryToken = active.find((t) => t.status === 'CALLED') ?? active[0]
  const called = primaryToken?.status === 'CALLED'

  const handleLogout = () => {
    logout()
    queryClient.removeQueries({ queryKey: ['my-tokens'] })
    toast.success('Signed out')
    router.push('/')
  }

  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase()

  return (
    <header
      className={cn(
        'no-print sticky top-0 z-40 transition-[background-color,border-color,box-shadow] duration-200',
        onDark
          ? 'border-b border-transparent bg-ink-950'
          : 'border-b border-ink-200/80 bg-white/[0.97] shadow-xs'
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-900 focus:shadow-raised"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="rounded-lg" aria-label="DQMS home">
            <Logo inverse={onDark} />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {nav.map((item) => {
              const active = isActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    onDark
                      ? active
                        ? 'text-white'
                        : 'text-ink-300 hover:text-white'
                      : active
                        ? 'text-ink-950'
                        : 'text-ink-500 hover:text-ink-900'
                  )}
                >
                  {item.name}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className={cn('absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full', onDark ? 'bg-brand-400' : 'bg-brand-600')}
                    />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Live token chip */}
          {primaryToken && !pathname.startsWith('/token/') && (
            <Link
              href={`/token/${primaryToken.id}`}
              className={cn(
                'hidden items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-sm font-medium transition-colors sm:inline-flex',
                called
                  ? 'animate-signal-pulse border-signal-300 bg-signal-50 text-signal-900'
                  : onDark
                    ? 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                    : 'border-ink-200 bg-white text-ink-800 hover:border-ink-300'
              )}
            >
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 font-mono text-xs font-bold',
                  called ? 'bg-signal-500 text-ink-950' : 'bg-brand-600 text-white'
                )}
              >
                {primaryToken.tokenNumber}
              </span>
              {called ? 'Your turn' : statusMeta(primaryToken.status).label}
            </Link>
          )}

          {hydrated && !isAuthenticated && (
            <Button asChild size="sm" variant={onDark ? 'inverse' : 'primary'} className="hidden sm:inline-flex">
              <Link href="/services">
                <Ticket className="h-4 w-4" />
                Get a token
              </Link>
            </Button>
          )}

          {isAuthenticated && (
            <div className="relative hidden md:block" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className={cn(
                  'flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors',
                  onDark ? 'hover:bg-white/10' : 'hover:bg-ink-100'
                )}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                  {initial}
                </span>
                <ChevronDown className={cn('h-4 w-4 transition-transform', onDark ? 'text-ink-300' : 'text-ink-500', menuOpen && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-xl border border-ink-200 bg-white p-1 shadow-overlay"
                  >
                    <div className="px-3 py-2.5">
                      <p className="text-xs font-medium text-ink-500">Signed in as</p>
                      <p className="truncate text-sm font-semibold text-ink-900">{user?.email || 'Guest'}</p>
                    </div>
                    <div className="my-1 h-px bg-ink-100" />
                    <MenuLink href="/profile" icon={<Ticket />} label="My tokens" />
                    <MenuLink href="/notifications" icon={<Activity />} label="Activity" />
                    <div className="my-1 h-px bg-ink-100" />
                    <button
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger-600 hover:bg-danger-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className={cn('rounded-lg p-2 md:hidden', onDark ? 'text-white hover:bg-white/10' : 'text-ink-700 hover:bg-ink-100')}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-ink-200 bg-white md:hidden"
          >
            <div className="space-y-1 px-4 py-3">
              {nav.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium',
                      active ? 'bg-brand-50 text-brand-800' : 'text-ink-700 hover:bg-ink-50'
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {item.name}
                  </Link>
                )
              })}
              {primaryToken && (
                <Link
                  href={`/token/${primaryToken.id}`}
                  className="flex items-center justify-between rounded-lg border border-ink-200 px-3 py-2.5"
                >
                  <span className="text-sm font-medium text-ink-700">Live token</span>
                  <span className="font-mono text-sm font-bold text-brand-700">{primaryToken.tokenNumber}</span>
                </Link>
              )}
              <div className="pt-2">
                {isAuthenticated ? (
                  <div className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2.5">
                    <span className="flex min-w-0 items-center gap-2 text-sm text-ink-700">
                      <UserRound className="h-4 w-4 shrink-0" />
                      <span className="truncate">{user?.email}</span>
                    </span>
                    <Button size="sm" variant="danger-ghost" onClick={handleLogout}>
                      Sign out
                    </Button>
                  </div>
                ) : (
                  <Button asChild block size="lg">
                    <Link href="/services">
                      <Ticket className="h-4 w-4" />
                      Get a token
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

function MenuLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      role="menuitem"
      href={href}
      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50 hover:text-ink-950 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-ink-400"
    >
      {icon}
      {label}
    </Link>
  )
}
