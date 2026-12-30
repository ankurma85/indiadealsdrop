import CategoryChips from '@/components/CategoryChips'
import DealCard from '@/components/DealCard'
import { getDealsByCategory } from '@/lib/supabase'
import { getCategories } from '@/lib/categories'
import { notFound } from 'next/navigation'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const cat = (await getCategories()).find(c => c.slug === slug)
  if (!cat) return { title: 'Category' }
  return { title: `${cat.name} Deals` }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  const categories = await getCategories()
  const cat = categories.find(c => c.slug === slug && c.slug !== 'all')

  if (!cat) {
    notFound()
  }

  const deals = await getDealsByCategory(slug)

  return (
    <>
      <div className="section-header" style={{ paddingTop: 16 }}>
        <h1 className="section-title">
          {cat.icon} {cat.name} Deals
        </h1>
        <span className="section-badge">{deals.length} deals</span>
      </div>

      <CategoryChips active={slug} />

      <div className="deals-list" style={{ marginTop: 12 }}>
        {deals.length > 0 ? (
          deals.map(deal => <DealCard key={deal.id} deal={deal} />)
        ) : (
          <div className="empty">
            <div className="empty-icon">{cat.icon}</div>
            <h3 className="empty-h">No {cat.name.toLowerCase()} deals yet</h3>
            <p className="empty-p">Check back soon for new drops in this category.</p>
          </div>
        )}
      </div>
    </>
  )
}
