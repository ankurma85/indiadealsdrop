import CategoryChips from '@/components/CategoryChips'
import DealCard from '@/components/DealCard'
import { getDeals, searchDeals } from '@/lib/supabase'

export const metadata = { title: 'All Deals' }

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string }>
}) {
  const { q, cat } = await searchParams
  const active = cat || 'all'

  const deals =
    q && q.length > 1
      ? await searchDeals(q)
      : await getDeals(active !== 'all' ? active : undefined)

  return (
    <>
      <div className="section-header" style={{ paddingTop: 16 }}>
        <h1 className="section-title">
          {q && q.length > 1 ? `Results for "${q}"` : 'All Active Deals'}
        </h1>
        <span className="section-badge">{deals.length} deals</span>
      </div>

      {!(q && q.length > 1) && <CategoryChips active={active} />}

      <div className="deals-list" style={{ marginTop: 12 }}>
        {deals.length > 0 ? (
          deals.map(deal => <DealCard key={deal.id} deal={deal} />)
        ) : (
          <div className="empty">
            <div className="empty-icon">📭</div>
            <h3 className="empty-h">No deals found</h3>
            <p className="empty-p">
              {q ? 'Try a different search term.' : 'New deals are added throughout the day.'}
            </p>
          </div>
        )}
      </div>
    </>
  )
}
