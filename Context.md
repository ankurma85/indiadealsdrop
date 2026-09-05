# IndiaDealsDrop — Project Context & Memory

IndiaDealsDrop is an AI-first affiliate deal discovery platform that discovers, validates, scores, and publishes the best e-commerce deals in India (Amazon, Flipkart, Myntra, Meesho, Ajio, Nykaa, etc.) with zero human moderation needed.

---

## 💾 Architecture & Stack

| Layer | Choice | Why |
|---|---|---|
| **Frontend** | Next.js 16 (App Router) | SSR + Edge-compatible, Cloudflare Pages |
| **Database** | Supabase (Free Tier) | PostgreSQL, Auth, RLS, Realtime |
| **Hosting** | Cloudflare Pages | $0 CDN + Edge Functions |
| **Scraping** | Python + Scrapling (GitHub Actions) | Anti-bot resilient, runs in CI |
| **Cron** | GitHub Actions | $0 scheduled jobs |
| **Affiliate** | CueLinks (+ direct Amazon tag) | Centralised routing for Myntra, Meesho, Ajio, Nykaa |
| **Notifications** | Telegram Bot API | Free push channel |
| **PWA** | `public/sw.js` | Offline caching, installable |

---

## ✅ Accomplished Features

### 1. Database Schema (`supabase/migration.sql`)
- [x] Tables: `users`, `deals`, `products`, `sources` (retailers), `bookmarks`, `votes`, `comments`, `price_history`, `notifications`, `reputation_history`, `agent_jobs`, `audit_logs`, `affiliate_clicks`
- [x] Row Level Security (RLS) policies configured
- [x] Initial categories and sources seeded
- [x] `increment_deal_clicks` RPC function + GRANT privileges added
- [x] Added `is_admin` boolean field to `users` table for admin-only access control

### 2. Typings & Supabase Interface (`src/lib/types.ts`, `src/lib/supabase.ts`)
- [x] Full `Deal`, `Category`, `Source`, `User`, `Vote`, `Comment` interfaces
- [x] Added `is_bot: boolean` and `coupon_code: string | null` to `Deal`
- [x] Added `is_admin: boolean` to `User` interface
- [x] `getDeals()`, `getFeaturedDeals()`, `getStats()` query helpers
- [x] `getCurrentUser()`, `isCurrentUserAdmin()` admin check functions

### 3. AI & Affiliate Logic
- [x] AI deal scoring model (0–100) in `src/lib/ai.ts`
- [x] Duplicate detection, URL validation, summary generation
- [x] Affiliate redirect injection in `src/lib/affiliate.ts`

### 4. Agent API Routes
- [x] `/api/agents/discovery` — crawl candidate queue
- [x] `/api/agents/validation` — score, deduplicate, publish
- [x] `/api/agents/posting` — Telegram formatting & push

### 5. Redirect Tracking (`/api/redirect/[id]`)
- [x] Click logging in `affiliate_clicks`, then redirect to deal URL

### 6. PWA
- [x] `public/sw.js` offline asset cache
- [x] `PWARegistration.tsx` injected into root layout

### 7. Pages
- [x] **Home Feed** (`/`) — category chips, flash timer, tabs, hot strip, deal feed
- [x] **Submit** (`/submit`) — form with instant AI validation
- [x] **Deal Detail** (`/deals/[id]`) — AI summary, comments, price sparkline
- [x] **Profile** (`/profile`) — saved deals, reputation tier badges
- [x] **Admin** (`/admin`) — manual agent triggers, live log console (protected, admin-only access)

### 8. UI Overhaul — DropHunt Style (Session 2)
- [x] **Light theme** — white surface, `#F5F5F7` background, `#E8521A` orange accent
- [x] **Responsive layout** — desktop sidebar + feed grid (`≥900px`), mobile bottom nav (`<900px`)
- [x] **Desktop sidebar** — logo, nav links, sort options, categories, Telegram CTA (visible ≥900px only)
- [x] **Mobile bottom nav** — Home, Share, Profile, Admin (hidden ≥900px)
- [x] **Flash Sale Timer** (`FlashTimer.tsx`) — live countdown, `suppressHydrationWarning` on Date node
- [x] **Tabs strip** — Latest / Popular / Best Discount with animated underline
- [x] **Hot Right Now carousel** (`FeaturedRow.tsx`) — horizontal scroll cards
- [x] **Deal cards** (`DealCard.tsx`) — per-store colour badges, trending row, coupon pill, poster row + CTA
- [x] **SearchBar hydration fixed** — `mounted` flag ensures server/client render identical markup

