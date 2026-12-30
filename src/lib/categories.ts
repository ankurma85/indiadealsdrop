/**
 * 
 * Replaces the hardcoded CATEGORIES array in types.ts as the source of
 * truth. Categories now live ONLY in the Supabase `categories` table —
 * adding one (manually, or via the self-healing promotion job) requires
 * zero code changes and zero deploys, since every caller reads through
 * this function.
 *
 * Cached in-memory for 5 minutes per server instance to avoid hitting
 * the DB on every classification call, while still picking up newly
 * promoted categories within minutes rather than requiring a redeploy.
 */
import { createClient } from '@supabase/supabase-js'

export interface CategoryRow {
  id: number
  slug: string
  name: string
  icon: string | null
  sort_order: number
}

let cache: { data: CategoryRow[]; expiresAt: number } | null = null
const TTL_MS = 5 * 60 * 1000 // 5 minutes

export async function getCategories(forceRefresh = false): Promise<CategoryRow[]> {
  if (!forceRefresh && cache && cache.expiresAt > Date.now()) {
    return cache.data
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data, error } = await supabase
    .from('categories')
    .select('id, slug, name, icon, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error || !data) {
    console.error('[getCategories] Failed to fetch from DB, using stale cache if available:', error)
    // Fail safe: serve stale cache rather than crashing classification/UI
    if (cache) return cache.data
    throw new Error('Could not load categories and no cache available')
  }

  cache = { data, expiresAt: Date.now() + TTL_MS }
  return data
}

export async function getCategorySlugs(forceRefresh = false): Promise<string[]> {
  const cats = await getCategories(forceRefresh)
  return cats.map(c => c.slug).filter(s => s !== 'all')
}