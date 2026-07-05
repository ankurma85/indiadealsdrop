'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

interface DealActionsProps {
  dealId: number
  initialUpvotes: number
  initialDownvotes: number
}

export default function DealActions({
  dealId,
  initialUpvotes,
  initialDownvotes
}: DealActionsProps) {
  const [upvotes, setUpvotes] = useState(initialUpvotes)
  const [downvotes, setDownvotes] = useState(initialDownvotes)
  const [userVote, setUserVote] = useState<'up' | 'down' | null>(null)
  const [isBookmarked, setIsBookmarked] = useState(false)

  // Load state from localStorage on mount (for $0 anonymous persistence)
  useEffect(() => {
    const savedVote = localStorage.getItem(`deal_vote_${dealId}`) as 'up' | 'down' | null
    const savedBookmark = localStorage.getItem(`deal_bookmark_${dealId}`) === 'true'
    
    if (savedVote) setUserVote(savedVote)
    if (savedBookmark) setIsBookmarked(true)
  }, [dealId])

  const handleVote = async (type: 'up' | 'down') => {
    let voteDiffUp = 0
    let voteDiffDown = 0
    let nextVote: 'up' | 'down' | null = type

    if (userVote === type) {
      // Undo vote
      nextVote = null
      if (type === 'up') voteDiffUp = -1
      else voteDiffDown = -1
    } else {
      // Change vote or add new vote
      if (type === 'up') {
        voteDiffUp = 1
        if (userVote === 'down') voteDiffDown = -1
      } else {
        voteDiffDown = 1
        if (userVote === 'up') voteDiffUp = -1
      }
    }

    // Update state instantly for fluid experience
    setUserVote(nextVote)
    setUpvotes(prev => Math.max(0, prev + voteDiffUp))
    setDownvotes(prev => Math.max(0, prev + voteDiffDown))

    // Save to localStorage
    if (nextVote) {
      localStorage.setItem(`deal_vote_${dealId}`, nextVote)
    } else {
      localStorage.removeItem(`deal_vote_${dealId}`)
    }

    // Call Supabase API
    try {
      const { data: userSession } = await supabase.auth.getSession()
      const userId = userSession?.session?.user?.id

      // Direct column increments in deals table
      await supabase
        .from('deals')
        .update({
          upvotes: Math.max(0, upvotes + voteDiffUp),
          downvotes: Math.max(0, downvotes + voteDiffDown)
        })
        .eq('id', dealId)

      // If logged in, track in votes log table
      if (userId) {
        if (nextVote) {
          await supabase.from('votes').upsert({
            user_id: userId,
            deal_id: dealId,
            vote_type: nextVote
          })
        } else {
          await supabase.from('votes').delete().eq('user_id', userId).eq('deal_id', dealId)
        }
      }
    } catch (err) {
      console.warn('Silent vote update failed:', err)
    }
  }

  const toggleBookmark = async () => {
    const nextBookmarkState = !isBookmarked
    setIsBookmarked(nextBookmarkState)
    localStorage.setItem(`deal_bookmark_${dealId}`, String(nextBookmarkState))

    try {
      const { data: userSession } = await supabase.auth.getSession()
      const userId = userSession?.session?.user?.id

      if (userId) {
        if (nextBookmarkState) {
          await supabase.from('bookmarks').insert({ user_id: userId, deal_id: dealId })
        } else {
          await supabase.from('bookmarks').delete().eq('user_id', userId).eq('deal_id', dealId)
        }
      }
    } catch (err) {
      console.warn('Bookmark sync failed:', err)
    }
  }

  return (
    <div className="deal-actions" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => handleVote('up')}
        className={`vote-btn${userVote === 'up' ? ' active-up' : ''}`}
        aria-label="Upvote deal"
      >
        ▲ {upvotes}
      </button>

      <button
        onClick={() => handleVote('down')}
        className={`vote-btn${userVote === 'down' ? ' active-down' : ''}`}
        aria-label="Downvote deal"
      >
        ▼ {downvotes}
      </button>

      <button
        onClick={toggleBookmark}
        className={`bookmark-btn${isBookmarked ? ' active' : ''}`}
        aria-label="Save to Wishlist"
      >
        {isBookmarked ? '★ Saved' : '☆ Save'}
      </button>
    </div>
  )
}