### 9. CSS Design System (`src/app/globals.css`) — v3
- [x] Full CSS token system: `--orange`, `--bg`, `--surface`, `--text`, `--border`, `--shadow-*`, `--radius-*`
- [x] All Tailwind utility shims added (`object-contain`, `object-cover`, `text-3xl`)
- [x] Professional typography: `font-weight: 800` headings, `letter-spacing: -0.02em` display text
- [x] Three-tier shadow system (`--shadow-sm / --shadow / --shadow-md`)
- [x] Card enter animation (`cardIn` keyframe, staggered on first 5 cards)
- [x] Skeleton shimmer animation

### 10. Bug Fixes & Refinements (Session 3)
- [x] **Next.js Config**: Added `baseUrl` and `paths` alias (`@/*`) to `tsconfig.json` to fix compilation.
- [x] **Image Domains**: Whitelisted Myntra, Flipkart, Meesho, and Unsplash in `next.config.ts`.
- [x] **Hydration Fixes**: Added `suppressHydrationWarning` to date spans in `DealCard.tsx` and `DealComments.tsx`. Fixed `deal.discount_pct` rendering `0` instead of `null`.
- [x] **SearchBar Hydration**: Removed unnecessary `mounted` state logic from `SearchBar.tsx` to prevent server/client DOM mismatch.
- [x] **Component Removal**: Deleted `FlashTimer.tsx` and removed references per user request.
- [x] **DealCard UX**: Hidden the "DealBot" avatar and author name when `is_bot` is true.
- [x] **Scraper SPA Evasion**: Added `wait_selector` to Flipkart and Meesho Playwright scrapers to ensure React renders the product cards before returning HTML.
- [x] **SearchBar SSR Disabled**: Used `next/dynamic` with `{ ssr: false }` in `Header.tsx` to fully skip server-rendering the search bar and eliminate persistent hydration errors.
- [x] **Category Sorting Fixed**: Rewrote `getDeals()` in `supabase.ts` to use `categories!inner` join when a category slug is provided — fixing the Supabase `.eq('categories.slug', ...)` filter which was silently returning all deals due to a LEFT JOIN. Updated `CategoryChips.tsx` to preserve existing query params (e.g. `sort`) when switching categories.
- [x] **Sort Bar (7 options)**: New `SortBar.tsx` client component replaces the 3-tab strip. Deals can be sorted by: Latest, Popular (AI score), Best Discount, Price ↑, Price ↓, Top Rated, and Brand A–Z. Active sort chip highlighted in solid orange.
- [x] **Sort moved to Sidebar**: Sort options relocated to the desktop left sidebar as `SidebarSortBar.tsx` — styled as nav rows matching the sidebar design. Removed chip strip from the main feed.
- [x] **"AI" keyword removed**: "AI Deal Score" → "Deal Score" (tooltip in `DealCard.tsx`); "AI Deal Summary" → "Deal Summary" (deal detail page).
- [x] **Admin-only Access**: Added `is_admin` field to users table, protected `/admin` page, and hid Admin tab in navigation for non-admins.
- [x] **DealBot Badge Removed**: Removed the "🤖 auto" bot badge from DealCard.tsx and now show avatar/poster name for all deals.
- [x] **Affiliate Tags Updated**: Changed Amazon affiliate tag from `dealpilot-21` to `indiadealsd0a-21` in `src/lib/affiliate.ts`.
- [x] **Image Fallback Improved**: Removed hardcoded shoes fallback image in webhook and submit API routes; now sets `image_url` to `null` and DealCard.tsx uses category-specific icons as fallback.
- [x] **Branding Updated**: Changed "DealPilot AI" to "IndiaDealsDrop" in all UI text, comments, and metadata.
- [x] **Category Classification Fixed**: Updated scraper's CATEGORY_MAP to match Supabase categories (added 'kitchen', 'books', 'toys'), changed fallback from 'other' to 'grocery', and updated webhook to use autoClassifyCategory as a fallback for invalid categories.
- [x] **Myntra Scraper Enhanced**: Updated `scraper/scrapers/myntra.py` to scrape from multiple URLs: original sale page and sorted sale page with 100 rows per URL.
- [x] **Supabase Related Table Filtering Fix**: Fixed a critical bug in `getDeals()` and `getDealsByCategory()` where `.eq('categories.slug', value)` silently failed (due to Supabase JS v2 limitation on joined tables). Now resolves the slug to `category_id` first, then filters on the FK column.
- [x] **Scraper Category Accuracy (guess_category)**: 
  - Fixed first-match wins logic to score all categories and return the best match.
  - Used word-boundary regex (`\b`) to prevent substring false positives (e.g. "fan" inside "shampoo").
  - Added tie-breaker logic based on total characters matched.
  - Massively expanded keyword lists per category and changed default fallback to 'electronics' (safest for Indian deals).
