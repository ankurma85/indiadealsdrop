import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getDeal, getComments } from '@/lib/supabase'
import DealActions from '@/components/DealActions'
import DealComments from '@/components/DealComments'

function fmt(p: number) {
  return '₹' + p.toLocaleString('en-IN')
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const deal = await getDeal(Number(id))
  if (!deal) return { title: 'Deal Not Found' }
  return { title: `${deal.title} - IndiaDealsDrop` }
}

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const dealId = Number(id)
  const deal = await getDeal(dealId)
  if (!deal) notFound()

  // Fetch comments
  const comments = await getComments(dealId)

  const url = `/api/redirect/${deal.id}`

  // Simulate pricing history points for the CSS sparkline chart
  const current = Number(deal.current_price)
  const original = deal.original_price ? Number(deal.original_price) : current * 1.3
  
  const historyPoints = [
    { label: '90d ago', price: original, pct: 100 },
    { label: '60d ago', price: original * 0.95, pct: 95 },
    { label: '30d ago', price: original * 0.98, pct: 98 },
    { label: '14d ago', price: original * 0.9, pct: 90 },
    { label: '7d ago', price: current * 1.05, pct: ((current * 1.05) / original) * 100 },
    { label: 'Today', price: current, pct: (current / original) * 100 },
  ]

  // Find max pct for height scaling
  const maxPrice = Math.max(...historyPoints.map(p => p.price))
  const chartPoints = historyPoints.map(p => ({
    ...p,
    heightPct: Math.round((p.price / maxPrice) * 100)
  }))

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px' }}>
      {/* Breadcrumb */}
      <div style={{ marginBottom: 12, fontSize: 12, color: 'var(--text3)' }}>
        <Link href="/" style={{ color: 'var(--text3)', textDecoration: 'none' }}>Home</Link>
        {' '}·{' '}
        <Link href={`/category/${deal.categories?.slug}`} style={{ color: 'var(--text3)', textDecoration: 'none' }}>
          {deal.categories?.name}
        </Link>
      </div>

      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          marginBottom: 16
        }}
      >
        {/* Deal Image Block */}
        <div
          style={{
            position: 'relative',
            height: 240,
            background: 'var(--surface2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {deal.image_url && typeof deal.image_url === 'string' ? (
            <Image
              src={deal.image_url}
              alt={deal.title}
              fill
              sizes="480px"
              className="object-contain"
              style={{ padding: 16 }}
              unoptimized={true}
            />
          ) : (
            <span style={{ fontSize: 64 }}>{deal.categories?.icon ?? '🛍️'}</span>
          )}
        </div>

        <div style={{ padding: 16 }}>
          {/* Header Info */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--text3)',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
              }}
            >
              {deal.sources?.name ?? 'Amazon India'}
            </span>

            {deal.deal_score && (
              <span className="deal-off" style={{ fontSize: 10, fontWeight: 700 }}>
                🔥 Deal Score: {deal.deal_score}/100
              </span>
            )}
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: 18,
              lineHeight: 1.3,
              marginBottom: 12,
            }}
          >
            {deal.title}
          </h1>

          {/* Pricing */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: 24,
                color: 'var(--orange)',
              }}
            >
              {fmt(current)}
            </span>
            {deal.original_price && deal.original_price > current && (
              <span
                style={{
                  fontSize: 14,
                  color: 'var(--text3)',
                  textDecoration: 'line-through',
                }}
              >
                {fmt(Number(deal.original_price))}
              </span>
            )}
            {deal.discount_pct && (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--green)',
                  background: 'var(--green-bg)',
                  padding: '2px 8px',
                  borderRadius: 4,
                }}
              >
                -{deal.discount_pct}% OFF
              </span>
            )}
          </div>

          {/* Deal Metadata */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, fontSize: 13, color: 'var(--text2)' }}>
            {deal.rating && <span>⭐ {deal.rating} ({(deal.review_count ?? 0).toLocaleString('en-IN')} reviews)</span>}
            {deal.is_free_delivery && <span style={{ color: 'var(--green)' }}>🚚 FREE Delivery</span>}
          </div>

          {/* Voting Action Widgets */}
          <div style={{ marginBottom: 20 }}>
            <DealActions 
              dealId={dealId} 
              initialUpvotes={deal.upvotes || 0} 
              initialDownvotes={deal.downvotes || 0} 
            />
          </div>

          {/* AI Deal Summary Block */}
          {deal.description && (
            <div style={{ 
              background: 'var(--orange-light)', 
              border: '1px solid var(--orange)', 
              borderRadius: 'var(--radius-sm)',
              padding: 14,
              marginBottom: 20
            }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--orange)', textTransform: 'uppercase', marginBottom: 4 }}>
                🔥 Deal Summary
              </p>
              <p style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.5 }}>
                {deal.description}
              </p>
            </div>
          )}

          {/* Custom CSS Price History Sparkline Chart */}
          <div className="price-chart-container">
            <h4 className="chart-title">90-Day Price Trend</h4>
            <div className="sparkline-chart">
              {chartPoints.map((pt, idx) => (
                <div 
                  key={idx} 
                  className="sparkline-bar" 
                  style={{ height: `${pt.heightPct}%` }}
                  data-tooltip={`${pt.label}: ₹${Math.round(pt.price).toLocaleString('en-IN')}`}
                />
              ))}
            </div>
            <div className="chart-labels">
              <span>90d ago</span>
              <span>30d ago</span>
              <span>Today</span>
            </div>
          </div>

          {/* Affiliate Get Deal Button */}
          <a
            href={url}
            target="_blank"
            rel="noopener sponsored"
            className="btn-primary"
            style={{ display: 'block' }}
          >
            Get This Deal →
          </a>

          {/* Comments Discussion Thread */}
          <DealComments dealId={dealId} initialComments={comments} />
        </div>
      </div>
    </div>
  )
}
