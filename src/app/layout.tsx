import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import { Syne, DM_Sans } from 'next/font/google'
import Link from 'next/link'
import Header from '@/components/Header'
import BottomNav from '@/components/BottomNav'
import PWARegistration from '@/components/PWARegistration'
import SidebarSortBar from '@/components/SidebarSortBar'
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

const NAV_ITEMS = [
  { href: '/',         icon: '🏠', label: 'Home' },
  { href: '/?sort=popular', icon: '🔥', label: 'Trending' },
  { href: '/submit',   icon: '➕', label: 'Post Deal' },
  { href: '/profile',  icon: '🔖', label: 'Saved' },
  { href: '/admin',    icon: '⚙️', label: 'Admin' },
]

const CATEGORIES_SIDEBAR = [
  { slug: 'electronics', name: 'Electronics',  icon: '📱' },
  { slug: 'fashion',     name: 'Fashion',       icon: '👗' },
  { slug: 'kitchen',     name: 'Kitchen',       icon: '🍳' },
  { slug: 'home',        name: 'Home',          icon: '🏠' },
  { slug: 'beauty',      name: 'Beauty',        icon: '💄' },
  { slug: 'sports',      name: 'Sports',        icon: '⚽' },
  { slug: 'books',       name: 'Books',         icon: '📚' },
  { slug: 'grocery',     name: 'Grocery',       icon: '🛒' },
]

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
              <nav className="sidebar-nav" aria-label="Main navigation">
                {NAV_ITEMS.map(item => (
                  <Link key={item.href} href={item.href} className="sidebar-item">
                    <span className="sidebar-icon">{item.icon}</span>
                    {item.label}
                  </Link>
                ))}

                <div className="sidebar-divider" />
                <Suspense fallback={null}>
                  <SidebarSortBar />
                </Suspense>

                <div className="sidebar-divider" />
                <div className="sidebar-section-label">Categories</div>

                {CATEGORIES_SIDEBAR.map(cat => (
                  <Link key={cat.slug} href={`/?cat=${cat.slug}`} className="sidebar-item">
                    <span className="sidebar-icon">{cat.icon}</span>
                    {cat.name}
                  </Link>
                ))}

                <div className="sidebar-divider" />
                <a href="https://t.me/indiadealsdrop" target="_blank" rel="noopener noreferrer" className="sidebar-tg-cta">
                  <p>✈️ Join Telegram</p>
                  <p>Instant deal alerts</p>
                </a>
              </nav>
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