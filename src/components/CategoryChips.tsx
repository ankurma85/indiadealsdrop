'use client'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { CATEGORIES } from '@/lib/types'

interface Props {
  active: string
}

export default function CategoryChips({ active }: Props) {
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
        {CATEGORIES.map(c => (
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