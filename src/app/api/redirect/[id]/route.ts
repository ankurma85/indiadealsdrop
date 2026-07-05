import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { generateAffiliateLink } from '@/lib/affiliate'

// Server-side initialization of Supabase with service role key for bypassing RLS to record clicks
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const dealId = Number(id)

  if (isNaN(dealId)) {
    return new Response('Invalid Deal ID', { status: 400 })
  }

  // Parse search params for tracking optional user sessions
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('uid') || null

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  // 1. Fetch the deal info
  const { data: deal, error: dealError } = await supabase
    .from('deals')
    .select('id, affiliate_url, source_id, sources(slug)')
    .eq('id', dealId)
    .single()

  if (dealError || !deal) {
    console.error('Redirect failed - deal not found:', dealError)
    return new Response('Deal Not Found', { status: 404 })
  }

  // 2. Generate a tracking ID / click record
  const trackingId = `dp_clk_${Math.random().toString(36).substring(2, 11)}_${Date.now()}`

  try {
    // Write click to affiliate_clicks table in the background
    await supabase.from('affiliate_clicks').insert({
      deal_id: dealId,
      user_id: userId,
      tracking_id: trackingId,
      clicked_at: new Date().toISOString()
    })

    // Increment click counts on the deal
    await supabase.rpc('increment_deal_clicks', { deal_row_id: dealId })
  } catch (err) {
    // Log error but don't block redirection
    console.error('Logging click analytics failed:', err)
  }

  // 3. Transform url with affiliate params
  const sourceSlug = (deal.sources as any)?.slug || 'amazon'
  const trackedUrl = generateAffiliateLink(deal.affiliate_url, sourceSlug, trackingId)

  // 4. Perform redirect
  return NextResponse.redirect(trackedUrl, 302)
}
