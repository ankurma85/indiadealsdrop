'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { isCurrentUserAdmin } from '@/lib/supabase'

const NAV = [
  { href: '/',         icon: '🏠', label: 'Home' },
  { href: '/submit',   icon: '🚀', label: 'Share' },
  { href: '/profile',  icon: '👤', label: 'Profile' },
  { href: '/admin',    icon: '⚙️', label: 'Admin', adminOnly: true },
]

export default function BottomNav() {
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

  if (loading) return null

  const visibleNavItems = NAV.filter(item => !item.adminOnly || isAdmin)

  return (
    <nav className="bottom-nav">
      <div className="bottom-nav-inner">
        {visibleNavItems.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item${
              pathname === item.href ||
              (item.href !== '/' && pathname.startsWith(item.href))
                ? ' active'
                : ''
            }`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}