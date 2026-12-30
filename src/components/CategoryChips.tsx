'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState, Suspense } from 'react'
import type { CategoryRow } from '@/lib/categories'

interface Props {
  active: string
}

function CategoryChipsContent({ active, categories }: Props & { categories: CategoryRow[] }) {
  const router   = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function select(slug: string) {
    const params = new URLSearchParams(searchParams.toString())

    if (slug === 'all') {
      params.delete('cat')
      const query = params.toString()
      router.push(query ? `${pathname.split('?')[0]}?${query}` : pathname.split('?')[0])
    } else {
      params.set('cat', slug)
      router.push(`${pathname.split('?')[0]}?${params.toString()}`)
    }
  }

  return (
    <div className="categories-wrap">
      <div className="categories-scroll">
        {categories.map(c => (
          <button
            key={c.slug}
            data-cat={c.slug}
            onClick={() => select(c.slug)}
            className={`cat-chip${active === c.slug ? ' active' : ''}`}
          >
            {c.icon} {c.name}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function CategoryChips({ active }: Props) {
  const [categories, setCategories] = useState<CategoryRow[]>([])

  useEffect(() => {
    let cancelled = false
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => { if (!cancelled) setCategories(data.categories ?? []) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  return (
    <Suspense fallback={<div className="categories-wrap" style={{height: 44}}></div>}>
      <CategoryChipsContent active={active} categories={categories} />
    </Suspense>
  )
}
