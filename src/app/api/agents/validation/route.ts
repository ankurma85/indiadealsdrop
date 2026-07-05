import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { calculateDealScore, moderateDeal, generateDealSummary } from '@/lib/ai'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  const startTime = new Date()

  let jobRecordId: number | null = null
  try {
    const { data: job } = await supabase.from('agent_jobs').insert({
      agent_name: 'validation',
      status: 'running',
      last_run: startTime.toISOString(),
      stats: { stage: 'fetch_pending' }
    }).select('id').single()
    if (job) jobRecordId = job.id
  } catch (e) {
    console.warn('Could not insert agent job log:', e)
  }

  const results = {
    processed: 0,
    published: 0,
    rejected: 0,
    duplicates: 0,
    errors: [] as string[]
  }

  try {
    // 1. Fetch unverified deals (is_verified = false)
    const { data: pendingDeals, error: pendingError } = await supabase
      .from('deals')
      .select('*, sources(name, slug)')
      .eq('is_verified', false)
      .limit(20)

    if (pendingError) {
      throw new Error(`Failed to fetch pending deals: ${pendingError.message}`)
    }

    if (!pendingDeals || pendingDeals.length === 0) {
      // Complete job directly
      if (jobRecordId) {
        await supabase.from('agent_jobs').update({
          status: 'completed',
          stats: { processed: 0, message: 'No pending deals to validate' }
        }).eq('id', jobRecordId)
      }
      return NextResponse.json({ success: true, message: 'No pending deals to validate' })
    }

    // 2. Validate, de-duplicate, score and summarize each deal
    for (const deal of pendingDeals) {
      results.processed++

      // A. Moderate Check (Agent 2)
      const moderation = moderateDeal({
        title: deal.title,
        url: deal.affiliate_url,
        currentPrice: Number(deal.current_price),
        originalPrice: deal.original_price ? Number(deal.original_price) : null
      })

      if (!moderation.isValid) {
        results.rejected++
        // Mark as moderated out (verified but inactive)
        await supabase.from('deals').update({
          is_verified: true,
          is_active: false,
          description: `Rejected by AI Moderation: ${moderation.reason}`
        }).eq('id', deal.id)
        continue
      }

      // B. Duplicate Check (Agent 3)
      // Check for same ASIN or title similarity in active deals
      let isDuplicate = false
      if (deal.asin) {
        const { data: dupAsin } = await supabase
          .from('deals')
          .select('id')
          .eq('asin', deal.asin)
          .eq('is_active', true)
          .neq('id', deal.id)
          .limit(1)

        if (dupAsin && dupAsin.length > 0) {
          isDuplicate = true
        }
      }

      if (!isDuplicate) {
        // Search for similar titles using direct text query matches
        const cleanTitle = deal.title.split(' ').slice(0, 4).join(' ') // first 4 words
        const { data: dupTitle } = await supabase
          .from('deals')
          .select('id')
          .ilike('title', `%${cleanTitle}%`)
          .eq('is_active', true)
          .neq('id', deal.id)
          .limit(1)

        if (dupTitle && dupTitle.length > 0) {
          isDuplicate = true
        }
      }

      if (isDuplicate) {
        results.duplicates++
        // Mark as verified but duplicate (inactive)
        await supabase.from('deals').update({
          is_verified: true,
          is_active: false,
          description: 'Flagged as duplicate deal.'
        }).eq('id', deal.id)
        continue
      }

      // C. Scoring (AI Scoring Model)
      const score = calculateDealScore({
        currentPrice: Number(deal.current_price),
        originalPrice: deal.original_price ? Number(deal.original_price) : null,
        rating: deal.rating ? Number(deal.rating) : null,
        reviewCount: deal.review_count ? Number(deal.review_count) : null
      })

      // D. Generate Summary (Agent 4)
      const sourceName = (deal.sources as any)?.name || 'Retailer'
      const aiSummary = await generateDealSummary({
        title: deal.title,
        currentPrice: Number(deal.current_price),
        originalPrice: deal.original_price ? Number(deal.original_price) : null,
        discountPct: deal.discount_pct,
        sourceName
      })

      // E. Approve and Publish!
      const { error: publishError } = await supabase
        .from('deals')
        .update({
          deal_score: score,
          description: aiSummary,
          is_verified: true,
          is_active: true, // Show in main feed!
          posted_at: new Date().toISOString()
        })
        .eq('id', deal.id)

      if (publishError) {
        results.errors.push(`Failed to publish deal ${deal.id}: ${publishError.message}`)
      } else {
        results.published++
      }
    }

    // 3. Complete job logging
    if (jobRecordId) {
      await supabase.from('agent_jobs').update({
        status: 'completed',
        stats: {
          processed: results.processed,
          published: results.published,
          rejected: results.rejected,
          duplicates: results.duplicates,
          errors: results.errors.length
        }
      }).eq('id', jobRecordId)
    }

    return NextResponse.json({
      success: true,
      duration: `${Date.now() - startTime.getTime()}ms`,
      stats: results
    })

  } catch (error: any) {
    console.error('Validation agent failed:', error)
    if (jobRecordId) {
      await supabase.from('agent_jobs').update({
        status: 'failed',
        error_log: error.message
      }).eq('id', jobRecordId)
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