- [x] **Category Classification Overhaul (autoClassifyCategory in ai.ts)**:
  - Replaced first-match-wins `includes()` rule chain with a full scoring loop over `CATEGORY_KEYWORD_MAP` (same approach as Python scraper).
  - Eliminated keyword conflicts: `shampoo` removed from grocery, `shoes` removed from sports (kept in fashion; `sports shoes`/`running shoes` added to sports for specificity).
  - Expanded keyword coverage per category: `refrigerator`, `fridge`, `washing machine`, `microwave` → kitchen; `mattress`, `bedsheet`, `blanket`, `vacuum` → home; `beard`, `deodorant`, `hair oil` → beauty; `router`, `pendrive`, `hard disk`, `printer` → electronics; `kindle`, `ebook`, `audiobook` → books; etc.
  - Changed default fallback from `'grocery'` → `'electronics'` (far more appropriate for Indian e-commerce).
  - Added **Gemini API** (`gemini-2.0-flash`) as a production cloud LLM fallback when `GEMINI_API_KEY` env var is set; Ollama remains a local dev fallback.
  - Added `AbortSignal.timeout()` to both LLM fetch calls to prevent hanging.
- [x] **Retroactive Category Fix SQL** (`supabase/fix_categories.sql`):
  - Run-once script for Supabase SQL editor that fixes existing miscategorised deals.
  - Step 1: Sets `NULL` category_id deals to 'electronics'.
  - Step 2: Re-classifies deals wrongly stuck in 'grocery' using ILIKE title matching across all 8 other categories.
  - Includes before/after distribution queries for verification.
- [x] **Admin Reclassify Categories** (`/api/agents/reclassify`):
  - New admin-only POST endpoint that re-runs `autoClassifyCategory()` over all NULL (and optionally grocery) deals.
  - Supports `dryRun: true` for previewing changes before committing.
  - Returns a preview of which deals changed category, with old/new slug comparison.
  - Exposed in `/admin` page as a new "🏷️ Reclassify Categories" panel with dry-run + include-grocery checkboxes.
- [x] **New env var**: `GEMINI_API_KEY` — add to `.env.local` and GitHub/Netlify secrets for production LLM classification.

---

## 🎨 UI Redesign Proposal (Session 4 — July 2026)

Full proposal: `ui_redesign_proposal.md` in the artifacts directory.

### Issues Identified on Live Site (indiadealsdrop.netlify.app)
- Discount % badge is too small — #1 conversion hook being missed
- Myntra deals with `image_url: null` show a broken grey box
- Amazon product titles are 120+ chars — unreadable on mobile
- Deal Score bar is thin (6px) and visually weak — unique feature goes unnoticed
- All store cards look identical — no visual differentiation per source slug

### Quick Wins (High Impact / Low Effort) — Pending Approval
- [ ] **Bigger discount badge** — larger font + padding on `%OFF` pill in `DealCard.tsx`
- [ ] **Left border store accent** — 4px left border per source: Amazon=orange, Flipkart=blue, Myntra=pink, Meesho=purple
- [ ] **Image fallback** — gradient placeholder tile when `image_url` is null
- [ ] **Deal Score bar** — taller (10px), color-tiered: green (≥70), amber (40–69), red (<40)
- [ ] **Title clamp** — CSS `line-clamp: 2` to truncate long Amazon titles

### Medium Effort (Next Phase)
- Center search bar in header, make larger
- Active category chip → solid fill (not just border change)
- Full-width "Get Deal" button on mobile
- Sidebar skeleton instead of "Loading..." text
- Show 1-line AI description on deal card

---

## 💬 Key Design Decisions (Session Discussion)

### Scraping Architecture: Option A — Python + Scrapling (Chosen)
- **Why not Edge-native scraping?** Amazon/Flipkart aggressively change their DOM. Regex on raw HTML breaks frequently. Scrapling is purpose-built for anti-bot resilience.
- **Why Python in GitHub Actions?** Cloudflare Pages/Edge Workers cannot run Python or headless browsers. GitHub Actions CI is free for public repos and supports headless Chromium.
- **Flow**: GitHub Actions cron → Python scraper → POST to `/api/webhook/deals` → Supabase insert

### UI Philosophy: Light Web-App, Not Mobile-Only
- **Problem identified**: Previous design was locked at `max-width: 480px` (phone frame) — completely non-functional on desktop.
- **Reference**: `dealflow_app.html` (C:\Users\ankur\Downloads) — clean, light, white cards, `#E8521A` orange accent, per-store badges, exact component patterns adopted.
- **Solution**: True responsive grid. Desktop = sidebar (240px) + main feed. Mobile = full-width + bottom nav. No fixed `max-width` constraints.

