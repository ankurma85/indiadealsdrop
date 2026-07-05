/**
 * IndiaDealsDrop — Core AI Automation Layer
 * Implements Deal Scoring, Summarization, Auto-Classification, and Moderation
 */

import { CATEGORIES } from './types'

const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434'
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3'

// Helper to check if Ollama is available
async function isOllamaAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_HOST}/api/tags`, { signal: AbortSignal.timeout(1000) })
    return res.ok
  } catch {
    return false
  }
}

/**
 * 1. Proprietary AI Deal Scoring (0 - 100)
 */
export function calculateDealScore(params: {
  currentPrice: number
  originalPrice: number | null
  rating: number | null
  reviewCount: number | null
  popularityScore?: number // click-based velocity (0-10)
}): number {
  const { currentPrice, originalPrice, rating, reviewCount, popularityScore = 0 } = params

  let score = 0

  // A. Discount Strength (Max 45 points)
  if (originalPrice && originalPrice > currentPrice) {
    const discountPct = Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    // Scale discount: 10% discount = 10 pts, 50% discount = 40 pts, >=60% discount = 45 pts
    score += Math.min(45, Math.max(0, Math.round(discountPct * 0.8)))
  }

  // B. Product Rating Quality (Max 25 points)
  if (rating) {
    // Rating 3.5 = 10 pts, 4.0 = 15 pts, 4.5 = 22 pts, 5.0 = 25 pts
    const ratingScore = (rating - 3.0) * 12.5
    score += Math.min(25, Math.max(0, Math.round(ratingScore)))
  } else {
    score += 10 // default neutral rating score
  }

  // C. Review Volume / Trust Score (Max 15 points)
  if (reviewCount && reviewCount > 0) {
    // Logarithmic scale: 10 reviews = 3 pts, 100 reviews = 7 pts, 1000+ reviews = 15 pts
    const reviewScore = Math.log10(reviewCount) * 5
    score += Math.min(15, Math.max(0, Math.round(reviewScore)))
  }

  // D. Popularity / Click Velocity (Max 15 points)
  // Incorporates community votes and clicks
  score += Math.min(15, Math.max(0, popularityScore))

  return Math.min(100, Math.max(0, score))
}

/**
 * 2. Smart Categories Auto-Classification
 */
export async function autoClassifyCategory(title: string, description = ''): Promise<string> {
  const fullText = `${title} ${description}`.toLowerCase()

  // Keyword rules for immediate, fast matching
  const rules: { keys: string[]; slug: string }[] = [
    { keys: ['phone', 'mobile', 'iphone', 'samsung galaxy', 'oneplus', 'charger', 'buds', 'earphone', 'headphone', 'laptop', 'tablet', 'ipad', 'smartwatch', 'tv', 'television', 'monitor', 'keyboard', 'ssd', 'ram'], slug: 'electronics' },
    { keys: ['cooker', 'pan', 'induction', 'chimney', 'mixer', 'grinder', 'kettle', 'bottle', 'knife', 'spatula', 'tawa', 'juicer', 'toaster', 'oven', 'air fryer'], slug: 'kitchen' },
    { keys: ['shirt', 'tshirt', 'jeans', 'dress', 'kurta', 'saree', 'shoes', 'sneakers', 'jacket', 'hoodie', 'socks', 'watch', 'sunglasses', 'handbag', 'wallet'], slug: 'fashion' },
    { keys: ['sofa', 'curtain', 'bedsheet', 'pillow', 'rug', 'lamp', 'bulb', 'chair', 'table', 'shelf', 'hanger', 'clock', 'vase'], slug: 'home' },
    { keys: ['lipstick', 'shampoo', 'cream', 'serum', 'lotion', 'face wash', 'sunscreen', 'perfume', 'makeup', 'eyeliner', 'mascara', 'conditioner'], slug: 'beauty' },
    { keys: ['cricket', 'bat', 'ball', 'badminton', 'racket', 'dumbbells', 'treadmill', 'cycle', 'yoga mat', 'shoes', 'jersey', 'gym'], slug: 'sports' },
    { keys: ['book', 'novel', 'paperback', 'hardcover', 'comics', 'biography', 'textbook', 'encyclopedia'], slug: 'books' },
    { keys: ['toy', 'doll', 'puzzle', 'lego', 'board game', 'diaper', 'baby', 'stroller', 'action figure', 'cradle'], slug: 'toys' },
    { keys: ['tea', 'coffee', 'rice', 'oil', 'shampoo', 'soap', 'detergent', 'pasta', 'snack', 'chocolate', 'biscuit', 'almond', 'cashew'], slug: 'grocery' }
  ]

  for (const rule of rules) {
    if (rule.keys.some(key => fullText.includes(key))) {
      return rule.slug
    }
  }

  // If local Ollama is available, ask it to categorize
  if (await isOllamaAvailable()) {
    try {
      const slugs = CATEGORIES.map(c => c.slug).filter(s => s !== 'all').join(', ')
      const prompt = `Classify this product into one of the following categories: [${slugs}].
