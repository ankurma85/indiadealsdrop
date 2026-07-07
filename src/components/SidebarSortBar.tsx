'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import type { SortKey } from '@/lib/supabase'

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'latest',     label: 'Latest'         },
  { key: 'popular',    label: 'Popular'         },
  { key: 'discount',   label: 'Best Discount'   },
  { key: 'price_asc',  label: 'Price: Low–High' },
  { key: 'price_desc', label: 'Price: High–Low' },
  { key: 'rating',     label: 'Top Rated'       },
  { key: 'brand',      label: 'Brand A–Z'       },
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
      <div className="sidebar-section-label" style={{ paddingTop: 0, marginBottom: 2 }}>Sort By</div>
      {SORT_OPTIONS.map(opt => (
        <button
          key={opt.key}
          onClick={() => select(opt.key)}
          className={`sidebar-sort-item${active === opt.key ? ' active' : ''}`}
          aria-pressed={active === opt.key}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
