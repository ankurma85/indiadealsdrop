import { createClient } from '@supabase/supabase-js'
import { Deal, Comment, AgentJob, User } from './types'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey)

// ── Fetch deals with optional category and sorting filter ─────────────
export type SortKey = 'latest' | 'popular' | 'discount' | 'price_asc' | 'price_desc' | 'rating' | 'brand'

export async function getDeals(
  category?: string,
  sort: SortKey = 'latest',
  limit = 50
): Promise<Deal[]> {
  let query = supabase
    .from('deals')
    .select('*, categories(id,name,slug,icon), sources(id,name,slug)')
    .eq('is_active', true)
    .gte('posted_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())

  // Category filter: resolve slug -> category_id, then filter on the FK column directly.
  // NOTE: .eq('categories.slug', value) does NOT work reliably in Supabase JS v2
  // for filtering on joined tables — it silently returns all rows.
  if (category && category !== 'all') {
    const { data: catRow, error: catErr } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', category)
      .single()

    if (catErr || !catRow) {
      console.warn(`getDeals: unknown category slug "${category}", returning empty`)
      return []
    }
    query = query.eq('category_id', catRow.id)
  }

  // Sorting
  switch (sort) {
    case 'popular':
      query = query.order('deal_score', { ascending: false }).order('posted_at', { ascending: false })
      break
    case 'discount':
      query = query.order('discount_pct', { ascending: false })
      break
    case 'price_asc':
      query = query.order('current_price', { ascending: true })
      break
    case 'price_desc':
      query = query.order('current_price', { ascending: false })
      break
    case 'rating':
      query = query.order('rating', { ascending: false }).order('review_count', { ascending: false })
      break
    case 'brand':
      query = query.order('title', { ascending: true })
      break
    default:
      query = query.order('posted_at', { ascending: false })
  }

  const { data, error } = await query.limit(limit)
  if (error) {
    console.error('getDeals error:', error)
    return []
  }
  return (data as Deal[]) ?? []
}

// ── Fetch single deal by id ───────────────────────────────
export async function getDeal(id: number): Promise<Deal | null> {
  const { data, error } = await supabase
    .from('deals')
    .select('*, categories(id,name,slug,icon), sources(id,name,slug)')
    .eq('id', id)
    .single()

  if (error) {
    console.error('getDeal error:', error)
    return null
  }
  return data as Deal
}

// ── Fetch featured deals ──────────────────────────────────
export async function getFeaturedDeals(limit = 8): Promise<Deal[]> {
  const { data, error } = await supabase
    .from('deals')
    .select('*, categories(id,name,slug,icon), sources(id,name,slug)')
    .eq('is_active', true)
    .gte('posted_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .gte('deal_score', 80)
    .order('deal_score', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('getFeaturedDeals error:', error)
    return []
  }
  return (data as Deal[]) ?? []
}

// ── Fetch deals by category ───────────────────────────────
export async function getDealsByCategory(slug: string, limit = 50): Promise<Deal[]> {
  // Resolve slug -> category_id first (see getDeals() for why .eq('categories.slug') is avoided)
  const { data: catRow, error: catErr } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', slug)
    .single()

  if (catErr || !catRow) {
    console.warn(`getDealsByCategory: unknown slug "${slug}"`)
    return []
  }

  const { data, error } = await supabase
    .from('deals')
    .select('*, categories(id,name,slug,icon), sources(id,name,slug)')
    .eq('is_active', true)
    .gte('posted_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .eq('category_id', catRow.id)
    .order('posted_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('getDealsByCategory error:', error)
    return []
  }
  return (data as Deal[]) ?? []
}

// ── Search deals ──────────────────────────────────────────
export async function searchDeals(query: string, limit = 30): Promise<Deal[]> {
  const { data, error } = await supabase
    .from('deals')
    .select('*, categories(id,name,slug,icon), sources(id,name,slug)')
    .eq('is_active', true)
    .gte('posted_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .ilike('title', `%${query}%`)
    .order('posted_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('searchDeals error:', error)
    return []
  }
  return (data as Deal[]) ?? []
}

// ── Fetch comments for a deal ─────────────────────────────
export async function getComments(dealId: number): Promise<Comment[]> {
  const { data, error } = await supabase
    .from('comments')
    .select('*, users(id, display_name, avatar_url)')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('getComments error:', error)
    return []
  }
  return (data as unknown as Comment[]) ?? []
}

// ── Insert a new comment ───────────────────────────────────
export async function insertComment(dealId: number, content: string, userId: string) {
  const { data, error } = await supabase
    .from('comments')
    .insert({
      deal_id: dealId,
      content,
      user_id: userId
    })
    .select()

  if (error) {
    throw error
  }
  return data
}

// ── Fetch user bookmarks/wishlist ──────────────────────────
export async function getUserBookmarks(userId: string): Promise<Deal[]> {
  const { data, error } = await supabase
    .from('bookmarks')
    .select('deal_id, deals(*, categories(id,name,slug,icon), sources(id,name,slug))')
    .eq('user_id', userId)

  if (error) {
    console.error('getUserBookmarks error:', error)
    return []
  }
  return (data?.map(b => b.deals) as unknown as Deal[]) || []
}

// ── Fetch agent jobs execution logs ───────────────────────
export async function getAgentJobs(): Promise<AgentJob[]> {
  const { data, error } = await supabase
    .from('agent_jobs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30)

  if (error) {
    console.error('getAgentJobs error:', error)
    return []
  }
  return (data as AgentJob[]) ?? []
}

// ── Stats ─────────────────────────────────────────────────
export async function getStats(): Promise<{ count: number; avgDiscount: number }> {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const { data, error } = await supabase
    .from('deals')
    .select('discount_pct')
    .eq('is_active', true)
    .gte('posted_at', today.toISOString())

  if (error || !data) return { count: 0, avgDiscount: 0 }

  const count = data.length
  const avgDiscount = count
    ? Math.round(data.reduce((s, d) => s + (d.discount_pct || 0), 0) / count)
    : 0

  return { count, avgDiscount }
}

// ── Get Current User ───────────────────────────────────────
export async function getCurrentUser(): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('getCurrentUser error:', error)
    return null
  }

  return data as User
}

// ── Check if Current User is Admin ─────────────────────────
export async function isCurrentUserAdmin(): Promise<boolean> {
  const user = await getCurrentUser()
  return user?.is_admin ?? false
}