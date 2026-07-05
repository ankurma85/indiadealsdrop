'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Deal } from '@/lib/types'
import DealActions from './DealActions'

// DropHunt-style per-store colour system
const STORE_COLORS: Record<string, { bg: string; text: string }> = {
  amazon:   { bg: '#FFF3CD', text: '#856404' },
  flipkart: { bg: '#E8EEFF', text: '#1a3fbf' },
  myntra:   { bg: '#FCE4EC', text: '#880e4f' },
  meesho:   { bg: '#F3E5F5', text: '#6a1b9a' },
  ajio:     { bg: '#E8F5E9', text: '#1b5e20' },
  nykaa:    { bg: '#FFF0F5', text: '#c2185b' },
  croma:    { bg: '#E3F2FD', text: '#0d47a1' },
  jiomart:  { bg: '#FFF8E1', text: '#f57f17' },
  snapdeal: { bg: '#FBE9E7', text: '#bf360c' },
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
  return { key: name, bg: '#F3F4F6', text: '#555' }
}

export default function DealCard({ deal }: { deal: Deal }) {
  const store = getStore(deal)
  const detailUrl = `/deals/${deal.id}`
  const redirectUrl = `/api/redirect/${deal.id}`
  const isTrending = (deal.deal_score ?? 0) >= 70

  return (
    <div className="deal-card">
      {/* Trending badge row */}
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
              sizes="88px"
              className="object-contain"
              unoptimized={true}
            />
          ) : (
            <span className="text-3xl">{deal.categories?.icon ?? '🛍️'}</span>
          )}
          {deal.discount_pct ? (
            <span className="deal-badge">{deal.discount_pct}% OFF</span>
          ) : null}
        </Link>

        {/* Content */}
        <div className="deal-body">
          {/* Store badge — DropHunt per-store colours */}
          <div className="deal-head-row">
            <span
              className="store-badge"
              style={{ background: store.bg, color: store.text }}
            >
              {deal.sources?.name ?? 'Amazon India'}
            </span>
            {deal.is_bot && (
              <span className="bot-badge">🤖 auto</span>
            )}
          </div>

          <Link href={detailUrl} className="deal-title-link" style={{ textDecoration: 'none' }}>
            <div className="deal-title">{deal.title}</div>
          </Link>

          <div className="deal-prices">
            <span className="deal-price">{fmt(deal.current_price)}</span>
            {deal.original_price && deal.original_price > deal.current_price && (
              <span className="deal-mrp">{fmt(deal.original_price)}</span>
            )}
            {deal.discount_pct ? (
              <span className="deal-off">-{deal.discount_pct}%</span>
            ) : null}
          </div>

          {/* Coupon code pill — DropHunt style */}
          {deal.coupon_code && (
            <div className="coupon-row">
              <span className="coupon-icon">🎫</span>
              <span className="coupon-code">{deal.coupon_code}</span>
              <span className="coupon-label">Apply at checkout</span>
            </div>
          )}

          <div className="deal-meta">
            {deal.rating && (
              <span className="deal-rating">
                ⭐ {deal.rating}
                <span className="text-text3" style={{ marginLeft: 4 }}>
                  ({(deal.review_count ?? 0).toLocaleString('en-IN')})
                </span>
              </span>
            )}
            {deal.is_free_delivery && (
              <span className="deal-free">📦 FREE Delivery</span>
            )}
            {deal.deal_score && (
              <span
                className="section-badge"
                style={{ fontSize: 10, marginLeft: 'auto', background: 'var(--bg3)', borderColor: 'var(--border)' }}
              title={`Deal Score: ${deal.deal_score}/100`}
              >
                🔥 {deal.deal_score}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer: votes + poster row + CTA */}
      <div className="deal-footer-col">
        <DealActions
          dealId={deal.id}
          initialUpvotes={deal.upvotes || 0}
          initialDownvotes={deal.downvotes || 0}
        />

        <div className="deal-poster-row">
          {!deal.is_bot && (
            <>
              <div className="poster-avatar poster-user">?</div>
              <span className="poster-name">anonymous</span>
            </>
          )}
          <span className="poster-time" suppressHydrationWarning>{ago(deal.posted_at)}</span>
          <a
            href={redirectUrl}
            target="_blank"
            rel="noopener sponsored"
            className="deal-cta-btn"
          >
            View deal →
          </a>
        </div>
      </div>
    </div>
  )
}