import { NextResponse } from 'next/server'
import { getCategories } from '@/lib/categories'

// Public endpoint so client components (chips, submit form, sidebar) can read
// the DB-driven category list without access to the service-role key.
// getCategories() keeps a 5-minute in-memory cache, so newly promoted
// categories appear without a redeploy.
export async function GET() {
  try {
    const categories = await getCategories()
    return NextResponse.json({ categories })
  } catch (error) {
    console.error('[api/categories] Failed to load categories:', error)
    return NextResponse.json({ categories: [] }, { status: 500 })
  }
}
