"""Amazon scraper — individual product pages + Today's Deals listing (goldbox)."""
import sys
from scrapling import StealthyFetcher
from .base import parse_inr, guess_category
import re
import asyncio
from concurrent.futures import ThreadPoolExecutor


def scrape_amazon(url: str) -> dict | None:
    """Scrape individual Amazon product page."""
    try:
        page = StealthyFetcher.fetch(
            url,
            headless=True,
            network_idle=True,
            wait_selector='#productTitle',
            timeout=25000,
        )
        if not page or page.status != 200:
            return None

        title_el  = page.find('#productTitle')
        price_el  = page.find('span.a-price-whole')
        orig_el   = page.find('.a-text-strike')
        image_el  = page.find('#landingImage')
        coupon_el = page.find('.couponBadge-label')

        if not title_el or not price_el:
            return None

        title    = title_el.text.strip()
        price    = parse_inr(price_el.text)
        original = parse_inr(orig_el.text) if orig_el else None
        coupon   = coupon_el.text.strip() if coupon_el else None

        asin      = re.search(r'/dp/([A-Z0-9]{10})', url)
        clean_url = f'https://www.amazon.in/dp/{asin.group(1)}' if asin else url

        return {
            'title':          title,
            'price':          price,
            'original_price': original,
            'product_url':    clean_url,
            'image_url':      image_el.attrib.get('src') if image_el else None,
            'source':         'amazon',
            'category':       guess_category(title),
            'coupon_code':    coupon,
        }
    except Exception as e:
        print(f'[Amazon] Error scraping {url}: {e}')
        return None


async def scrape_amazon_deal_page() -> list[dict]:
    """Scrape Amazon Today's Deals (goldbox) page."""
    url = 'https://www.amazon.in/gp/goldbox'

    def _scrape_deals() -> list[dict]:
        deals_local: list[dict] = []
        try:
            page = StealthyFetcher.fetch(
                url,
                headless=True,
                network_idle=True,
                timeout=30000,
            )
            if not page or page.status != 200:
                print(f'[Amazon] Deal page returned status {page.status if page else "None"}')
                return deals_local

            # Each deal card has data-asin + data-testid="product-card"
            deal_cards = page.css('[data-asin]:not([data-asin=""])')
            print(f'[Amazon] Found {len(deal_cards)} deal cards')

            for card in deal_cards[:25]:
                try:
                    # Full title is in the offscreen span (truncate-cut has ellipsis)
                    title_el = (
                        card.find('span.a-truncate-full')
                        or card.find('[class*="a-truncate-full"]')
                        or card.find('span[class*="truncate"]')
                    )
                    if not title_el:
                        continue
                    title = title_el.text.strip()
                    if not title:
                        continue

                    # Product link — already absolute URL
                    link_el = card.find('a[data-testid="product-card-link"]') or card.find('a[href*="/dp/"]')
                    if not link_el:
                        continue
                    href = link_el.attrib.get('href', '')
                    # Clean tracking params, keep only /dp/ASIN
                    asin_m = re.search(r'/dp/([A-Z0-9]{10})', href)
                    product_url = f'https://www.amazon.in/dp/{asin_m.group(1)}' if asin_m else href

                    # Price (a-price-whole contains "31,490")
                    price_el = card.find('span.a-price-whole')
                    if not price_el:
                        continue
                    price = parse_inr(price_el.text)
                    if price <= 0:
                        continue

                    # Original price — look for the offscreen MRP span
                    orig_price = None
                    for span in card.css('span.a-offscreen'):
                        t = span.text or ''
                        if 'M.R.P' in t or 'MRP' in t:
                            orig_price = parse_inr(t)
                            break

                    # Image — first <img> with a src inside the card
                    img_el    = card.find('img[src]')
                    image_url = img_el.attrib.get('src') if img_el else None

                    # Coupon hint
                    coupon_el = card.find('[class*="coupon"]') or card.find('[class*="Coupon"]')
                    coupon    = coupon_el.text.strip() if coupon_el else None

                    deals_local.append({
                        'title':          title,
                        'price':          price,
                        'original_price': orig_price,
                        'product_url':    product_url,
                        'image_url':      image_url,
                        'source':         'amazon',
                        'category':       guess_category(title),
                        'coupon_code':    coupon,
                    })
                except Exception:
                    continue

        except Exception as e:
            print(f'[Amazon] Deal page error: {e}')
        return deals_local

    loop = asyncio.get_running_loop()
    with ThreadPoolExecutor() as executor:
        deals = await loop.run_in_executor(executor, _scrape_deals)
    return deals
