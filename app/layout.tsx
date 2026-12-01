export const dynamic = 'force-dynamic'
import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/shared/Providers'
import { Toaster } from 'sonner'
import WelcomeOverlay from '@/components/shared/WelcomeOverlay'
import DeveloperBadge from '@/components/shared/DeveloperBadge'

const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })
const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['500', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'DQMS — Digital Queue Management',
    template: '%s · DQMS',
  },
  description:
    'Join a queue from your phone, track your live position, and get called when it is your turn.',
}

export const viewport: Viewport = {
  themeColor: '#0A0E16',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans">
        <Providers>
          <WelcomeOverlay />
          {children}
          <DeveloperBadge />
          <Toaster
            position="top-center"
            toastOptions={{
              classNames: {
                toast:
                  'rounded-xl border border-ink-200 bg-white text-ink-900 shadow-raised font-sans',
                description: 'text-ink-500',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
