export interface Deal {
  id: number
  asin: string | null
  title: string
  description: string | null
  image_url: string | null
  current_price: number
  original_price: number | null
  discount_pct: number | null
  currency: string
  affiliate_url: string
  short_url: string | null
  rating: number | null
  review_count: number | null
  deal_score: number | null
  is_free_delivery: boolean
  is_featured: boolean
  is_active: boolean
  upvotes: number
  downvotes: number
  click_count: number
  view_count: number
  user_id: string | null
  posted_at: string
  created_at: string
  is_bot: boolean
  coupon_code: string | null
  categories: Category | null
  sources: Source | null
  comments?: Comment[]
  votes?: Vote[]
}

export interface Category {
  id: number
  slug: string
  name: string
  icon: string | null
  sort_order: number
}

export interface Source {
  id: number
  slug: string
  name: string
  logo_url: string | null
}

export interface User {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  preferences: Record<string, any>
  reputation_points: number
  reputation_tier: 'Deal Hunter' | 'Elite Hunter' | 'Super Saver' | 'Power Contributor'
  is_admin: boolean
  created_at: string
}

export interface Product {
  id: number
  asin: string | null
  sku: string | null
  title: string
  brand: string | null
  image_url: string | null
  category_id: number | null
  retailer_id: number | null
  rating: number | null
  review_count: number
  created_at: string
}

export interface Vote {
  id: number
  user_id: string
  deal_id: number
  vote_type: 'up' | 'down'
  created_at: string
}

export interface Comment {
  id: number
  user_id: string
  deal_id: number
  parent_id: number | null
  content: string
  created_at: string
  users?: Partial<User> | null
}

export interface Notification {
  id: number
  user_id: string
  type: string
  title: string
  message: string
  is_read: boolean
  read_at: string | null
  created_at: string
}

export interface AgentJob {
  id: number
  agent_name: 'discovery' | 'validation' | 'social_posting'
  status: 'running' | 'completed' | 'failed'
  last_run: string
  stats: Record<string, any>
  error_log: string | null
  created_at: string
}

export interface AffiliateClick {
  id: number
  deal_id: number
  user_id: string | null
  clicked_at: string
  converted_at: string | null
  revenue: number
  commission: number
  tracking_id: string | null
  converted: boolean
}

export const CATEGORIES = [
  { slug: 'all',         name: 'All Deals',   icon: '🔥' },
  { slug: 'electronics', name: 'Electronics', icon: '📱' },
  { slug: 'kitchen',     name: 'Kitchen',     icon: '🍳' },
  { slug: 'fashion',     name: 'Fashion',     icon: '👗' },
  { slug: 'home',        name: 'Home',        icon: '🏠' },
  { slug: 'beauty',      name: 'Beauty',      icon: '💄' },
  { slug: 'sports',      name: 'Sports',      icon: '⚽' },
  { slug: 'books',       name: 'Books',       icon: '📚' },
  { slug: 'toys',        name: 'Toys',        icon: '🧸' },
  { slug: 'grocery',     name: 'Grocery',     icon: '🛒' },
] as const

export type CategorySlug = typeof CATEGORIES[number]['slug']