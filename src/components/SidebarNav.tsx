'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { isCurrentUserAdmin } from '@/lib/supabase'
import type { CategoryRow } from '@/lib/categories'
import SidebarSortBar from './SidebarSortBar'
import { Suspense } from 'react'

const NAV_ITEMS = [
  { href: '/',              label: 'Home',      dot: '#6b7280' },
  { href: '/?sort=popular', label: 'Trending',  dot: '#E8521A' },
  { href: '/submit',        label: 'Post Deal', dot: '#16a34a' },
  { href: '/profile',       label: 'Saved',     dot: '#3b82f6' },
  { href: '/admin',         label: 'Admin',     dot: '#9ca3af', adminOnly: true },
]

const CATEGORY_COLORS = [
  '#3b82f6', '#ec4899', '#f59e0b', '#10b981',
  '#8b5cf6', '#f97316', '#6366f1', '#22c55e',
]

export default function SidebarNav() {
  const pathname = usePathname()
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [categories, setCategories] = useState<CategoryRow[]>([])

  useEffect(() => {
    const checkAdmin = async () => {
      const admin = await isCurrentUserAdmin()
      setIsAdmin(admin)
      setLoading(false)
    }
    checkAdmin()
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => { if (!cancelled) setCategories(data.categories ?? []) })
      .catch(() => {})
    return () => { cancelled = true }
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

      {categories.filter(c => c.slug !== 'all').map((cat, i) => (
        <Link key={cat.slug} href={`/?cat=${cat.slug}`} className="sidebar-item">
          <span className="sidebar-dot" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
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
