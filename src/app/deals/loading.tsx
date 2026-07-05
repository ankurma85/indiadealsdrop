import DealsLoading from '@/components/DealsLoading'

export default function DealsPageLoading() {
  return (
    <>
      <div className="section-header" style={{ paddingTop: 16 }}>
        <div className="skeleton" style={{ height: 22, width: 180 }} />
        <div className="skeleton" style={{ height: 24, width: 72, borderRadius: 100 }} />
      </div>
      <DealsLoading count={8} />
    </>
  )
}
