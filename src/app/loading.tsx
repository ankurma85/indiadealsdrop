import DealsLoading from '@/components/DealsLoading'
import CategoryChips from '@/components/CategoryChips'

export default function HomeLoading() {
  return (
    <>
      <div className="hero">
        <div className="hero-banner">
          <div className="skeleton" style={{ height: 12, width: 160, marginBottom: 8 }} />
          <div className="skeleton" style={{ height: 28, width: '85%', marginBottom: 16 }} />
          <div style={{ display: 'flex', gap: 20 }}>
            <div className="skeleton" style={{ height: 40, width: 80 }} />
            <div className="skeleton" style={{ height: 40, width: 80 }} />
          </div>
        </div>
      </div>
      <CategoryChips active="all" />
      <div className="section-header">
        <div className="skeleton" style={{ height: 20, width: 140 }} />
        <div className="skeleton" style={{ height: 24, width: 72, borderRadius: 100 }} />
      </div>
      <DealsLoading count={6} />
    </>
  )
}
