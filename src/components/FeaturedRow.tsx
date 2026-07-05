'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Deal } from '@/lib/types'

function fmt(p: number) {
  return '₹' + p.toLocaleString('en-IN')
}

// DropHunt horizontal hot-strip card style
export default function FeaturedRow({ deals }: { deals: Deal[] }) {
  if (!deals.length) return null

  return (
    <section>
      <div className="section-header">
        <h2 className="section-title">🔥 Hot Right Now</h2>
        <Link href="/?sort=popular" className="section-see-all">See all →</Link>
      </div>
      <div className="featured-scroll">
        {deals.map(deal => (
          <Link
            key={deal.id}
            href={`/deals/${deal.id}`}
            className="hot-card"
          >
            <div className="hot-img-wrap">
              {deal.image_url && typeof deal.image_url === 'string' ? (
                <Image
                  src={deal.image_url}
                  alt={deal.title}
                  fill
                  sizes="160px"
                  className="object-cover"
                  unoptimized={true}
                />
              ) : (
                <span style={{ fontSize: 36 }}>{deal.categories?.icon ?? '🛍️'}</span>
              )}
              {deal.discount_pct && (
                <div className="featured-pct">{deal.discount_pct}% OFF</div>
              )}
            </div>
            <div className="hot-body">
              <p className="hot-title">{deal.title}</p>
              <p className="hot-price">{fmt(deal.current_price)}</p>
              {deal.original_price && deal.original_price > deal.current_price && (
                <p className="hot-original">{fmt(deal.original_price)}</p>
              )}
              <div className="hot-meta">
                <span>🔥 {deal.upvotes ?? 0}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}