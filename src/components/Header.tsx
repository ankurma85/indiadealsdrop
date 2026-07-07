'use client'
import Link from 'next/link'
import dynamic from 'next/dynamic'

const SearchBar = dynamic(() => import('./SearchBar'), { ssr: false })

export default function Header() {
  return (
    <header className="header">
      <div className="header-inner">
        {/* Logo */}
        <Link className="logo" href="/">
          <div className="logo-icon">⚡</div>
          <div className="logo-text">
            India<span>Deals</span>Drop
          </div>
        </Link>

        {/* Centered search — grows to fill space */}
        <div className="header-search-wrap">
          <SearchBar />
        </div>

        {/* Right actions */}
        <div className="header-right">
          <Link href="/submit" className="header-post-btn" title="Post a deal" aria-label="Post a deal">
            + Post Deal
          </Link>
          <Link href="/profile" className="icon-btn" title="Profile" aria-label="Profile">
            👤
          </Link>
        </div>
      </div>
    </header>
  )
}