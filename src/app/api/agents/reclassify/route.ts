import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { autoClassifyCategory } from '@/lib/ai'
import { isCurrentUserAdmin } from '@/lib/supabase'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

/**
 * POST /api/agents/reclassify
 *
 * Admin-only endpoint that loops through all deals with:
 *   - category_id = NULL, OR
 *   - (optionally) category_id pointing to 'grocery' as a likely misclassification
 *
 * and re-runs autoClassifyCategory() against the title for each one.
 *
 * Body (optional):
 *   { "includeGrocery": true }  — also re-classify deals currently in grocery
 *   { "dryRun": true }          — preview changes without writing to DB
 */
export async function POST(request: Request) {
  try {
    // Admin guard
    const isAdmin = await isCurrentUserAdmin()
    if (!isAdmin) {
      return NextResponse.json({ success: false, reason: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json().catch(() => ({}))
    const dryRun: boolean = body.dryRun === true
    const includeGrocery: boolean = body.includeGrocery === true

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // 1. Fetch all categories to build slug→id map
    const { data: categories, error: catErr } = await supabase
      .from('categories')
      .select('id, slug')
    if (catErr || !categories) {
      return NextResponse.json({ success: false, reason: 'Failed to load categories' }, { status: 500 })
    }
    const slugToId = Object.fromEntries(categories.map(c => [c.slug, c.id]))
    const groceryId = slugToId['grocery'] ?? null

    // 2. Build query — target NULL categories always; optionally also grocery
    let query = supabase
      .from('deals')
      .select('id, title, category_id')
      .eq('is_active', true)

    if (includeGrocery && groceryId) {
      query = query.or(`category_id.is.null,category_id.eq.${groceryId}`)
    } else {
      query = query.is('category_id', null)
    }

    const { data: deals, error: dealErr } = await query.limit(500)
    if (dealErr || !deals) {
      return NextResponse.json({ success: false, reason: 'Failed to load deals' }, { status: 500 })
    }

    // 3. Reclassify each deal
    const results: { id: number; title: string; oldSlug: string | null; newSlug: string; changed: boolean }[] = []
    let updatedCount = 0

    for (const deal of deals) {
      const oldCatId = deal.category_id
      const oldSlug = oldCatId
        ? (categories.find(c => c.id === oldCatId)?.slug ?? null)
        : null

      const newSlug = await autoClassifyCategory(deal.title)
      const newCatId = slugToId[newSlug] ?? null
      const changed = newCatId !== oldCatId

      results.push({ id: deal.id, title: deal.title.slice(0, 60), oldSlug, newSlug, changed })

      if (changed && !dryRun && newCatId) {
        await supabase
          .from('deals')
          .update({ category_id: newCatId })
          .eq('id', deal.id)
        updatedCount++
      }
    }

    return NextResponse.json({
      success: true,
      dryRun,
      total: deals.length,
      updated: dryRun ? 0 : updatedCount,
      willUpdate: results.filter(r => r.changed).length,
      preview: results.slice(0, 50), // cap preview at 50 rows
    })
  } catch (error: any) {
    console.error('Reclassify agent error:', error)
    return NextResponse.json({ success: false, reason: error.message }, { status: 500 })
  }
}
