'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import type { SortKey } from '@/lib/supabase'

const SORT_OPTIONS: { key: SortKey; label: string; icon: string }[] = [
  { key: 'latest',    label: 'Latest',      icon: '⏱' },
  { key: 'popular',   label: 'Popular',     icon: '🔥' },
  { key: 'discount',  label: 'Best Discount', icon: '⚡' },
  { key: 'price_asc', label: 'Price ↑',     icon: '💸' },
  { key: 'price_desc',label: 'Price ↓',     icon: '💰' },
  { key: 'rating',    label: 'Top Rated',   icon: '⭐' },
  { key: 'brand',     label: 'Brand A–Z',   icon: '🏷' },
]

interface Props {
  active: SortKey
}

import { Suspense } from 'react'

function SortBarContent({ active }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function select(key: SortKey) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('sort', key)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="sort-bar-wrap">
      <div className="sort-bar-scroll">
        {SORT_OPTIONS.map(opt => (
          <button
            key={opt.key}
            onClick={() => select(opt.key)}
            className={`sort-chip${active === opt.key ? ' active' : ''}`}
            aria-pressed={active === opt.key}
          >
            <span className="sort-chip-icon">{opt.icon}</span>
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function SortBar({ active }: Props) {
  return (
    <Suspense fallback={<div className="sort-bar-wrap" style={{height: 40}}></div>}>
      <SortBarContent active={active} />
    </Suspense>
  )
}
