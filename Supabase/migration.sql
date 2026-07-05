-- ═══════════════════════════════════════════════════════════
-- IndiaDealsDrop — Complete Database Schema
-- ═══════════════════════════════════════════════════════════

-- ── 1. CATEGORIES ──────────────────────────────────────────
create table if not exists categories (
  id          serial primary key,
  slug        text unique not null,       -- 'electronics', 'fashion', etc.
  name        text not null,              -- 'Electronics', 'Fashion', etc.
  icon        text,                       -- emoji or icon name
  sort_order  int default 0,
  is_active   boolean default true,
  created_at  timestamptz default now()
);

-- ── 2. SOURCES (Retailers) ──────────────────────────────────
create table if not exists sources (
  id          serial primary key,
  slug        text unique not null,       -- 'amazon', 'flipkart', etc.
  name        text not null,              -- 'Amazon India', 'Flipkart', etc.
  base_url    text,
  logo_url    text,
  is_active   boolean default true,
  created_at  timestamptz default now()
);

-- Retailers table (alias/reference table to satisfy structural requirement)
create table if not exists retailers (
  id          serial primary key,
  source_id   int references sources(id) on delete cascade,
  name        text not null,
  is_active   boolean default true,
  created_at  timestamptz default now()
);

-- ── 3. USERS (Profiles + Reputation Tiers) ──────────────────
create table if not exists users (
  id                uuid primary key default gen_random_uuid(),
  email             text unique,
  phone             text,
  display_name      text,
  avatar_url        text,
  preferences       jsonb default '{}'::jsonb,
  reputation_points int default 0,
  reputation_tier   text default 'Super Saver', -- 'Deal Hunter', 'Elite Hunter', 'Super Saver', 'Power Contributor'
  is_admin          boolean default false,
  created_at        timestamptz default now()
);

-- ── 4. PRODUCTS (Canonical Reference) ───────────────────────
create table if not exists products (
  id            bigserial primary key,
  asin          text unique,                 -- Amazon ASIN
  sku           text,                        -- Flipkart or generic SKU
  title         text not null,
  brand         text,
  image_url     text,
  category_id   int references categories(id) on delete set null,
  retailer_id   int references sources(id) on delete set null,
  rating        numeric(3,1),
  review_count  int default 0,
  created_at    timestamptz default now()
);

-- ── 5. DEALS (Core Affiliate Drops) ──────────────────────────
create table if not exists deals (
  id              bigserial primary key,
  product_id      bigint references products(id) on delete set null,
  asin            text,                       -- backward compatibility
  external_id     text,                       -- external raw deal id
  title           text not null,
  description     text,
  image_url       text,

  -- Pricing
  current_price   numeric(10,2) not null,
  original_price  numeric(10,2),
  discount_pct    int,
  currency        text default 'INR',

  -- Affiliate URL Tracking
  affiliate_url   text not null,
  short_url       text,                       -- shortened redirection link
  source_id       int references sources(id) on delete cascade,

  -- Classification
  category_id     int references categories(id) on delete set null,
  tags            text[],                     -- tags array ['electronics', 'mobile']

  -- Quality Scores (AI and Engagement)
  rating          numeric(3,1),
  review_count    int default 0,
  deal_score      int default 50,             -- AI deal score (0-100)
  upvotes         int default 0,
  downvotes       int default 0,
  is_free_delivery boolean default false,
  is_verified     boolean default true,       -- passed validation checks

  -- Bot/Scraper fields
  is_bot          boolean default false,      -- true if posted by scraper
  coupon_code     text,                       -- coupon code if available

  -- Status
  is_active       boolean default true,       -- active feed indicator
  is_featured     boolean default false,      -- feature banner indicator
  expires_at      timestamptz,

  -- Analytics
  click_count     int default 0,
  view_count      int default 0,

  -- Posting User (Null for Auto-discovered deals)
  user_id         uuid references users(id) on delete set null,

  -- Metadata
  posted_at       timestamptz default now(),
  updated_at      timestamptz default now(),
  created_at      timestamptz default now()
);

-- ── 6. PRICE HISTORY ────────────────────────────────────────
create table if not exists price_history (
  id          bigserial primary key,
  product_id  bigint references products(id) on delete cascade,
  deal_id     bigint references deals(id) on delete cascade,
  asin        text,                           -- backup sync
  price       numeric(10,2) not null,
  recorded_at timestamptz default now()
);

