'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { CategoryRow } from '@/lib/categories'

export default function SubmitDealPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [newDealId, setNewDealId] = useState<number | null>(null)

  // Form states
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [currentPrice, setCurrentPrice] = useState('')
  const [originalPrice, setOriginalPrice] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [categories, setCategories] = useState<CategoryRow[]>([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data?.session?.user ?? null)
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => { if (!cancelled) setCategories(data.categories ?? []) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    if (Number(currentPrice) <= 0) {
      setError('Price must be greater than 0')
      setLoading(false)
      return
    }

    if (originalPrice && Number(currentPrice) >= Number(originalPrice)) {
      setError('Deal Price must be less than the Original Price (MRP).')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/deals/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          url,
          currentPrice: Number(currentPrice),
          originalPrice: originalPrice ? Number(originalPrice) : null,
          imageUrl: imageUrl || null,
          categoryId: categoryId ? Number(categoryId) : null,
          userId: user?.id || null // pass null for guests
        })
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        setError(data.reason || 'AI Moderation flagged this deal. Please verify details.')
      } else {
        setSuccess(data.message)
        setNewDealId(data.dealId)
        
        // Reset form
        setTitle('')
        setUrl('')
        setCurrentPrice('')
        setOriginalPrice('')
        setImageUrl('')
        setCategoryId('')
        
        // Refresh page feeds in background
        router.refresh()
      }
    } catch (err: any) {
      console.error(err)
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px' }}>
      <div className="section-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <h1 className="section-title">🚀 Share a Deal</h1>
      </div>

      <div className="admin-card" style={{ background: 'var(--surface)' }}>
        {error && <div className="alert-error">⚠️ {error}</div>}
        
        {success && (
          <div className="alert-success">
            🎉 {success}
            {newDealId && (
              <div style={{ marginTop: 10 }}>
                <a 
                  href={`/deals/${newDealId}`}
                  style={{ color: '#fff', fontWeight: 700, textDecoration: 'underline' }}
                >
                  View your live deal here →
                </a>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* URL */}
          <div className="form-group">
            <label className="form-label">Product URL *</label>
            <input
              type="url"
              placeholder="Paste Amazon, Flipkart, or Myntra link"
              className="form-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>

          {/* Title */}
          <div className="form-group">
            <label className="form-label">Deal Title *</label>
            <input
              type="text"
              placeholder="e.g. Sony WH-1000XM4 Wireless Headphone"
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Price details */}
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Deal Price (₹) *</label>
              <input
                type="number"
                placeholder="19990"
                className="form-input"
                value={currentPrice}
                onChange={(e) => setCurrentPrice(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Original Price (₹)</label>
              <input
                type="number"
                placeholder="29990"
                className="form-input"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
              />
            </div>
          </div>

          {/* Category */}
          <div className="form-group">
            <label className="form-label">Category (Optional)</label>
            <select
              className="form-select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Auto-classify using AI</option>
              {categories.filter(c => c.slug !== 'all').map(cat => (
                <option key={cat.slug} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Image URL */}
          <div className="form-group">
            <label className="form-label">Image URL (Optional)</label>
            <input
              type="url"
              placeholder="Paste product image link"
              className="form-input"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ marginTop: 12 }}
            disabled={loading}
          >
            {loading ? 'AI Verifying Deal...' : 'Publish Deal Live'}
          </button>
        </form>
      </div>

      <div style={{ marginTop: 16, background: 'var(--surface2)', padding: 12, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
        <h4 style={{ fontSize: 12, fontWeight: 700, color: 'var(--orange)', textTransform: 'uppercase', marginBottom: 6 }}>
          💡 AI Moderation & Reputation System
        </h4>
        <ul style={{ fontSize: 11, color: 'var(--text2)', paddingLeft: 16, lineHeight: 1.5 }}>
          <li>Deals are instantly scanned for fake discounts, spam, and duplicate listing scams.</li>
          <li>Verified links automatically format tracking parameters to support our platform operation.</li>
          <li>For each deal approved and published, you earn <strong>+10 Reputation Points</strong> to unlock badges.</li>
        </ul>
      </div>
    </div>
  )
}