### Affiliate Routing
- Amazon: Direct `tag=` parameter injection
- Myntra, Meesho, Ajio, Nykaa: Route through CueLinks (`cl.aff-1.com`) for commission tracking

---

## ⏳ Next Steps (Phase 2)

### Step 1: Python Scraper Suite *(COMPLETED)*
```
scraper/
  main.py              # Orchestrator: runs all scrapers concurrently, POSTs batch to webhook
  requirements.txt     # scrapling, httpx, python-dotenv
  scrapers/
    amazon.py          # Amazon Today's Deals (working)
    myntra.py          # Myntra Sale pages (working)
    flipkart.py        # Flipkart deals (wait_selector fix applied)
    meesho.py          # Meesho trending deals (wait_selector fix applied)
```
- [x] Trigger: GitHub Actions cron (`*/30 * * * *` = every 30 min)
- [x] Auth: `SCRAPER_WEBHOOK_SECRET` env var on both sides

### Step 2: Webhook Ingest API *(COMPLETED)*
- `POST /api/webhook/deals` — validates secret, runs AI scoring, checks for duplicates, and inserts to Supabase.

### Scraper Algorithm Overview
1. **Orchestration (`main.py`)**: Runs via GitHub Actions. Launches all 4 store scrapers concurrently using `asyncio`.
2. **Fetching Strategy**:
   - **Amazon**: Uses standard HTTP requests (`Fetcher`), as their deal pages return SSR HTML.
   - **Myntra**: Uses Headless Chrome (`StealthyFetcher` / Playwright) and scrapes from multiple URLs: original sale page and sorted sale page with 100 rows per URL.
   - **Flipkart / Meesho**: Uses Headless Chrome (`StealthyFetcher` / Playwright) because they are React SPAs. Waits for `network_idle=True` to let JS render the UI.
3. **Extraction**: CSS selectors grab Title, Price, Product URL, and Image. It guesses the category based on keywords in the title.
4. **Publishing**: Flattens all deals into a single JSON array and sends one `POST` request to the Next.js webhook with the `SCRAPER_WEBHOOK_SECRET`.
5. **Ingestion (`route.ts`)**: Next.js receives the batch, filters out duplicates, generates AI scores/summaries, and inserts them into Supabase.

### Step 3: CueLinks Affiliate Integration
- Update `src/lib/affiliate.ts` to route Myntra/Meesho/Ajio/Nykaa URLs through CueLinks API
- Keep Amazon direct tag injection

### Step 4: Telegram Posting
- Update `/api/agents/posting/route.ts` with real Telegram Bot API call
- Format: price, store badge, discount %, coupon code (if any), affiliate link

### Step 5: GitHub Actions Cron
- [x] `.github/workflows/scraper.yml` — runs every 30 min, calls Python scraper orchestrator
- [ ] `.github/workflows/post.yml` — calls posting agent after successful scrape

### Step 6: Environment Secrets
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
CRON_SECRET
TELEGRAM_BOT_TOKEN
TELEGRAM_CHANNEL_ID
SCRAPER_WEBHOOK_SECRET
CUELINKS_API_KEY
```

---

## 🔑 Key Files Reference

| File | Purpose |
|---|---|
| `src/app/page.tsx` | Home feed (server component) |
| `src/app/layout.tsx` | Root layout with sidebar + bottom nav |
| `src/app/globals.css` | Full CSS design system (v3, light theme) |
| `src/components/DealCard.tsx` | Per-deal card with store badges, voting, CTA |
| `src/components/SortBar.tsx` | 7-option sort chip bar (kept for potential mobile use) |
| `src/components/SidebarSortBar.tsx` | Sidebar sort options (desktop only, reads/writes `?sort=`) |
| `src/components/SidebarNav.tsx` | Desktop sidebar navigation with admin check |
| `src/components/FeaturedRow.tsx` | "Hot Right Now" horizontal scroll strip |
| `src/components/SearchBar.tsx` | Header search |
| `src/components/Header.tsx` | Sticky header with logo + search + icons |
| `src/components/BottomNav.tsx` | Mobile-only bottom tab bar with admin check |
| `src/lib/types.ts` | All TypeScript interfaces |
| `src/lib/supabase.ts` | DB query helpers |
| `src/lib/ai.ts` | AI scoring + summary generation |
| `src/lib/affiliate.ts` | Affiliate URL injection |
| `supabase/migration.sql` | Full DB schema + seed data |
| `CONTEXT.md` | This file — project memory |
