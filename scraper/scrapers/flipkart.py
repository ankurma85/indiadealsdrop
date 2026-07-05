"""Flipkart scraper — individual product pages + Deals of the Day listing.

Flipkart is a React SPA; StealthyFetcher (Playwright) is required for listing pages.
Individual product pages can use plain Fetcher (SSR'd for SEO).
"""
from scrapling import Fetcher, StealthyFetcher
from .base import parse_inr, guess_category
import asyncio
from concurrent.futures import ThreadPoolExecutor


def scrape_flipkart(url: str) -> dict | None:
    """Scrape individual Flipkart product page."""
    try:
        page = Fetcher.get(url, stealthy_headers=True, timeout=15)
        if not page or page.status != 200:
            return None

        title_el = (
            page.find('span.B_NuCI')
            or page.find('span[class*="B_NuCI"]')
            or page.find('h1 span')
        )
        price_el = (
            page.find('div._30jeq3')
            or page.find('[class*="Nx9bqj"]')
            or page.find('[class*="price"]')
        )
        orig_el  = page.find('div._3I9_wc') or page.find('[class*="yRaY8j"]')
        image_el = page.find('img._396cs4') or page.find('img._2r_T1I')

        if not title_el or not price_el:
            return None

        return {
            'title':          title_el.text.strip(),
            'price':          parse_inr(price_el.text),
            'original_price': parse_inr(orig_el.text) if orig_el else None,
            'product_url':    url,
            'image_url':      image_el.attrib.get('src') if image_el else None,
            'source':         'flipkart',
            'category':       guess_category(title_el.text),
        }
    except Exception as e:
        print(f'[Flipkart] Error scraping {url}: {e}')
        return None


async def scrape_flipkart_deal_page() -> list[dict]:
    """Scrape Flipkart Deals of the Day via headless browser (React SPA)."""
    url = 'https://www.flipkart.com/offers/deal-of-the-day'

    def _scrape_deals() -> list[dict]:
        deals_local: list[dict] = []
        try:
            page = StealthyFetcher.fetch(
                url,
                headless=True,
                network_idle=True,
                wait_selector='div._1AtVbE, [class*="productCard"], [class*="DODWrapper"], a[href*="/p/"]',
                timeout=30000,
            )
            if not page or page.status != 200:
                print(f'[Flipkart] Deal page returned status {page.status if page else "None"}')
                return deals_local

            # After JS render — try multiple known card selectors
            deal_cards = (
                page.css('div._1AtVbE div.JTDi-r')        # deal-of-day grid cards
                or page.css('[class*="DODWrapper"]')
                or page.css('div._2kHMtA')                 # older DOD layout
                or page.css('a[class*="wjcEIp"]')          # product link cards
                or page.css('[class*="productCard"]')
            )
            print(f'[Flipkart] Found {len(deal_cards)} deal cards')

            for card in deal_cards[:25]:
                try:
                    # Title
                    title_el = (
                        card.find('[class*="s1Q9rs"]')
                        or card.find('[class*="_4rR01T"]')
                        or card.find('a[title]')
                        or card.find('div[title]')
                    )
                    if not title_el:
                        continue
                    title = (
                        title_el.attrib.get('title', '')
                        or title_el.text.strip()
                    )
                    if not title:
                        continue

                    # Link
                    link_el = card.find('a[href*="/p/"]') or card.find('a[href]')
                    if not link_el:
                        continue
                    href = link_el.attrib.get('href', '')
                    if href.startswith('http'):
                        product_url = href
                    elif href.startswith('/'):
                        product_url = f'https://www.flipkart.com{href}'
                    else:
                        product_url = f'https://www.flipkart.com/{href}'

                    # Price
                    price_el = (
                        card.find('div._30jeq3')
                        or card.find('[class*="Nx9bqj"]')
                        or card.find('[class*="price"]')
                    )
                    if not price_el:
                        continue
                    price = parse_inr(price_el.text)
                    if price <= 0:
                        continue

                    orig_el  = card.find('div._3I9_wc') or card.find('[class*="yRaY8j"]')
                    original = parse_inr(orig_el.text) if orig_el else None

                    img_el    = card.find('img[src]') or card.find('img[data-src]')
                    image_url = (
                        img_el.attrib.get('data-src', img_el.attrib.get('src'))
                        if img_el else None
                    )

                    deals_local.append({
                        'title':          title,
                        'price':          price,
                        'original_price': original,
                        'product_url':    product_url,
                        'image_url':      image_url,
                        'source':         'flipkart',
                        'category':       guess_category(title),
                    })
                except Exception:
                    continue

        except Exception as e:
            print(f'[Flipkart] Deal page error: {e}')
        return deals_local

    loop = asyncio.get_running_loop()
    with ThreadPoolExecutor() as executor:
        deals = await loop.run_in_executor(executor, _scrape_deals)
    return deals
