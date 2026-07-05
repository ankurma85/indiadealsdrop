'use client'
import Link from 'next/link'
import dynamic from 'next/dynamic'

const SearchBar = dynamic(() => import('./SearchBar'), { ssr: false })

export default function Header() {
  return (
    <header className="header">
      <div className="header-inner">
        <Link className="logo" href="/">
          <div className="logo-icon">⚡</div>
          <div className="logo-text">
            India<span>Deals</span>Drop
          </div>
        </Link>

        {/* Inline search on desktop */}
        <div style={{ flex: 1, maxWidth: 480, display: 'flex' }}>
          <SearchBar />
        </div>

        <div className="header-right">
          <Link href="/submit" className="icon-btn" title="Post a deal" aria-label="Post a deal">
            ➕
          </Link>
          <Link href="/profile" className="icon-btn" title="Profile" aria-label="Profile">
            👤
          </Link>
        </div>
      </div>
    </header>
  )
}