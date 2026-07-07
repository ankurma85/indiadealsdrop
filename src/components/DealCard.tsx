'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Deal } from '@/lib/types'
import DealActions from './DealActions'

// Per-store colour system — badge bg/text + left border accent
const STORE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  amazon:   { bg: '#FFF3CD', text: '#92400e', border: '#E8521A' },
  flipkart: { bg: '#EEF2FF', text: '#3730a3', border: '#4f46e5' },
  myntra:   { bg: '#FDF2F8', text: '#9d174d', border: '#ec4899' },
  meesho:   { bg: '#F5F3FF', text: '#6d28d9', border: '#7c3aed' },
  ajio:     { bg: '#F0FDF4', text: '#166534', border: '#16a34a' },
  nykaa:    { bg: '#FFF1F2', text: '#be123c', border: '#f43f5e' },
  croma:    { bg: '#EFF6FF', text: '#1e40af', border: '#3b82f6' },
  jiomart:  { bg: '#FFFBEB', text: '#b45309', border: '#f59e0b' },
  snapdeal: { bg: '#FFF7ED', text: '#c2410c', border: '#ea580c' },
}

function fmt(p: number) {
  return '₹' + p.toLocaleString('en-IN')
}

function ago(ts: string) {
  const m = Math.floor((Date.now() - new Date(ts).getTime()) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  if (m < 1440) return `${Math.floor(m / 60)}h ago`
  return `${Math.floor(m / 1440)}d ago`
}

function getStore(deal: Deal) {
  const name = (deal.sources?.name ?? 'amazon').toLowerCase()
  for (const key of Object.keys(STORE_COLORS)) {
    if (name.includes(key)) return { key, ...STORE_COLORS[key] }
  }
  return { key: name, bg: '#F3F4F6', text: '#374151', border: '#9CA3AF' }
}

function getDealScoreColor(score: number) {
  if (score >= 70) return { bar: '#16a34a', label: '#16a34a', bg: '#F0FDF4' }
  if (score >= 40) return { bar: '#f59e0b', label: '#b45309', bg: '#FFFBEB' }
  return { bar: '#dc2626', label: '#dc2626', bg: '#FFF5F5' }
}

export default function DealCard({ deal }: { deal: Deal }) {
  const store = getStore(deal)
  const detailUrl = `/deals/${deal.id}`
  const redirectUrl = `/api/redirect/${deal.id}`
  const isTrending = (deal.deal_score ?? 0) >= 70
  const scoreColor = deal.deal_score ? getDealScoreColor(deal.deal_score) : null

  return (
    <div className="deal-card" style={{ borderLeft: `4px solid ${store.border}` }}>

      {/* Trending banner */}
      {isTrending && (
        <div className="trending-row">
          <span className="trending-icon">📈</span>
          <span className="trending-text">Trending · {deal.click_count ?? 0} clicks</span>
        </div>
      )}

      <div className="deal-inner">
        {/* Product image */}
        <Link href={detailUrl} className="deal-img-wrap">
          {deal.image_url && typeof deal.image_url === 'string' ? (
            <Image
              src={deal.image_url}
              alt={deal.title}
              fill
              sizes="108px"
              className="object-contain"
              unoptimized={true}
            />
          ) : (
            <div className="deal-img-fallback" style={{ background: store.bg }}>
              <span style={{ fontSize: 36 }}>{deal.categories?.icon ?? '🛍️'}</span>
            </div>
          )}
        </Link>

        {/* Content */}
        <div className="deal-body">

          {/* Store badge row */}
          <div className="deal-head-row">
            <span className="store-badge" style={{ background: store.bg, color: store.text }}>
              {deal.sources?.name ?? 'Amazon India'}
            </span>
            {deal.categories?.name && (
              <span className="cat-label">{deal.categories.icon} {deal.categories.name}</span>
            )}
            <span className="deal-time" suppressHydrationWarning>{ago(deal.posted_at)}</span>
          </div>

          {/* Title */}
          <Link href={detailUrl} className="deal-title-link">
            <div className="deal-title">{deal.title}</div>
          </Link>

          {/* Prices */}
          <div className="deal-prices">
            <span className="deal-price">{fmt(deal.current_price)}</span>
            {deal.original_price && deal.original_price > deal.current_price && (
              <span className="deal-mrp">{fmt(deal.original_price)}</span>
            )}
            {deal.discount_pct ? (
              <span className="deal-off-big">-{deal.discount_pct}% OFF</span>
            ) : null}
            {deal.is_free_delivery && (
              <span className="deal-free-pill">📦 Free delivery</span>
            )}
          </div>

          {/* Coupon */}
          {deal.coupon_code && (
            <div className="coupon-row">
              <span className="coupon-icon">🎫</span>
              <span className="coupon-code">{deal.coupon_code}</span>
              <span className="coupon-label">Apply at checkout</span>
            </div>
          )}

          {/* Metadata: Rating, Free Delivery, Deal Score */}
          <div className="deal-meta-row">
            {deal.rating && (
              <div className="deal-rating-row">
                ⭐ <strong>{deal.rating}</strong>
                <span className="deal-rating-count">({(deal.review_count ?? 0).toLocaleString('en-IN')})</span>
              </div>
            )}
            {deal.is_free_delivery && (
              <span className="deal-free-pill">📦 Free delivery</span>
            )}
            {/* Deal Score bar — compact */}
            {scoreColor && deal.deal_score && (
              <div className="deal-score-compact">
                <span className="deal-score-label" style={{ color: scoreColor.label, background: scoreColor.bg }}>
                  Score: {deal.deal_score}/100
                </span>
                <div className="deal-score-bar-bg-compact">
                  <div
                    className="deal-score-bar-fill"
                    style={{ width: `${deal.deal_score}%`, background: scoreColor.bar }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer: votes + CTA */}
      <div className="deal-footer-row">
        <DealActions
          dealId={deal.id}
          initialUpvotes={deal.upvotes || 0}
          initialDownvotes={deal.downvotes || 0}
        />
        <a
          href={redirectUrl}
          target="_blank"
          rel="noopener sponsored"
          className="deal-cta-filled"
        >
          Get Deal →
        </a>
      </div>
    </div>
  )
}