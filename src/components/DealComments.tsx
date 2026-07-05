'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Comment } from '@/lib/types'

interface DealCommentsProps {
  dealId: number
  initialComments: Comment[]
}

export default function DealComments({ dealId, initialComments }: DealCommentsProps) {
  const [comments, setComments] = useState<Comment[]>(initialComments)
  const [newComment, setNewComment] = useState('')
  const [user, setUser] = useState<any>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    // Check for authenticated user
    supabase.auth.getSession().then(({ data }) => {
      setUser(data?.session?.user ?? null)
    })

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return

    setIsSubmitting(true)
    setError('')

    const tempId = Date.now()
    const commentText = newComment.trim()

    // 1. If user is logged in, sync with Supabase
    if (user) {
      try {
        const { data, error: insertError } = await supabase
          .from('comments')
          .insert({
            deal_id: dealId,
            user_id: user.id,
            content: commentText
          })
          .select('*, users(id, display_name, avatar_url)')
          .single()

        if (insertError) throw insertError

        setComments(prev => [...prev, data as unknown as Comment])
        setNewComment('')
      } catch (err: any) {
        console.error('Failed to post comment:', err)
        setError('Could not submit comment. Please try again.')
      } finally {
        setIsSubmitting(false)
      }
    } else {
      // 2. Guest posting simulation (resilient $0 fallback)
      const guestComment: Comment = {
        id: tempId,
        deal_id: dealId,
        user_id: 'guest',
        parent_id: null,
        content: commentText,
        created_at: new Date().toISOString(),
        users: {
          display_name: 'Deal Hunter (Guest)',
          avatar_url: null
        }
      }

      // Simulate network latency
      setTimeout(() => {
        setComments(prev => [...prev, guestComment])
        setNewComment('')
        setIsSubmitting(false)
      }, 400)
    }
  }

  const formatCommentDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="comments-section">
      <h3 className="section-title" style={{ fontSize: 15, marginBottom: 12 }}>
        Discussion ({comments.length})
      </h3>

      {error && <div className="alert-error">{error}</div>}

      {/* Comment Form */}
      <form onSubmit={handleSubmit} style={{ marginBottom: 16 }}>
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Share your thoughts or coupon codes..."
          className="form-textarea"
          style={{ fontSize: 13, minHeight: 60, marginBottom: 8 }}
          required
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ fontSize: 12, padding: '8px 16px', width: 'auto' }}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Posting...' : user ? 'Post Comment' : 'Post as Guest'}
        </button>
      </form>

      {/* Comments List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {comments.length > 0 ? (
          comments.map((comment) => (
            <div key={comment.id} className="comment-item">
              <div className="comment-header">
                <span className="comment-author">
                  {comment.users?.display_name || 'Anonymous Hunter'}
                </span>
                <span suppressHydrationWarning>{formatCommentDate(comment.created_at)}</span>
              </div>
              <div className="comment-body">{comment.content}</div>
            </div>
          ))
        ) : (
          <p style={{ fontSize: 12, color: 'var(--text3)', textAlign: 'center', padding: '12px 0' }}>
            No comments yet. Be the first to start the discussion!
          </p>
        )}
      </div>
    </div>
  )
}
