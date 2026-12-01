import Link from 'next/link'
import { Logo } from './Logo'

export default function SiteFooter() {
  const year = new Date().getFullYear()
  return (
    <footer className="no-print border-t border-ink-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-ink-500">
              Join a queue from anywhere, follow your live position, and get called when it’s your turn — no
              crowded waiting rooms.
            </p>
          </div>
          <FooterCol
            title="For visitors"
            links={[
              { label: 'Browse services', href: '/services' },
              { label: 'My tokens', href: '/profile' },
              { label: 'Activity', href: '/notifications' },
            ]}
          />
          <FooterCol
            title="For organizations"
            links={[
              { label: 'Admin console', href: '/admin/login' },
              { label: 'Queue manager', href: '/queue-manager/login' },
            ]}
          />
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-ink-100 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} DQMS · Digital Queue Management System</p>
          <p>
            Designed &amp; engineered by <span className="font-semibold text-ink-700">Hamza Kamran</span>
          </p>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-400">{title}</h3>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-sm text-ink-600 transition-colors hover:text-ink-950">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
