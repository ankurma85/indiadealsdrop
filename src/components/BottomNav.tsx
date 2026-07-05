'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { href: '/',         icon: '🏠', label: 'Home' },
  { href: '/submit',   icon: '🚀', label: 'Share' },
  { href: '/profile',  icon: '👤', label: 'Profile' },
  { href: '/admin',    icon: '⚙️', label: 'Admin' },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="bottom-nav">
      <div className="bottom-nav-inner">
        {NAV.map(item => (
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