/**
 * IndiaDealsDrop — Affiliate Tracking & Redirect Layer
 * Encapsulates affiliate link generators and tracking URL builders
 */

// Production tracking tag configuration
const AMAZON_TAG = 'indiadealsd0a-21'
const FLIPKART_AFFID = 'dealpilot'

/**
 * 1. Generate affiliate link from raw URL
 */
export function generateAffiliateLink(rawUrl: string, sourceSlug: string, clickTrackingId?: string): string {
  try {
    const url = new URL(rawUrl)

    // A. Amazon India (amazon.in)
    if (sourceSlug === 'amazon' || url.hostname.includes('amazon.in')) {
      // Remove existing tag if present, and add ours
      url.searchParams.set('tag', AMAZON_TAG)
      
      // If we have a click-specific sub-ID, we can add it to sub-tags or custom parameters
      if (clickTrackingId) {
        url.searchParams.set('ascsubtag', clickTrackingId)
      }
      
      // Clean up unnecessary tracking parameters to keep link clean
      const cleanParams = ['ref_', 'pf_rd_', 'qid', 'sr', 'keywords', 'smid']
      cleanParams.forEach(p => {
        // Find parameters that start with the prefix and delete them
        for (const key of Array.from(url.searchParams.keys())) {
          if (key.startsWith(p)) {
            url.searchParams.delete(key)
          }
        }
      })
      
      return url.toString()
    }

    // B. Flipkart (flipkart.com)
    if (sourceSlug === 'flipkart' || url.hostname.includes('flipkart.com')) {
      url.searchParams.set('affid', FLIPKART_AFFID)
      if (clickTrackingId) {
        url.searchParams.set('affExtParam1', clickTrackingId)
      }
      return url.toString()
    }

    // C. Future support for Admitad/Cuelinks wrappers
    // For other stores, wrap them in a Cuelinks redirect structure if available
    // e.g., https://linksynergy.com/deeplink?id=...&murl=encodeURIComponent(rawUrl)
    return rawUrl
  } catch (err) {
    console.error('Error formatting affiliate link:', err)
    return rawUrl
  }
}

/**
 * 2. Get local tracking redirect endpoint
 */
export function getLocalRedirectUrl(dealId: number, userId?: string): string {
  const base = `/api/redirect/${dealId}`
  if (userId) {
    return `${base}?uid=${userId}`
  }
  return base
}
