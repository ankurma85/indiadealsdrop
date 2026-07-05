"""
Debug helper — fetches a single page and prints HTML + element matches.
Usage:
    python debug_scraper.py flipkart
    python debug_scraper.py meesho
    python debug_scraper.py amazon
    python debug_scraper.py myntra
"""
import sys
import os
from dotenv import load_dotenv
from scrapling import Fetcher, StealthyFetcher

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

load_dotenv()

STORE = sys.argv[1].lower() if len(sys.argv) > 1 else 'flipkart'

URLS = {
    'flipkart': 'https://www.flipkart.com/offers-store',
    'meesho':   'https://www.meesho.com/trending',
    'amazon':   'https://www.amazon.in/gp/goldbox',
    'myntra':   'https://www.myntra.com/sale',
}

STEALTH_STORES = {'amazon', 'myntra'}


def debug_page(store: str):
    url = URLS.get(store)
    if not url:
        print(f'Unknown store: {store}. Choose from: {list(URLS.keys())}')
        return

    print(f'--- Debugging {store.upper()} ---')
    print(f'URL: {url}')
    try:
        if store in STEALTH_STORES:
            page = StealthyFetcher.fetch(url, headless=True, network_idle=True, timeout=30000)
        else:
            page = Fetcher.get(url, stealthy_headers=True, timeout=20)

        if page and page.status == 200:
            print(f'[OK] Successfully fetched {url} (status 200)')
            print(f'\n--- First 3000 chars of HTML ---')
            print(page.html_content[:3000])

            print(f'\n--- Elements with "product" in class ---')
            products = page.css('[class*="product"]')
            print(f'Found {len(products)} elements')
            for i, p in enumerate(products[:5]):
                print(f'\n  [{i+1}] class: {p.attrib.get("class", "")[:120]}')
                print(f'       text:  {p.get_all_text()[:200]}')

            print(f'\n--- All <a> links containing product paths ---')
            links = page.css('a[href*="/p/"], a[href*="/dp/"], a[href*="/product"]')
            print(f'Found {len(links)} product links')
            for lnk in links[:5]:
                print(f'  {lnk.attrib.get("href", "")[:120]}')
        else:
            print(f'[FAIL] Status: {page.status if page else "No response"}')
    except Exception as e:
        print(f'[ERROR] {e}')


if __name__ == '__main__':
    debug_page(STORE)