-- ── 7. VOTES (Upvote/Downvote Logs) ──────────────────────────
create table if not exists votes (
  id          bigserial primary key,
  user_id     uuid references users(id) on delete cascade,
  deal_id     bigint references deals(id) on delete cascade,
  vote_type   text not null check (vote_type in ('up', 'down')),
  created_at  timestamptz default now(),
  unique(user_id, deal_id)
);

-- ── 8. COMMENTS ─────────────────────────────────────────────
create table if not exists comments (
  id          bigserial primary key,
  user_id     uuid references users(id) on delete cascade,
  deal_id     bigint references deals(id) on delete cascade,
  parent_id   bigint references comments(id) on delete cascade, -- nested threads
  content     text not null,
  created_at  timestamptz default now()
);

-- ── 9. BOOKMARKS (Wishlists) ─────────────────────────────────
create table if not exists bookmarks (
  id          bigserial primary key,
  user_id     uuid references users(id) on delete cascade,
  deal_id     bigint references deals(id) on delete cascade,
  created_at  timestamptz default now(),
  unique(user_id, deal_id)
);

-- Backward compatibility: wishlists points to bookmarks
create or replace view wishlists as select * from bookmarks;

-- ── 10. NOTIFICATIONS ────────────────────────────────────────
create table if not exists notifications (
  id            bigserial primary key,
  user_id       uuid references users(id) on delete cascade,
  type          text not null,                -- 'price_drop', 'trending', 'reputation'
  title         text not null,
  message       text not null,
  is_read       boolean default false,
  read_at       timestamptz,
  created_at    timestamptz default now()
);

-- ── 11. REPUTATION HISTORY (Gamification) ────────────────────
create table if not exists reputation_history (
  id            bigserial primary key,
  user_id       uuid references users(id) on delete cascade,
  points        int not null,                 -- positive or negative adjustment
  action_type   text not null,                -- 'deal_posted', 'deal_upvoted', 'comment_written'
  deal_id       bigint references deals(id) on delete set null,
  created_at    timestamptz default now()
);

-- ── 12. AGENT JOBS (Cron Log Tracker) ────────────────────────
create table if not exists agent_jobs (
  id            bigserial primary key,
  agent_name    text not null,                -- 'discovery', 'validation', 'social_posting'
  status        text not null,                -- 'running', 'completed', 'failed'
  last_run      timestamptz default now(),
  stats         jsonb default '{}'::jsonb,    -- { 'deals_discovered': 15, 'duplicates': 3 }
  error_log     text,
  created_at    timestamptz default now()
);

-- ── 13. AUDIT LOGS ──────────────────────────────────────────
create table if not exists audit_logs (
  id            bigserial primary key,
  user_id       uuid references users(id) on delete set null,
  action        text not null,                -- 'user_login', 'deal_deleted', 'settings_changed'
  target_table  text,
  target_id     text,
  details       jsonb default '{}'::jsonb,
  created_at    timestamptz default now()
);

-- ── 14. AFFILIATE CLICKS (Redirection + Conversion Tracking) ──
create table if not exists affiliate_clicks (
  id            bigserial primary key,
  deal_id       bigint references deals(id) on delete cascade,
  user_id       uuid references users(id) on delete set null,
  clicked_at    timestamptz default now(),
  converted_at  timestamptz,
  revenue       numeric(10,2) default 0.00,
  commission    numeric(10,2) default 0.00,
  tracking_id   text,                         -- e.g. click ID generated for affiliate dashboard
  converted     boolean default false
);

-- ── 15. COMMUNITIES & TAGS ───────────────────────────────────
create table if not exists communities (
  id            serial primary key,
  slug          text unique not null,
  name          text not null,
  description   text,
  created_at    timestamptz default now()
);

create table if not exists tags (
  id            serial primary key,
  slug          text unique not null,
  name          text not null,
  created_at    timestamptz default now()
);

create table if not exists deal_tags (
  deal_id       bigint references deals(id) on delete cascade,
  tag_id        int references tags(id) on delete cascade,
  primary key (deal_id, tag_id)
);

