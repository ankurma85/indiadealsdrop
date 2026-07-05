import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Mock discovery source feeds for testing
const SAMPLE_DISCOVERIES = [
  {
    title: 'Apple iPhone 15 (128 GB) - Black',
    asin: 'B0CHX1W1Y2',
    current_price: 64999.00,
    original_price: 79900.00,
    discount_pct: 18,
    affiliate_url: 'https://www.amazon.in/dp/B0CHX1W1Y2',
    source_slug: 'amazon',
    category_slug: 'electronics',
    rating: 4.6,
    review_count: 5320,
    image_url: 'https://images-eu.ssl-images-amazon.com/images/I/71657TiFeHL._AC_UL450_SR450,320_.jpg'
  },
  {
    title: 'Sony WH-1000XM4 Noise Cancelling Wireless Headphones',
    asin: 'B08C5FM5JC',
    current_price: 19990.00,
    original_price: 29990.00,
    discount_pct: 33,
    affiliate_url: 'https://www.amazon.in/dp/B08C5FM5JC',
    source_slug: 'amazon',
    category_slug: 'electronics',
    rating: 4.5,
    review_count: 12450,
    image_url: 'https://images-eu.ssl-images-amazon.com/images/I/71o8Q5ggVXL._AC_UL450_SR450,320_.jpg'
  },
  {
    title: 'Puma Men Running Shoes - Dynamic Fit',
    asin: 'B0CJR7182N',
    current_price: 1899.00,
    original_price: 4999.00,
    discount_pct: 62,
    affiliate_url: 'https://www.flipkart.com/puma-men-shoes/p/itm129',
    source_slug: 'flipkart',
    category_slug: 'fashion',
    rating: 4.1,
    review_count: 320,
    image_url: 'https://rukminim2.flixcart.com/image/312/312/xif0q/shoe/g/i/p/-original-imaghru6y8uhphzh.jpeg'
  },
  {
    title: 'Milton Thermosteel Duo Deluxe Flask, 1000ml',
    asin: 'B00F2E2L78',
    current_price: 999.00,
    original_price: 1390.00,
    discount_pct: 28,
    affiliate_url: 'https://www.amazon.in/dp/B00F2E2L78',
    source_slug: 'amazon',
    category_slug: 'kitchen',
    rating: 4.3,
    review_count: 85200,
    image_url: 'https://images-eu.ssl-images-amazon.com/images/I/61y8wZ2qJOL._AC_UL450_SR450,320_.jpg'
  }
]

export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization')
  
  // Security protection: simple token gating for cron tasks (e.g. run via GitHub Actions)
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  const startTime = new Date()

  // Track agent execution job
  let jobRecordId: number | null = null
  try {
    const { data: job } = await supabase.from('agent_jobs').insert({
      agent_name: 'discovery',
      status: 'running',
      last_run: startTime.toISOString(),
      stats: { stage: 'initiated' }
    }).select('id').single()
    if (job) jobRecordId = job.id
  } catch (e) {
    console.warn('Could not insert agent job log:', e)
  }

  const results = {
    checked: 0,
    added: 0,
    errors: [] as string[]
  }

  try {
    // 1. Fetch source identifiers
    const { data: sources } = await supabase.from('sources').select('id, slug')
    const { data: categories } = await supabase.from('categories').select('id, slug')

    const sourceMap = new Map(sources?.map(s => [s.slug, s.id]) || [])
    const catMap = new Map(categories?.map(c => [c.slug, c.id]) || [])

    // 2. Discover potential deals
    for (const item of SAMPLE_DISCOVERIES) {
      results.checked++
      const sourceId = sourceMap.get(item.source_slug) || 1
      const categoryId = catMap.get(item.category_slug) || 1

      // Store in 'deals' as UNVERIFIED (is_verified = false) for moderation check later
      const { data, error } = await supabase.from('deals').insert({
        title: item.title,
        asin: item.asin,
        current_price: item.current_price,
        original_price: item.original_price,
        discount_pct: item.discount_pct,
        affiliate_url: item.affiliate_url,
        image_url: item.image_url,
        rating: item.rating,
        review_count: item.review_count,
        source_id: sourceId,
        category_id: categoryId,
        is_verified: false, // will be validated by validation agent
        is_active: false    // hidden from feed until validation passes
      }).select('id').single()

      if (error) {
        // Handle constraint or duplication failures elegantly
        if (error.code === '23505') {
          // Duplicate key (already crawled)
          continue
        }
        results.errors.push(`Failed inserting ${item.title}: ${error.message}`)
      } else {
        results.added++
      }
    }

    // 3. Update agent job logger to completed
    if (jobRecordId) {
      await supabase.from('agent_jobs').update({
        status: 'completed',
        stats: {
          deals_crawled: results.checked,
          deals_queued: results.added,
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
    console.error('Discovery agent failed:', error)
    if (jobRecordId) {
      await supabase.from('agent_jobs').update({
        status: 'failed',
        error_log: error.message
      }).eq('id', jobRecordId)
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
