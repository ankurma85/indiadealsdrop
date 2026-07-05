import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { calculateDealScore, generateDealSummary } from '@/lib/ai'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const webhookSecret = process.env.SCRAPER_WEBHOOK_SECRET!

type DealPayload = {
  title: string
  product_url: string
  price: number
  original_price?: number | null
  image_url?: string | null
  source: string
  category?: string | null
  coupon_code?: string | null
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { secret, deals } = body

    // Validate secret
    if (!secret || secret !== webhookSecret) {
      return NextResponse.json({ success: false, reason: 'Invalid secret' }, { status: 401 })
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    let insertedCount = 0
    let duplicateCount = 0

    for (const deal of deals as DealPayload[]) {
      // 1. Check for duplicates (same URL or very similar title)
      const { data: existingDeals } = await supabase
        .from('deals')
        .select('id')
        .or(`affiliate_url.eq.${deal.product_url},title.ilike.%${deal.title.slice(0, 50)}%`)
        .limit(1)

      if (existingDeals && existingDeals.length > 0) {
        duplicateCount++
        continue
      }

      // 2. Get source ID
      const { data: sourceData } = await supabase
        .from('sources')
        .select('id')
        .eq('slug', deal.source)
        .single()
      const sourceId = sourceData?.id || 1

      // 3. Get category ID
      let categoryId: number | null = null
      if (deal.category) {
        const { data: catData } = await supabase
          .from('categories')
          .select('id')
          .eq('slug', deal.category)
          .single()
        categoryId = catData?.id || null
      }

      // 4. Calculate discount percentage
      const discountPct = deal.original_price 
        ? Math.round(((deal.original_price - deal.price) / deal.original_price) * 100)
        : null

      // 5. AI Score and Summary
      const score = calculateDealScore({
        currentPrice: deal.price,
        originalPrice: deal.original_price || null,
        rating: 4.0,
        reviewCount: 10
      })

      const summaryText = await generateDealSummary({
        title: deal.title,
        currentPrice: deal.price,
        originalPrice: deal.original_price || null,
        discountPct,
        sourceName: deal.source
      })

      // 6. Insert deal - try with new columns first, fall back to without
      let insertedDeal: any = null
      let dealError: any = null
      
      // First try with all columns
      const insertData: any = {
        title: deal.title,
        affiliate_url: deal.product_url,
        current_price: deal.price,
        original_price: deal.original_price,
        discount_pct: discountPct,
        image_url: deal.image_url || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200',
        category_id: categoryId,
        source_id: sourceId,
        deal_score: score,
        description: summaryText,
        is_verified: true,
        is_active: true
      }
      
      // First try with new columns
      let result = await supabase
        .from('deals')
        .insert({
          ...insertData,
          is_bot: true,
          coupon_code: deal.coupon_code || null
        })
        .select('id')
        .single()
      
      insertedDeal = result.data
      dealError = result.error
      
      // If there was an error related to missing columns, try without them
      if (dealError && (dealError.message?.includes('coupon_code') || dealError.message?.includes('is_bot'))) {
        console.log('Falling back to insert without new columns')
        result = await supabase
          .from('deals')
          .insert(insertData)
          .select('id')
          .single()
        insertedDeal = result.data
        dealError = result.error
      }

      if (dealError) {
        console.error('Deal insert error:', dealError)
        continue
      }

      insertedCount++
    }

    // 7. Log agent job
    await supabase.from('agent_jobs').insert({
      agent_name: 'discovery',
      status: 'completed',
      stats: { deals_processed: deals.length, inserted: insertedCount, duplicates: duplicateCount }
    })

    return NextResponse.json({
      success: true,
      inserted: insertedCount,
      duplicates: duplicateCount
    })

  } catch (error: any) {
    console.error('Webhook processing failed:', error)
    return NextResponse.json({ success: false, reason: error.message }, { status: 500 })
  }
}
