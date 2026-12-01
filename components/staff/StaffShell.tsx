'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  BarChart3,
  Building2,
  CalendarClock,
  ChevronsUpDown,
  ExternalLink,
  Gauge,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  ShieldAlert,
  TrendingUp,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { LogoMark } from '@/components/user/Logo'
import { cn } from '@/lib/utils'

export type Portal = 'admin' | 'queue-manager'

type NavItem = { label: string; href: string; icon: React.ComponentType<{ className?: string }>; exact?: boolean }
type NavSection = { title?: string; items: NavItem[] }

const NAV: Record<Portal, NavSection[]> = {
  admin: [
    {
      items: [
        { label: 'Overview', href: '/admin', icon: LayoutDashboard, exact: true },
        { label: 'Live queue', href: '/admin/queue', icon: ListOrdered },
      ],
    },
    {
      title: 'Manage',
      items: [
        { label: 'Services', href: '/admin/services', icon: Building2 },
        { label: 'Visitors', href: '/admin/users', icon: Users },
        { label: 'Abuse & risk', href: '/admin/abuse', icon: ShieldAlert },
      ],
    },
    {
      title: 'Analytics',
      items: [
        { label: 'Dashboard', href: '/admin/analytics', icon: BarChart3, exact: true },
        { label: 'Trends', href: '/admin/analytics/trends', icon: TrendingUp },
        { label: 'Peak hours', href: '/admin/analytics/peak-hours', icon: CalendarClock },
        { label: 'Performance', href: '/admin/analytics/performance', icon: Gauge },
        { label: 'Behavior', href: '/admin/analytics/behavior', icon: Activity },
      ],
    },
  ],
  'queue-manager': [
    {
      items: [
        { label: 'Overview', href: '/queue-manager', icon: LayoutDashboard, exact: true },
        { label: 'Queue console', href: '/queue-manager/queue', icon: ListOrdered },
      ],
    },
  ],
}

const STORAGE: Record<Portal, { token: string; keys: string[]; name: string; role: string; login: string; title: string }> = {
  admin: {
    token: 'adminAccessToken',
    keys: ['adminAccessToken', 'adminRefreshToken', 'adminRole', 'adminName'],
    name: 'adminName',
    role: 'adminRole',
    login: '/admin/login',
    title: 'Admin console',
  },
  'queue-manager': {
    token: 'queueManagerAccessToken',
    keys: ['queueManagerAccessToken', 'queueManagerRefreshToken', 'queueManagerRole', 'queueManagerName'],
    name: 'queueManagerName',
    role: 'queueManagerRole',
    login: '/queue-manager/login',
    title: 'Queue manager',
  },
}

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: 'Super admin',
  ADMIN: 'Administrator',
  MODERATOR: 'Queue manager',
}

export function StaffShell({ portal, children }: { portal: Portal; children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const cfg = STORAGE[portal]
  const isLogin = pathname === cfg.login
  const [ready, setReady] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [menu, setMenu] = useState(false)
  const [who, setWho] = useState<{ name: string; role: string }>({ name: '', role: '' })

  useEffect(() => {
    if (isLogin) {
      setReady(true)
      return
    }
    const token = localStorage.getItem(cfg.token)
    if (!token) {
      router.replace(cfg.login)
      return
    }
    setWho({ name: localStorage.getItem(cfg.name) ?? 'Staff', role: localStorage.getItem(cfg.role) ?? '' })
    setReady(true)
  }, [isLogin, cfg, router])

  useEffect(() => {
    setDrawer(false)
    setMenu(false)
  }, [pathname])

  if (isLogin) return <>{children}</>

  const signOut = () => {
    cfg.keys.forEach((k) => localStorage.removeItem(k))
    toast.success('Signed out')
    router.replace(cfg.login)
  }

  const isActive = (item: NavItem) => (item.exact ? pathname === item.href : pathname.startsWith(item.href))
  const initials = (who.name || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const nav = (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label={`${cfg.title} navigation`}>
      {NAV[portal].map((section, i) => (
        <div key={i}>
          {section.title && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-500">{section.title}</p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const active = isActive(item)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      active ? 'bg-white/[0.07] text-white' : 'text-ink-400 hover:bg-white/[0.04] hover:text-ink-100'
                    )}
                  >
                    {active && <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand-400" />}
                    <item.icon className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-brand-300' : 'text-ink-500 group-hover:text-ink-300')} />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )

  const brand = (
    <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/[0.06] px-5">
      <LogoMark className="h-8 w-8 [&>rect:first-child]:fill-white/[0.08]" />
      <div className="leading-tight">
        <p className="text-sm font-semibold text-white">DQMS</p>
        <p className="text-[11px] font-medium text-ink-400">{cfg.title}</p>
      </div>
    </div>
  )

  const account = (
    <div className="relative border-t border-white/[0.06] p-3">
      <button
        onClick={() => setMenu((m) => !m)}
        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.05]"
        aria-haspopup="menu"
        aria-expanded={menu}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">{initials}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-white">{who.name || 'Staff'}</span>
          <span className="block truncate text-xs text-ink-400">{ROLE_LABEL[who.role] ?? (who.role || 'Staff')}</span>
        </span>
        <ChevronsUpDown className="h-4 w-4 text-ink-500" />
      </button>
      <AnimatePresence>
        {menu && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.12 }}
            className="absolute bottom-full left-3 right-3 mb-2 overflow-hidden rounded-xl border border-white/10 bg-ink-900 p-1 shadow-overlay"
          >
            <Link role="menuitem" href="/" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-200 hover:bg-white/[0.06]">
              <ExternalLink className="h-4 w-4 text-ink-400" /> Visitor site
            </Link>
            {portal === 'admin' ? (
              <Link role="menuitem" href="/queue-manager" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-200 hover:bg-white/[0.06]">
                <ListOrdered className="h-4 w-4 text-ink-400" /> Queue manager
              </Link>
            ) : (
              <Link role="menuitem" href="/admin" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-200 hover:bg-white/[0.06]">
                <UserRound className="h-4 w-4 text-ink-400" /> Admin console
              </Link>
            )}
            <div className="my-1 h-px bg-white/[0.06]" />
            <button role="menuitem" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-danger-200 hover:bg-danger-500/10">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )

  return (
    <div className="min-h-screen bg-ink-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col bg-ink-950 lg:flex">
        {brand}
        {nav}
        {account}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink-200 bg-white px-4 lg:hidden">
        <button onClick={() => setDrawer(true)} className="-ml-2 rounded-lg p-2 text-ink-700 hover:bg-ink-100" aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <LogoMark className="h-7 w-7" />
          <span className="text-sm font-semibold text-ink-950">{cfg.title}</span>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">{initials}</span>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink-950/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-ink-950"
            >
              <button onClick={() => setDrawer(false)} className="absolute right-3 top-4 rounded-lg p-1.5 text-ink-400 hover:bg-white/10 hover:text-white" aria-label="Close navigation">
                <X className="h-5 w-5" />
              </button>
              {brand}
              {nav}
              {account}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="lg:pl-[248px]">
        {ready ? children : <div className="p-8"><div className="skeleton h-8 w-48" /><div className="skeleton mt-6 h-64 w-full rounded-2xl" /></div>}
      </main>
    </div>
  )
}