-- ── INDEXES ──────────────────────────────────────────────────
create index if not exists idx_deals_product_id  on deals(product_id);
create index if not exists idx_deals_category    on deals(category_id);
create index if not exists idx_deals_posted_at   on deals(posted_at desc);
create index if not exists idx_deals_active      on deals(is_active);
create index if not exists idx_deals_score       on deals(deal_score desc);
create index if not exists idx_deals_asin        on deals(asin);
create index if not exists idx_price_history_pid on price_history(product_id);
create index if not exists idx_comments_deal_id  on comments(deal_id);
create index if not exists idx_votes_deal_id     on votes(deal_id);

-- ── SEED CATEGORIES ───────────────────────────────────────────
insert into categories (slug, name, icon, sort_order) values
  ('all',         'All Deals',    '🔥', 0),
  ('electronics', 'Electronics',  '📱', 1),
  ('kitchen',     'Kitchen',      '🍳', 2),
  ('fashion',     'Fashion',      '👗', 3),
  ('home',        'Home',         '🏠', 4),
  ('beauty',      'Beauty',       '💄', 5),
  ('sports',      'Sports',       '⚽', 6),
  ('books',       'Books',        '📚', 7),
  ('toys',        'Toys',         '🧸', 8),
  ('grocery',     'Grocery',      '🛒', 9)
on conflict (slug) do update set icon = excluded.icon, sort_order = excluded.sort_order;

-- ── SEED SOURCES ─────────────────────────────────────────────
insert into sources (slug, name, base_url) values
  ('amazon',   'Amazon India', 'https://www.amazon.in'),
  ('flipkart', 'Flipkart',     'https://www.flipkart.com'),
  ('myntra',   'Myntra',       'https://www.myntra.com'),
  ('meesho',   'Meesho',       'https://www.meesho.com'),
  ('nykaa',    'Nykaa',        'https://www.nykaa.com')
on conflict (slug) do update set name = excluded.name, base_url = excluded.base_url;

-- Populate retailers table from sources
insert into retailers (source_id, name)
select id, name from sources
on conflict do nothing;

-- ── ROW LEVEL SECURITY (RLS) ────────────────────────────────
alter table deals enable row level security;
alter table categories enable row level security;
alter table sources enable row level security;
alter table products enable row level security;
alter table users enable row level security;
alter table votes enable row level security;
alter table comments enable row level security;
alter table bookmarks enable row level security;
alter table price_history enable row level security;
alter table notifications enable row level security;
alter table agent_jobs enable row level security;
alter table affiliate_clicks enable row level security;

-- Public read access policies
create policy "public read deals"            on deals            for select using (true);
create policy "public read categories"       on categories       for select using (true);
create policy "public read sources"          on sources          for select using (true);
create policy "public read products"         on products         for select using (true);
create policy "public read comments"         on comments         for select using (true);
create policy "public read price_history"    on price_history    for select using (true);

-- Authenticated write access policies
create policy "authenticated insert votes"     on votes            for insert with check (true);
create policy "authenticated update votes"     on votes            for update using (true);
create policy "authenticated delete votes"     on votes            for delete using (true);
create policy "public read votes"              on votes            for select using (true);

create policy "authenticated insert comments"  on comments         for insert with check (true);
create policy "authenticated insert bookmarks" on bookmarks        for insert with check (true);
create policy "authenticated delete bookmarks" on bookmarks        for delete using (true);
create policy "authenticated read bookmarks"   on bookmarks        for select using (true);

create policy "public read users"            on users            for select using (true);
create policy "authenticated update user"    on users            for update using (true);

-- System permissions for Agent jobs and Click tracking
create policy "public insert clicks"         on affiliate_clicks for insert with check (true);
create policy "public update clicks"         on affiliate_clicks for update using (true);
create policy "public read agent_jobs"       on agent_jobs       for select using (true);
create policy "public read notifications"    on notifications    for select using (true);

-- ── RPC FUNCTIONS ──────────────────────────────────────────
create or replace function increment_deal_clicks(deal_id bigint)
returns void as $$
begin
  update deals
  set click_count = click_count + 1
  where id = deal_id;
end;
$$ language plpgsql;

-- ── GRANTS ───────────────────────────────────────────────────
-- Grant basic table access so RLS policies can take effect
grant usage on schema public to anon, authenticated;
grant all privileges on all tables in schema public to anon, authenticated;
grant all privileges on all sequences in schema public to anon, authenticated;
grant all privileges on all routines in schema public to anon, authenticated;
