'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function SearchBar() {
  const [open, setOpen]         = useState(false)
  const [query, setQuery]       = useState('')
  const router                  = useRouter()

  function handleSearch(q: string) {
    setQuery(q)
    if (q.length > 1) {
      router.push(`/deals?q=${encodeURIComponent(q)}`)
    }
  }

  return (
    <>
      {!open && (
        <div
          role="button"
          tabIndex={0}
          className="header-search"
          onClick={() => setOpen(true)}
          onKeyDown={e => e.key === 'Enter' && setOpen(true)}
          aria-label="Search deals"
        >
          <span style={{ color: 'var(--text3)', fontSize: 15 }}>🔍</span>
          <span>Search deals, products, stores…</span>
        </div>
      )}

      {open && (
        <div className="search-overlay">
          <div className="search-bar">
            <span style={{ color: 'var(--text3)' }}>🔍</span>
            <input
              autoFocus
              className="search-input"
              placeholder="Search deals, brands, categories..."
              value={query}
              onChange={e => handleSearch(e.target.value)}
            />
            <button
              className="icon-btn"
              style={{ width: 28, height: 28, fontSize: 12 }}
              onClick={() => { setOpen(false); setQuery('') }}
              aria-label="Close search"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  )
}