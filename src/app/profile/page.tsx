'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { getUserBookmarks } from '@/lib/supabase'
import { Deal } from '@/lib/types'
import DealCard from '@/components/DealCard'

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [bookmarks, setBookmarks] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [authError, setAuthError] = useState('')

  // Load session
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.user) {
        setUser(data.session.user)
        fetchProfileAndBookmarks(data.session.user.id)
      } else {
        setLoading(false)
      }
    })

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user)
        fetchProfileAndBookmarks(session.user.id)
      } else {
        setUser(null)
        setProfile(null)
        setBookmarks([])
        setLoading(false)
      }
    })

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [])

  const fetchProfileAndBookmarks = async (userId: string) => {
    setLoading(true)
    try {
      // 1. Fetch profile metadata
      const { data: profileData } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single()

      if (profileData) {
        setProfile(profileData)
      } else {
        // Create profile if missing
        const { data: newProfile } = await supabase
          .from('users')
          .insert({
            id: userId,
            email: user?.email || '',
            display_name: user?.user_metadata?.display_name || user?.email?.split('@')[0],
            reputation_points: 0,
            reputation_tier: 'Super Saver'
          })
          .select()
          .single()
        setProfile(newProfile)
      }

      // 2. Fetch bookmarks
      const savedDeals = await getUserBookmarks(userId)
      setBookmarks(savedDeals)
    } catch (err) {
      console.error('Error loading profile context:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setLoading(true)

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName
            }
          }
        })
        if (error) throw error
        setAuthError('Sign up successful! Please check your email or log in.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    setLoading(true)
    await supabase.auth.signOut()
  }

  if (loading && !user) {
    return (
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '60px 16px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text3)' }}>Loading profile data...</p>
      </div>
    )
  }

  // 1. Authentication Form (Unauthenticated state)
  if (!user) {
    return (
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px' }}>
        <div className="section-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
          <h1 className="section-title">👤 Join IndiaDealsDrop</h1>
        </div>

        <div className="admin-card">
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, textAlign: 'center' }}>
            {isSignUp ? 'Create your hunter account' : 'Sign in to save deals'}
          </h3>

          {authError && (
            <div className={authError.includes('successful') ? 'alert-success' : 'alert-error'}>
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth}>
            {isSignUp && (
              <div className="form-group">
                <label className="form-label">Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Gupta"
                  className="form-input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                placeholder="Min 6 characters"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn-primary" style={{ marginTop: 12 }}>
              {isSignUp ? 'Sign Up' : 'Log In'}
            </button>
          </form>

          <p 
            style={{ textAlign: 'center', fontSize: 12, color: 'var(--text2)', marginTop: 16, cursor: 'pointer' }}
            onClick={() => setIsSignUp(!isSignUp)}
          >
            {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </p>
        </div>
      </div>
    )
  }

  // 2. Profile Screen (Authenticated state)
  const repPoints = profile?.reputation_points ?? 0
  const repTier = profile?.reputation_tier ?? 'Super Saver'

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px' }}>
      {/* Profile Header */}
      <div className="profile-card">
        <div className="profile-avatar">
          {profile?.display_name?.slice(0, 1).toUpperCase() || '👤'}
        </div>
        
        <h2 className="profile-name">{profile?.display_name || user.email}</h2>
        <span className="profile-badge">{repTier}</span>

        <div className="profile-stats">
          <div className="profile-stat" style={{ borderRight: '1px solid var(--border)' }}>
            <p style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--orange)' }}>
              {repPoints}
            </p>
            <p style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase' }}>Rep Points</p>
          </div>
          <div className="profile-stat">
            <p style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text)' }}>
              {bookmarks.length}
            </p>
            <p style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase' }}>Saved Deals</p>
          </div>
        </div>
      </div>

      {/* Wishlist Feed */}
      <div className="section-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <h2 className="section-title">⭐ Your Wishlist</h2>
        <span className="section-badge">{bookmarks.length} saved</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        {bookmarks.length > 0 ? (
          bookmarks.map(deal => <DealCard key={deal.id} deal={deal} />)
        ) : (
          <div className="empty" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)' }}>
            <div className="empty-icon">☆</div>
            <h3 className="empty-h">No saved deals</h3>
            <p className="empty-p">Click the Save button on deal cards to track them here.</p>
          </div>
        )}
      </div>

      {/* Logout button */}
      <button 
        onClick={handleLogout}
        className="btn-sm" 
        style={{ width: '100%', padding: 12, background: 'var(--surface2)', borderColor: 'var(--border)' }}
      >
        Log Out Account
      </button>
    </div>
  )
}
