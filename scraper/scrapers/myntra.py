"""Myntra scraper — individual product pages + Sale page listing.

Myntra is a SPA (React), so we use StealthyFetcher (Playwright) to render JS.
Product images are lazy-loaded by JS so we read og:image from meta tags instead.
"""
from scrapling import StealthyFetcher
from .base import parse_inr, guess_category
import asyncio
from concurrent.futures import ThreadPoolExecutor


def _get_og_image(page) -> str | None:
    """Extract the og:image or twitter:image meta content from a page."""
    for meta in page.css('meta'):
        prop = meta.attrib.get('property', '') or meta.attrib.get('name', '')
        if prop in ('og:image', 'twitter:image'):
            content = meta.attrib.get('content', '').strip()
            if content.startswith('http'):
                return content
    return None


def scrape_myntra(url: str) -> dict | None:
    """Scrape individual Myntra product page."""
    try:
        page = StealthyFetcher.fetch(
            url,
            headless=True,
            network_idle=True,
            wait_selector='.pdp-name',
            timeout=25000,
        )
        if not page or page.status != 200:
            return None

        title_el = page.find('.pdp-name') or page.find('h1.title-name')
        price_el = page.find('.pdp-price strong') or page.find('[class*="pdp-price"]')
        orig_el  = page.find('.pdp-mrp s') or page.find('[class*="pdp-mrp"]')
        # Product images are lazy-loaded by JS; read og:image from SSR meta tags instead
        og_image = _get_og_image(page)
        image_el = page.find('.image-grid-image') or page.find('img.img-responsive')

        if not title_el or not price_el:
            return None

        return {
            'title':          title_el.text.strip(),
            'price':          parse_inr(price_el.text),
            'original_price': parse_inr(orig_el.text) if orig_el else None,
            'product_url':    url,
            'image_url':      og_image or (image_el.attrib.get('src') if image_el else None),
            'source':         'myntra',
            'category':       guess_category(title_el.text),
        }
    except Exception as e:
        print(f'[Myntra] Error: {e}')
        return None


async def scrape_myntra_deal_page() -> list[dict]:
    """Scrape Myntra Sale/End-of-Season Sale page."""
    urls = [
        'https://www.myntra.com/deals?rows=100',
        'https://www.myntra.com/sale?sort=new&rows=100'
    ]

    def _scrape_deals() -> list[dict]:
        deals_local: list[dict] = []
        for url in urls:
            try:
                page = StealthyFetcher.fetch(
                    url,
                    headless=True,
                    network_idle=True,
                    timeout=30000,
                )
                if not page or page.status != 200:
                    print(f'[Myntra] Sale page {url} returned status {page.status if page else "None"}')
                    continue

                deal_cards = page.css('.product-base') or page.css('[class*="productCard"]')
                print(f'[Myntra] Found {len(deal_cards)} deal cards from {url}')

                for card in deal_cards[:100]:
                    try:
                        brand_el   = card.find('.product-brand')
                        product_el = card.find('.product-product')
                        if not brand_el or not product_el:
                            continue
                        title = f"{brand_el.text.strip()} - {product_el.text.strip()}"

                        link_el = card.find('a[href]')
                        if not link_el:
                            continue
                        href = link_el.attrib.get('href', '')
                        if href.startswith('http'):
                            product_url = href
                        elif href.startswith('/'):
                            product_url = f'https://www.myntra.com{href}'
                        else:
                            product_url = f'https://www.myntra.com/{href}'

                        price_el = (
                            card.find('.product-discountedPrice')
                            or card.find('.product-price')
                            or card.find('[class*="discountedPrice"]')
                        )
                        if not price_el:
                            continue
                        price = parse_inr(price_el.text)
                        if price <= 0:
                            continue

                        orig_el  = card.find('.product-strike') or card.find('.product-markedPrice')
                        original = parse_inr(orig_el.text) if orig_el else None

                        img_el    = card.find('img[src]') or card.find('img[data-src]')
                        image_url = (
                            img_el.attrib.get('data-src') or img_el.attrib.get('src')
                            if img_el else None
                        )
                        # Fallback: use og:image from page-level meta if card has no image
                        if not image_url:
                            image_url = _get_og_image(page)

                        deals_local.append({
                            'title':          title,
                            'price':          price,
                            'original_price': original,
                            'product_url':    product_url,
                            'image_url':      image_url,
                            'source':         'myntra',
                            'category':       guess_category(title),
                        })
                    except Exception:
                        continue

            except Exception as e:
                print(f'[Myntra] Deal page error for {url}: {e}')
        return deals_local

    loop = asyncio.get_running_loop()
    with ThreadPoolExecutor() as executor:
        deals = await loop.run_in_executor(executor, _scrape_deals)
    return deals
