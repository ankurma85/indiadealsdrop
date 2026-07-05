'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import type { SortKey } from '@/lib/supabase'

const SORT_OPTIONS: { key: SortKey; label: string; icon: string }[] = [
  { key: 'latest',     label: 'Latest',        icon: '⏱' },
  { key: 'popular',    label: 'Popular',        icon: '🔥' },
  { key: 'discount',   label: 'Best Discount',  icon: '⚡' },
  { key: 'price_asc',  label: 'Price: Low–High',icon: '💸' },
  { key: 'price_desc', label: 'Price: High–Low',icon: '💰' },
  { key: 'rating',     label: 'Top Rated',      icon: '⭐' },
  { key: 'brand',      label: 'Brand A–Z',      icon: '🏷' },
]

export default function SidebarSortBar() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const active = (searchParams.get('sort') ?? 'latest') as SortKey

  function select(key: SortKey) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('sort', key)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="sidebar-sort-section">
      <div className="sidebar-section-label" style={{ paddingTop: 0, marginBottom: 4 }}>Sort By</div>
      {SORT_OPTIONS.map(opt => (
        <button
          key={opt.key}
          onClick={() => select(opt.key)}
          className={`sidebar-sort-item${active === opt.key ? ' active' : ''}`}
          aria-pressed={active === opt.key}
        >
          <span className="sidebar-icon">{opt.icon}</span>
          {opt.label}
        </button>
      ))}
    </div>
  )
}
