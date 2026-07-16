"""
IndiaDealsDrop Scraper Orchestrator
====================================
Run manually:
    python main.py

Note: stdout is forced to UTF-8 so emoji log lines work on Windows.

Run in dry-run mode (no webhook POST):
    python main.py --dry-run

Environment variables (scraper/.env):
    SCRAPER_WEBHOOK_URL    — default: http://localhost:3000/api/webhook/deals
    SCRAPER_WEBHOOK_SECRET — must match SCRAPER_WEBHOOK_SECRET in Next.js .env.local
"""
import asyncio
import httpx
import os
import sys
import json

# Force UTF-8 output so emoji work on Windows cp1252 terminals
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from dotenv import load_dotenv

load_dotenv()

from scrapers.amazon   import scrape_amazon_deal_page
from scrapers.flipkart import scrape_flipkart_deal_page
from scrapers.myntra   import scrape_myntra_deal_page
from scrapers.meesho   import scrape_meesho_deal_page

WEBHOOK_URL    = os.getenv('SCRAPER_WEBHOOK_URL', 'https://indiadealsdrop.netlify.app/api/webhook/deals')
WEBHOOK_SECRET = os.getenv('SCRAPER_WEBHOOK_SECRET', 'x8f92jK3Lm9Pq1!vN4bC7zX@0wE5rT')
DRY_RUN        = '--dry-run' in sys.argv


async def publish_batch(deals: list[dict]) -> dict:
    """POST a batch of deals to the Next.js webhook endpoint."""
    if not deals:
        return {'inserted': 0, 'duplicates': 0}

    payload = {'secret': WEBHOOK_SECRET, 'deals': deals}

    if DRY_RUN:
        print(f'[DRY-RUN] Would POST {len(deals)} deals to {WEBHOOK_URL}')
        print(json.dumps(deals[:2], indent=2, default=str))
        return {'inserted': len(deals), 'duplicates': 0}

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                WEBHOOK_URL,
                json=payload,
                headers={'Content-Type': 'application/json'},
            )
            try:
                data = r.json()
                print(f'  → Webhook {r.status_code}: inserted={data.get("inserted")}, dupes={data.get("duplicates")}')
                return data
            except json.JSONDecodeError:
                print(f'  → Webhook {r.status_code} POST failed to parse JSON. Response text: {r.text[:200]}')
                return {'inserted': 0, 'duplicates': 0}
    except Exception as e:
        print(f'  → Webhook POST failed: {e}')
        return {'inserted': 0, 'duplicates': 0}


async def run_store(name: str, fn) -> list[dict]:
    """Run a single store scraper and return deals."""
    print(f'\n[{name.upper()}] Starting scrape...')
    try:
        deals = await fn()
        # Enforce the correct source tag centrally
        for deal in deals:
            deal['source'] = name
        print(f'[{name.upper()}] Scraped {len(deals)} deals')
        return deals
    except Exception as e:
        print(f'[{name.upper()}] Scraper crashed: {e}')
        return []


async def main():
    print('[*] IndiaDealsDrop scraper starting...')
    if DRY_RUN:
        print('[DRY-RUN] mode -- no data will be written\n')
    if not WEBHOOK_SECRET and not DRY_RUN:
        print('[WARNING] SCRAPER_WEBHOOK_SECRET is not set -- webhook will reject requests')

    # Run all store scrapers concurrently
    results = await asyncio.gather(
        run_store('amazon',   scrape_amazon_deal_page),
        run_store('flipkart', scrape_flipkart_deal_page),
        run_store('myntra',   scrape_myntra_deal_page),
        run_store('meesho',   scrape_meesho_deal_page),
        return_exceptions=False,
    )

    # Flatten all deals into one batch
    all_deals: list[dict] = []
    for store_deals in results:
        if isinstance(store_deals, list):
            all_deals.extend(store_deals)

    print(f'\n[+] Total deals collected: {len(all_deals)}')

    # Publish in one webhook call
    stats = await publish_batch(all_deals)
    print(f'\n[DONE] Scrape complete -- inserted: {stats.get("inserted", 0)}, duplicates: {stats.get("duplicates", 0)}')


if __name__ == '__main__':
    asyncio.run(main())
