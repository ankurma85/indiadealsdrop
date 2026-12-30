import Link from 'next/link'
import { getCategories } from '@/lib/categories'

export const metadata = { title: 'Categories' }

export default async function CategoryIndexPage() {
  const categories = (await getCategories()).filter(c => c.slug !== 'all')

  return (
    <>
      <div className="section-header" style={{ paddingTop: 16 }}>
        <h1 className="section-title">Browse Categories</h1>
      </div>

      <div className="cat-grid">
        {categories.map(cat => (
          <Link key={cat.slug} href={`/category/${cat.slug}`} className="cat-card">
            <span className="cat-card-icon">{cat.icon}</span>
            <span className="cat-card-name">{cat.name}</span>
            <span className="cat-card-arrow">→</span>
          </Link>
        ))}
      </div>
    </>
  )
}
