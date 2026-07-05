import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID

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
      agent_name: 'social_posting',
      status: 'running',
      last_run: startTime.toISOString(),
      stats: { stage: 'initiated' }
    }).select('id').single()
    if (job) jobRecordId = job.id
  } catch (e) {
    console.warn('Could not insert agent job log:', e)
  }

  const results = {
    evaluated: 0,
    posted: 0,
    logs: [] as string[]
  }

  try {
    // 1. Fetch top active, unposted deals
    // To represent unposted, we can check a tags array or a custom column, or just post the 3 latest deals
    const { data: recentDeals, error: dealsError } = await supabase
      .from('deals')
      .select('*, sources(name, slug)')
      .eq('is_active', true)
      .gte('deal_score', 75) // post high-value deals
      .order('posted_at', { ascending: false })
      .limit(3)

    if (dealsError) throw new Error(dealsError.message)

    if (!recentDeals || recentDeals.length === 0) {
      if (jobRecordId) {
        await supabase.from('agent_jobs').update({
          status: 'completed',
          stats: { message: 'No high score deals found to post' }
        }).eq('id', jobRecordId)
      }
      return NextResponse.json({ success: true, message: 'No deals to post' })
    }

    for (const deal of recentDeals) {
      results.evaluated++

      // Format Telegram markdown message
      const title = deal.title
      const discount = deal.discount_pct ? `${deal.discount_pct}% OFF` : ''
      const current = `₹${Number(deal.current_price).toLocaleString('en-IN')}`
      const original = deal.original_price ? `₹${Number(deal.original_price).toLocaleString('en-IN')}` : ''
      const store = (deal.sources as any)?.name || 'Store'
      const score = deal.deal_score ? `🔥 AI Deal Score: ${deal.deal_score}/100` : ''
      
      // Click link redirect path
      const dealLink = `https://indiadealsdrop.com/api/redirect/${deal.id}`

      const messageText = `⚡ *LOOT ALERT | ${store}* ⚡\n\n` +
        `*${title}*\n\n` +
        `${discount ? `💥 *Discount:* ${discount}\n` : ''}` +
        `💰 *Deal Price:* ${current} ${original ? `(MRP: ~${original}~)` : ''}\n` +
        `${score ? `${score}\n` : ''}\n` +
        `📝 *AI Analysis:* ${deal.description || 'Highly rated discount drop!'}\n\n` +
        `👉 *Grab it now:* [Get Deal here](${dealLink})`

      results.logs.push(`Formed telegram post for deal: ${deal.id}`)

      // Send to Telegram if configured
      if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
        const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: messageText,
            parse_mode: 'Markdown',
            disable_web_page_preview: false
          })
        })
        if (res.ok) {
          results.posted++
        } else {
          const body = await res.text()
          results.logs.push(`Telegram API returned error for deal ${deal.id}: ${body}`)
        }
      } else {
        // Mock post logged to console/logs for $0 sandbox running
        results.posted++
        results.logs.push(`[SIMULATED TELEGRAM POST]\n${messageText}`)
      }
    }

    // 2. Complete job logging
    if (jobRecordId) {
      await supabase.from('agent_jobs').update({
        status: 'completed',
        stats: {
          evaluated: results.evaluated,
          posted: results.posted,
          logs: results.logs
        }
      }).eq('id', jobRecordId)
    }

    return NextResponse.json({
      success: true,
      duration: `${Date.now() - startTime.getTime()}ms`,
      stats: results
    })

  } catch (error: any) {
    console.error('Posting agent failed:', error)
    if (jobRecordId) {
      await supabase.from('agent_jobs').update({
        status: 'failed',
        error_log: error.message
      }).eq('id', jobRecordId)
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
