import type { Metadata, Viewport } from 'next'
import { Syne, DM_Sans } from 'next/font/google'
import Header from '@/components/Header'
import BottomNav from '@/components/BottomNav'
import PWARegistration from '@/components/PWARegistration'
import SidebarNav from '@/components/SidebarNav'
import './globals.css'

const syne = Syne({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-syne',
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-dm',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'India Deals Drop — Best Deals Every Day',
    template: '%s | India Deals Drop',
  },
  description: 'Best daily deals from Amazon, Flipkart, Myntra, Meesho & more. Updated every 20 minutes by AI agents.',
  keywords: ['amazon deals', 'flipkart deals', 'myntra deals', 'india deals', 'online shopping deals', 'discount offers india'],
  openGraph: {
    type: 'website',
    siteName: 'India Deals Drop',
    title: 'India Deals Drop — Best Deals Every Day',
    description: 'Best daily deals from Amazon, Flipkart, Myntra & more',
    url: 'https://indiadealsdrop.com',
  },
  twitter: {
    card: 'summary',
    title: 'India Deals Drop',
    description: 'Best daily deals from Amazon, Flipkart, Myntra & more',
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'DealsDrop',
  },
}

export const viewport: Viewport = {
  themeColor: '#E8521A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${syne.variable} ${dmSans.variable}`}>
      <body>
        <PWARegistration />
        <Header />
        <div className="page-shell">
          <div className="feed-layout">
            {/* ── DESKTOP SIDEBAR ── */}
            <aside className="sidebar">
              <SidebarNav />
            </aside>

            {/* ── MAIN CONTENT ── */}
            <main>{children}</main>
          </div>
        </div>

        <BottomNav />
        <div className="bottom-pad" />
      </body>
    </html>
  )
}