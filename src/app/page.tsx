import Link from 'next/link'
import CategoryChips from '@/components/CategoryChips'
import FeaturedRow from '@/components/FeaturedRow'
import DealCard from '@/components/DealCard'
import { getDeals, getFeaturedDeals, getStats, type SortKey } from '@/lib/supabase'

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; sort?: SortKey }>
}) {
  const { cat, sort } = await searchParams
  const activeCat  = cat  ?? 'all'
  const activeSort: SortKey = sort ?? 'latest'

  const [featured, deals, stats] = await Promise.all([
    getFeaturedDeals(8),
    getDeals(activeCat !== 'all' ? activeCat : undefined, activeSort, 50),
    getStats(),
  ])

  const SORT_TITLES: Record<SortKey, string> = {
    latest:    '⏱ Latest Drops',
    popular:   '🔥 Trending Loot',
    discount:  '⚡ Deep Discounts',
    price_asc: '💸 Lowest Price First',
    price_desc:'💰 Highest Price First',
    rating:    '⭐ Top Rated',
    brand:     '🏷 Brand A–Z',
  }

  return (
    <>
      {/* HERO */}
      <div className="hero">
        <div className="hero-banner">
          <p className="hero-label">Live Deal Feed • AI Curated</p>
          <h1 className="hero-title">Today's Best Deals in India — Amazon, Myntra & More</h1>
          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-num">{stats.count}</span>
              <span className="hero-stat-label">Active Deals</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-num">{stats.avgDiscount}%</span>
              <span className="hero-stat-label">Avg. Discount</span>
            </div>
          </div>
        </div>
      </div>

      {/* CATEGORY CHIPS */}
      <CategoryChips active={activeCat} />

      {/* HOT RIGHT NOW — only on default feed */}
      {activeSort === 'latest' && activeCat === 'all' && (
        <FeaturedRow deals={featured} />
      )}

      {/* MAIN FEED */}
      <div className="section-header">
        <h2 className="section-title">{SORT_TITLES[activeSort]}</h2>
        <span className="section-badge">{deals.length} active</span>
      </div>

      <div className="deals-list">
        {deals.length > 0 ? (
          deals.map(deal => <DealCard key={deal.id} deal={deal} />)
        ) : (
          <div className="empty">
            <div className="empty-icon">🔍</div>
            <h3 className="empty-h">No deals found</h3>
            <p className="empty-p">New deals drop every 20 minutes — check back soon.</p>
          </div>
        )}
      </div>

      {/* TELEGRAM CTA */}
      <div className="tg-cta">
        <a
          href="https://t.me/indiadealsdrop"
          target="_blank"
          rel="noopener noreferrer"
          className="tg-inner"
        >
          <div className="tg-circle">✈️</div>
          <div className="tg-text">
            <p className="tg-title">Get instant deals on Telegram</p>
            <p className="tg-sub">Flash sales &amp; loot alerts delivered instantly</p>
          </div>
          <span className="tg-arr">→</span>
        </a>
      </div>
    </>
  )
}
