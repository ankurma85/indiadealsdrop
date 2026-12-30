import { CATEGORIES } from '../types';
import { aiRouter } from './router';
import { extractJson } from './utils';

export async function classifyDealCategory(title: string, description: string = ''): Promise<string> {
    const slugs = CATEGORIES.map(c => c.slug).filter(s => s !== 'all').join(', ');

    const prompt = `You are an expert Indian e-commerce product classifier.
Classify this deal into exactly one category slug.

Categories: ${slugs}

Rules:
- If the item is a water purifier, RO, or filter, classify it as "kitchen".
- If the item is protein powder or creatine, classify it as "sports".
- Choose the single most appropriate category.

Product Title: "${title}"
Product Description: "${description}"

Respond ONLY with a JSON object in this exact format:
{
  "category": "chosen_slug"
}`;

    try {
        const response = await aiRouter.routeRequest({
            taskCategory: 'text',
            prompt,
            quality: 'fast' // Fast is sufficient for simple classification
        });

        const parsed = extractJson<{ category: string }>(response.text);
        const slug = parsed.category?.trim().toLowerCase();

        if (slug && CATEGORIES.some(c => c.slug === slug)) {
            return slug;
        }

        console.warn(`[AI Classifier] Invalid slug returned: ${slug}, falling back to 'electronics'`);
        return 'electronics'; // Fallback
    } catch (error) {
        console.error(`[AI Classifier] Classification failed for "${title}":`, error);
        return 'electronics'; // Fallback
    }
}
