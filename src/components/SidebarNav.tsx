'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { isCurrentUserAdmin } from '@/lib/supabase'
import SidebarSortBar from './SidebarSortBar'
import { Suspense } from 'react'

const NAV_ITEMS = [
  { href: '/',         icon: '🏠', label: 'Home' },
  { href: '/?sort=popular', icon: '🔥', label: 'Trending' },
  { href: '/submit',   icon: '➕', label: 'Post Deal' },
  { href: '/profile',  icon: '🔖', label: 'Saved' },
  { href: '/admin',    icon: '⚙️', label: 'Admin', adminOnly: true },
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
        <div style={{ padding: '16px' }}>Loading...</div>
      </nav>
    )
  }

  const visibleNavItems = NAV_ITEMS.filter(item => !item.adminOnly || isAdmin)

  return (
    <nav className="sidebar-nav" aria-label="Main navigation">
      {visibleNavItems.map(item => (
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
  )
}
