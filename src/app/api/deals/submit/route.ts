import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { moderateDeal, autoClassifyCategory, calculateDealScore, generateDealSummary } from '@/lib/ai'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { title, url, currentPrice, originalPrice, imageUrl, categoryId, userId } = body

    // 1. Run AI Moderation (Agent 2 / 5)
    const moderation = moderateDeal({
      title,
      url,
      currentPrice: Number(currentPrice),
      originalPrice: originalPrice ? Number(originalPrice) : null
    })

    if (!moderation.isValid) {
      return NextResponse.json({ success: false, reason: moderation.reason }, { status: 400 })
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // 2. Auto-Classify Category if not selected (Agent 1 / 2)
    let finalCategoryId = Number(categoryId)
    if (!finalCategoryId || isNaN(finalCategoryId)) {
      const detectedSlug = await autoClassifyCategory(title)
      const { data: catData } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', detectedSlug)
        .single()
      if (catData) finalCategoryId = catData.id
    }

    // 3. Compute Deal Score and Summary
    const score = calculateDealScore({
      currentPrice: Number(currentPrice),
      originalPrice: originalPrice ? Number(originalPrice) : null,
      rating: 4.2, // default mock rating for new community posts
      reviewCount: 15
    })

    const summaryText = await generateDealSummary({
      title,
      currentPrice: Number(currentPrice),
      originalPrice: originalPrice ? Number(originalPrice) : null,
      discountPct: originalPrice ? Math.round(((Number(originalPrice) - Number(currentPrice)) / Number(originalPrice)) * 100) : null,
      sourceName: url.includes('amazon.in') ? 'Amazon India' : 'Flipkart'
    })

    // 4. Find Source ID
    const sourceSlug = url.includes('amazon.in') ? 'amazon' : 'flipkart'
    const { data: sourceData } = await supabase
      .from('sources')
      .select('id')
      .eq('slug', sourceSlug)
      .single()
    const sourceId = sourceData?.id || 1

    // 5. Insert Deal into DB
    const { data: deal, error: dealError } = await supabase
      .from('deals')
      .insert({
        title,
        affiliate_url: url,
        current_price: Number(currentPrice),
        original_price: originalPrice ? Number(originalPrice) : null,
        discount_pct: originalPrice ? Math.round(((Number(originalPrice) - Number(currentPrice)) / Number(originalPrice)) * 100) : null,
        image_url: imageUrl || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200', // fallback image
        category_id: finalCategoryId,
        source_id: sourceId,
        deal_score: score,
        description: summaryText,
        is_verified: true, // instantly verified since it passed moderation rules
        is_active: true,
        user_id: userId || null
      })
      .select('id')
      .single()

    if (dealError) {
      throw dealError
    }

    // 6. Award Reputation Points & Log Audit Trail
    if (userId) {
      // Award 10 points
      const { data: profile } = await supabase
        .from('users')
        .select('reputation_points')
        .eq('id', userId)
        .single()

      if (profile) {
        const nextPoints = (profile.reputation_points || 0) + 10
        
        // Define tier criteria
        let tier = 'Super Saver'
        if (nextPoints >= 100) tier = 'Power Contributor'
        else if (nextPoints >= 50) tier = 'Elite Hunter'
        else if (nextPoints >= 20) tier = 'Deal Hunter'

        await supabase
          .from('users')
          .update({
            reputation_points: nextPoints,
            reputation_tier: tier
          })
          .eq('id', userId)

        // Log reputation history
        await supabase.from('reputation_history').insert({
          user_id: userId,
          points: 10,
          action_type: 'deal_posted',
          deal_id: deal.id
        })
      }

      // Log system audit log
      await supabase.from('audit_logs').insert({
        user_id: userId,
        action: 'deal_submitted_community',
        target_table: 'deals',
        target_id: String(deal.id),
        details: { score, categoryId: finalCategoryId }
      })
    }

    return NextResponse.json({
      success: true,
      dealId: deal.id,
      message: 'Deal published successfully! You earned +10 Reputation Points.'
    })

  } catch (error: any) {
    console.error('Submission processing failed:', error)
    return NextResponse.json({ success: false, reason: error.message }, { status: 500 })
  }
}
