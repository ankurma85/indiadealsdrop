export default function DealsLoading({ count = 5 }: { count?: number }) {
  return (
    <div className="deals-list" aria-busy="true" aria-label="Loading deals">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skel-card">
          <div className="skeleton" style={{ width: 88, height: 88, flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="skeleton" style={{ height: 12, width: '35%' }} />
            <div className="skeleton" style={{ height: 14, width: '92%' }} />
            <div className="skeleton" style={{ height: 14, width: '75%' }} />
            <div className="skeleton" style={{ height: 18, width: '45%' }} />
          </div>
        </div>
      ))}
    </div>
  )
}
