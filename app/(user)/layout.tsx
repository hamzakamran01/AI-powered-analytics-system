import SiteHeader from '@/components/user/SiteHeader'
import SiteFooter from '@/components/user/SiteFooter'
import ActiveTokenBar from '@/components/user/ActiveTokenBar'

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-ink-50/60">
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <ActiveTokenBar />
    </div>
  )
}
