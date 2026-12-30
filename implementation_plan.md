# AI-Driven Category Classification Engine

Replace the static `CATEGORY_KEYWORD_MAP` in `ai.ts` with a context-aware AI engine adapted from ViralRadar's multi-provider router — no hardcoded keywords, pure semantic understanding.

## Open Questions

> [!IMPORTANT]
> **Does IndiaDealsDrop need fallback providers (Groq, OpenRouter, etc.), or is Gemini-only sufficient?**
> ViralRadar's router supports 8+ providers with automatic failover. For IndiaDealsDrop we only have `GEMINI_API_KEY` in `.env.local` right now. The plan defaults to Gemini-only with an architecture that makes adding more providers trivial later.

> [!IMPORTANT]
> **The ViralRadar `configManager` reads live API keys from Firestore.** IndiaDealsDrop has no equivalent database for AI config. The plan reads keys from environment variables directly (simpler, no migration needed).

---

## What's Reusable from ViralRadar

| ViralRadar Component | Reuse Strategy |
|---|---|
| `lib/ai/adapters/base.ts` — `BaseProvider` | **Copy as-is.** Circuit breaker, key rotation, health tracking — zero changes needed. |
| `lib/ai/adapters/gemini.ts` — `GeminiProvider` | **Adapt.** Remove Firestore config-manager dependency; load key from `process.env.GEMINI_API_KEY`. |
| `lib/ai/router.ts` — `AIRouter` | **Adapt.** Strip Firestore dynamic-provider sync; simplify to Gemini-only (extensible later). |
| `lib/ai/utils.ts` — `extractJson()` | **Copy as-is.** Robust JSON extraction from markdown-wrapped LLM output. |

---

## What's NOT Reused (IndiaDealsDrop-specific)

- `config-manager.ts` — Firestore-dependent, replaced by ENV vars
- `transformers/` — ViralRadar-specific video analysis transforms
- `prompts.ts` — YouTube video prompts, replaced by a new deal classification prompt

---

## Proposed Changes

### New AI Engine Module

#### [NEW] `src/lib/ai/base-provider.ts`
- Direct copy of ViralRadar's `BaseProvider` (circuit breaker, key rotation, health tracking, stats).

#### [NEW] `src/lib/ai/types.ts`
- Defines `AIRequest`, `AIResponse`, `LLMProvider`, `TaskCategory` for IndiaDealsDrop.
- Simpler than ViralRadar (no video/audio task types — just `text`).

#### [NEW] `src/lib/ai/providers/gemini.ts`
- Adapted from ViralRadar's `GeminiProvider`.
- **Key change**: reads `process.env.GEMINI_API_KEY` directly (no `configManager`).
- Uses `@google/genai` SDK (already installed in ViralRadar; needs adding to IndiaDealsDrop).

#### [NEW] `src/lib/ai/router.ts`
- Simplified version of ViralRadar's `AIRouter`.
- Manages `GeminiProvider` (+ easy to add more later).
- Exposes `aiRouter.routeRequest(prompt)` → `string`.

#### [NEW] `src/lib/ai/classify.ts`
- **The key new function**: `classifyDealCategory(title, description)`.
- Builds a precise classification prompt using full deal context (title + description).
- Calls `aiRouter.routeRequest()` and validates the returned slug against `CATEGORIES`.
- Handles graceful fallback to `'electronics'` if the AI returns an invalid slug.

---

### Modifications to Existing Files

#### [MODIFY] [ai.ts](file:///c:/projects/indiadealsdrop/src/lib/ai.ts)
- **Remove** the entire `CATEGORY_KEYWORD_MAP` constant and the Pass 1 keyword-scoring logic inside `autoClassifyCategory`.
- **Remove** the manual Gemini `fetch()` call in Pass 2.
- **Remove** the Ollama fallback in Pass 3.
- **Replace** the entire function body with a single call: `return classifyDealCategory(title, description)`.
- The function signature stays the same so no callers need to change.

---

### Package Dependency

#### [MODIFY] [package.json](file:///c:/projects/indiadealsdrop/package.json)
- Add `"@google/genai": "^1.0.0"` to `dependencies`. ViralRadar already uses this SDK.

---

## How Classification Will Work

```
autoClassifyCategory(title, description)
          │
          ▼
  classifyDealCategory()
          │
          ▼ builds prompt:
  "You are an expert Indian e-commerce product classifier.
   Classify this deal into exactly one category slug.
   Categories: electronics | kitchen | fashion | home | beauty | sports | books | toys | grocery
   Title: {title}
   Description: {description}
   Rules: Water purifiers → kitchen. Protein powder → sports. etc.
   Respond with ONLY the slug."
          │
          ▼
    aiRouter.routeRequest()
          │
          ├── GeminiProvider (gemini-2.0-flash → gemini-1.5-flash fallback)
          │   Circuit breaker + key rotation from BaseProvider
          │
          ▼
    validate slug ∈ CATEGORIES
          │
          ├─ valid → return slug
          └─ invalid/error → return 'electronics'
```

## Verification Plan

### Manual Verification
- Test `autoClassifyCategory('Water Purifier RO System', 'Kent brand water purifier...')` → should return `kitchen`
- Test `autoClassifyCategory('Mi Earbuds Pro', null)` → should return `electronics`
- Test `autoClassifyCategory('Saree', 'Beautiful silk saree for women')` → should return `fashion`
- Run the scraper in dry-run mode: `python main.py --dry-run` and check assigned categories.
