# India Deals Drop

A mobile-first PWA for browsing Amazon India affiliate deals. Deals are stored in Supabase and updated by scraper agents every ~20 minutes.

## Tech stack

- **Next.js 16** (App Router) + **React 19**
- **Supabase** — deals, categories, comments, bookmarks
- **Tailwind CSS v4** + custom design system in `src/app/globals.css`

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example env file and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

Required variables:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (client reads) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side writes (API routes) |

See [`.env.example`](.env.example) for optional agent, webhook, and Telegram variables.

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Production build

```bash
npm run build
npm start
```

## Project structure

```
src/
├── app/                  # App Router pages
│   ├── page.tsx          # Home — featured + latest deals
│   ├── deals/            # All deals + search (?q=) + filter (?cat=)
│   ├── category/         # Category grid + /[slug] pages
│   ├── deals/[id]/       # Deal detail with comments & voting
│   └── api/              # Webhooks, redirect tracking, AI agents
├── components/           # UI components (DealCard, Header, etc.)
└── lib/
    ├── supabase.ts       # Data queries
    ├── types.ts          # TypeScript interfaces
    └── affiliate.ts      # Affiliate link helpers
```

## Routes

| Route | Description |
|-------|-------------|
| `/` | Home feed with hero stats, category chips, featured row |
| `/deals` | All deals; `?q=` search, `?cat=` category filter |
| `/deals/[id]` | Deal detail page |
| `/category` | Category grid |
| `/category/[slug]` | Deals filtered by category |
| `/submit` | Submit a deal |
| `/profile` | Saved deals / bookmarks |

## Supabase schema

Core tables inferred from the app:

### `deals`

| Column | Type | Notes |
|--------|------|-------|
| `id` | serial | Primary key |
| `asin` | text | Amazon ASIN |
| `title` | text | Product title |
| `description` | text | AI-generated summary |
| `image_url` | text | Product image |
| `current_price` | numeric | Sale price |
| `original_price` | numeric | MRP |
| `discount_pct` | integer | Discount percentage |
| `currency` | text | Default `INR` |
| `affiliate_url` | text | Full affiliate link |
| `short_url` | text | Optional shortened URL |
| `rating` | numeric | Product rating |
| `review_count` | integer | Review count |
| `deal_score` | integer | AI deal score (0–100) |
| `is_free_delivery` | boolean | |
| `is_featured` | boolean | |
| `is_active` | boolean | Visible in feed |
| `upvotes` / `downvotes` | integer | Community votes |
| `click_count` / `view_count` | integer | Analytics |
| `posted_at` | timestamptz | When deal was posted |
| `category_id` | FK → `categories` | |
| `source_id` | FK → `sources` | Retailer (Amazon, Flipkart, etc.) |

### `categories`

`id`, `slug`, `name`, `icon`, `sort_order`

### `sources`

`id`, `slug`, `name`, `logo_url`

### Other tables

- `comments` — deal discussion threads
- `bookmarks` — user saved deals
- `agent_jobs` — AI agent run logs
- `affiliate_clicks` — click/conversion tracking

## PWA

The app is installable as a PWA. Manifest lives at [`public/manifest.json`](public/manifest.json). Branded icon at [`public/icon.svg`](public/icon.svg).

## Affiliate tag

Amazon India affiliate links use tag `indiadealsd0a-21` (configured in scraper / affiliate helpers).