Title: "${title}"
Description: "${description}"
Response format: Output only the category slug, nothing else.`

      const res = await fetch(`${OLLAMA_HOST}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          prompt,
          stream: false
        })
      })
      if (res.ok) {
        const body = await res.json()
        const categorySlug = body.response.trim().toLowerCase()
        if (CATEGORIES.some(c => c.slug === categorySlug)) {
          return categorySlug
        }
      }
    } catch (err) {
      console.warn('Ollama classification failed, fell back to keyword rules:', err)
    }
  }

  return 'grocery' // default fallback category
}

/**
 * 3. AI Deal Summaries
 */
export async function generateDealSummary(params: {
  title: string
  currentPrice: number
  originalPrice: number | null
  discountPct: number | null
  sourceName: string
}): Promise<string> {
  const { title, currentPrice, originalPrice, discountPct, sourceName } = params

  // Fallback high-quality dynamic template summaries
  const templates = [
    `${title} is available at a significant markdown on ${sourceName}. Grab this premium item for just ₹${currentPrice.toLocaleString('en-IN')}${discountPct ? ` at a whopping ${discountPct}% off the regular retail price` : ''}.`,
    `Loot alert on ${sourceName}! The price of ${title} has crashed to ₹${currentPrice.toLocaleString('en-IN')}${originalPrice ? ` (MRP ₹${originalPrice.toLocaleString('en-IN')})` : ''}. Highly rated product with strong historical value scores.`,
    `A great discount has been detected! Save big on ${title} on ${sourceName}. Now selling for ₹${currentPrice.toLocaleString('en-IN')}, making it a highly competitive deal for tech and bargain hunters alike.`
  ]

  const fallbackSummary = templates[Math.floor(Math.random() * templates.length)]

  // Call Ollama if available
  if (await isOllamaAvailable()) {
    try {
      const prompt = `Write a short, engaging, 2-sentence marketing summary for this deal:
Product: "${title}"
Store: ${sourceName}
Current Price: ₹${currentPrice}
${originalPrice ? `Original Price: ₹${originalPrice}` : ''}
${discountPct ? `Discount: ${discountPct}% off` : ''}

Style: Sound professional, mention if it's a great value or lowest price.
Do not output HTML or markdown. Output only the short text.`

      const res = await fetch(`${OLLAMA_HOST}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          prompt,
          stream: false
        })
      })
      if (res.ok) {
        const body = await res.json()
        return body.response.trim()
      }
    } catch (err) {
      console.warn('Ollama summary generation failed:', err)
    }
  }

  return fallbackSummary
}

/**
 * 4. AI Moderation & Spam/Fraud Prevention
 */
export function moderateDeal(params: {
  title: string
  url: string
  currentPrice: number
  originalPrice: number | null
}): { isValid: boolean; reason?: string } {
  const { title, url, currentPrice, originalPrice } = params

  // A. URL Validation
  try {
    const parsedUrl = new URL(url)
    const allowedDomains = ['amazon.in', 'amazon.com', 'flipkart.com', 'myntra.com', 'nykaa.com', 'ajio.com', 'meesho.com']
    const isAllowed = allowedDomains.some(domain => parsedUrl.hostname.endsWith(domain))
    if (!isAllowed) {
      return { isValid: false, reason: 'Retailer domain not supported. Use Amazon, Flipkart, Myntra, etc.' }
    }
  } catch {
    return { isValid: false, reason: 'Invalid URL format.' }
  }

  // B. Fake Discount Check
  if (originalPrice && currentPrice >= originalPrice) {
    return { isValid: false, reason: 'Current price must be strictly less than the original retail price.' }
  }

  // C. Title check for obvious spam keywords
  const spamKeywords = ['earn money', 'get rich', 'casino', 'free cash', 'hack', 'crack', 'viagra', 'adult', 'click here now']
  const lowerTitle = title.toLowerCase()
  if (spamKeywords.some(keyword => lowerTitle.includes(keyword))) {
    return { isValid: false, reason: 'Suspicious title flagged as promotional spam or policy abuse.' }
  }

  // D. Price validation boundaries
  if (currentPrice <= 0) {
    return { isValid: false, reason: 'Current price must be positive.' }
  }

  return { isValid: true }
}

/**
 * 5. Title & SEO Metadata generator
 */
export function generateSEOMetadata(title: string, summary: string) {
  const seoTitle = `${title.slice(0, 50)}... | IndiaDealsDrop`
  const seoDesc = `${summary.slice(0, 150)}... Discover more cashback, loot prices, and daily coupons on IndiaDealsDrop.`
  return { seoTitle, seoDesc }
}
