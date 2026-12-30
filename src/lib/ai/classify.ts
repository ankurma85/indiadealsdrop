import { getCategorySlugs } from '../categories'
import { aiRouter } from './router';
import { extractJson } from './utils';

export interface ClassificationResult {
    category: string                 // existing slug, or 'all' if none fit
    suggestedNew: { slug: string; name: string } | null  // non-null only
                                                           // when the model
                                                           // found no good
                                                           // existing fit
}

export async function classifyDealCategory(title: string, description: string = ''): Promise<ClassificationResult> {
    const slugs = await getCategorySlugs();

    const prompt = `You are an expert Indian e-commerce product classifier.

Existing categories: ${slugs.join(', ')}

Rules:
- If the item is a water purifier, RO, or filter, classify it as "kitchen".
- If the item is protein powder, whey, or creatine (gym/fitness supplements), classify it as "sports".
- Prefer an existing category whenever it's a reasonable fit, even if imperfect.
- Only if NONE of the existing categories fit reasonably well, suggest ONE new category
  (a short slug, lowercase, hyphenated if needed, and a human-readable name).

Product Title: "${title}"
Product Description: "${description}"

Respond ONLY with a JSON object in this exact format:
{
  "category": "best_existing_slug_or_null",
  "suggested_new_category": { "slug": "new_slug", "name": "New Category Name" } or null
}`;

    try {
        const response = await aiRouter.routeRequest({
            taskCategory: 'text',
            prompt,
            quality: 'fast'
        });

        const parsed = extractJson<{
            category: string | null
            suggested_new_category: { slug: string; name: string } | null
        }>(response.text);

        const slug = parsed.category?.trim().toLowerCase();

        if (slug && slug !== 'null' && slugs.includes(slug)) {
            return { category: slug, suggestedNew: null };
        }

        if (parsed.suggested_new_category?.slug && parsed.suggested_new_category?.name) {
            return {
                category: 'all', // deal is never lost — lands in 'all' until promoted
                suggestedNew: {
                    slug: parsed.suggested_new_category.slug.trim().toLowerCase().replace(/\s+/g, '-'),
                    name: parsed.suggested_new_category.name.trim(),
                },
            };
        }

        console.warn(`[AI Classifier] No usable category or suggestion for "${title}", using 'all'`);
        return { category: 'all', suggestedNew: null };
    } catch (error) {
        console.error(`[AI Classifier] Classification failed for "${title}":`, error);
        return { category: 'all', suggestedNew: null };
    }
}