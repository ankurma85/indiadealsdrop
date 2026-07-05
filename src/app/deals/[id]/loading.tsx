export default function DealDetailLoading() {
  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: 16 }}>
      <div
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
        }}
      >
        <div className="skeleton" style={{ height: 240, borderRadius: 0 }} />
        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="skeleton" style={{ height: 12, width: '30%' }} />
          <div className="skeleton" style={{ height: 22, width: '95%' }} />
          <div className="skeleton" style={{ height: 22, width: '80%' }} />
          <div className="skeleton" style={{ height: 28, width: '50%' }} />
          <div className="skeleton" style={{ height: 48, width: '100%', marginTop: 8 }} />
        </div>
      </div>
    </div>
  )
}
