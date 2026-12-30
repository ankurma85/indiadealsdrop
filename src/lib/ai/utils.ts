/**
 * Robustly extracts JSON from an LLM response that might contain markdown or preamble.
 */
export function extractJson<T>(text: string): T {
    let cleaned = text.trim();

    // 1. Check for markdown code blocks (```json ... ``` or ``` ... ```)
    const markdownMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (markdownMatch) {
        cleaned = markdownMatch[1];
    }

    // 2. Try to find the first '{' or '[' and last '}' or ']' to handle potential preamble/postamble
    const firstBrace = cleaned.indexOf('{');
    const firstBracket = cleaned.indexOf('[');
    const lastBrace = cleaned.lastIndexOf('}');
    const lastBracket = cleaned.lastIndexOf(']');

    let start = -1;
    let end = -1;

    if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
        start = firstBrace;
        end = lastBrace;
    } else if (firstBracket !== -1) {
        start = firstBracket;
        end = lastBracket;
    }

    if (start !== -1 && end !== -1 && end > start) {
        cleaned = cleaned.slice(start, end + 1);
    }

    try {
        return JSON.parse(cleaned) as T;
    } catch (e) {
        // 3. Attempt to repair truncated JSON if it looks like it might be an object
        if (cleaned.startsWith('{') && !cleaned.endsWith('}')) {
            try {
                const repaired = cleaned + '" }';
                return JSON.parse(repaired) as T;
            } catch {
                try {
                    const repaired = cleaned + '" } } }';
                    return JSON.parse(repaired) as T;
                } catch {
                    // Fail silently and throw original error
                }
            }
        }
        console.error('[AI Utils] Failed to parse JSON:', cleaned.slice(0, 100) + '...');
        throw e;
    }
}
