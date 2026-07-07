'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { isCurrentUserAdmin } from '@/lib/supabase'
import SidebarSortBar from './SidebarSortBar'
import { Suspense } from 'react'

const NAV_ITEMS = [
  { href: '/',              label: 'Home',      dot: '#6b7280' },
  { href: '/?sort=popular', label: 'Trending',  dot: '#E8521A' },
  { href: '/submit',        label: 'Post Deal', dot: '#16a34a' },
  { href: '/profile',       label: 'Saved',     dot: '#3b82f6' },
  { href: '/admin',         label: 'Admin',     dot: '#9ca3af', adminOnly: true },
]

const CATEGORIES_SIDEBAR = [
  { slug: 'electronics', name: 'Electronics', color: '#3b82f6' },
  { slug: 'fashion',     name: 'Fashion',     color: '#ec4899' },
  { slug: 'kitchen',     name: 'Kitchen',     color: '#f59e0b' },
  { slug: 'home',        name: 'Home',        color: '#10b981' },
  { slug: 'beauty',      name: 'Beauty',      color: '#8b5cf6' },
  { slug: 'sports',      name: 'Sports',      color: '#f97316' },
  { slug: 'books',       name: 'Books',       color: '#6366f1' },
  { slug: 'grocery',     name: 'Grocery',     color: '#22c55e' },
]

export default function SidebarNav() {
  const pathname = usePathname()
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAdmin = async () => {
      const admin = await isCurrentUserAdmin()
      setIsAdmin(admin)
      setLoading(false)
    }
    checkAdmin()
  }, [])

  if (loading) {
    return (
      <nav className="sidebar-nav" aria-label="Main navigation">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 36, borderRadius: 8, margin: '2px 0' }} />
        ))}
      </nav>
    )
  }

  const visibleNavItems = NAV_ITEMS.filter(item => !item.adminOnly || isAdmin)

  return (
    <nav className="sidebar-nav" aria-label="Main navigation">

      {/* Main nav links */}
      {visibleNavItems.map(item => {
        const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href.split('?')[0]))
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`sidebar-item${isActive ? ' active' : ''}`}
          >
            <span className="sidebar-dot" style={{ background: item.dot }} />
            {item.label}
          </Link>
        )
      })}

      <div className="sidebar-divider" />

      {/* Sort options */}
      <Suspense fallback={null}>
        <SidebarSortBar />
      </Suspense>

      <div className="sidebar-divider" />

      {/* Categories */}
      <div className="sidebar-section-label">Categories</div>

      {CATEGORIES_SIDEBAR.map(cat => (
        <Link key={cat.slug} href={`/?cat=${cat.slug}`} className="sidebar-item">
          <span className="sidebar-dot" style={{ background: cat.color }} />
          {cat.name}
        </Link>
      ))}

      <div className="sidebar-divider" />

      <a href="https://t.me/indiadealsdrop" target="_blank" rel="noopener noreferrer" className="sidebar-tg-cta">
        <p>✈️ Join Telegram</p>
        <p>Get instant deal alerts</p>
      </a>
    </nav>
  )
}
