import DealsLoading from '@/components/DealsLoading'

export default function CategorySlugLoading() {
  return (
    <>
      <div className="section-header" style={{ paddingTop: 16 }}>
        <div className="skeleton" style={{ height: 22, width: 220 }} />
        <div className="skeleton" style={{ height: 24, width: 72, borderRadius: 100 }} />
      </div>
      <DealsLoading count={6} />
    </>
  )
}
