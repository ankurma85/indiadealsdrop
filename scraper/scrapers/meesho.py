"""Meesho scraper — individual product pages + Trending page listing.

Meesho is a React SPA. Both listing and product pages require StealthyFetcher.
"""
from scrapling import StealthyFetcher
from .base import parse_inr, guess_category
import asyncio
from concurrent.futures import ThreadPoolExecutor


def scrape_meesho(url: str) -> dict | None:
    """Scrape individual Meesho product page."""
    try:
        page = StealthyFetcher.fetch(
            url,
            headless=True,
            network_idle=True,
            timeout=25000,
        )
        if not page or page.status != 200:
            return None

        title_el = (
            page.find('p[class*="ProductTitle"]')
            or page.find('span[class*="ProductTitle"]')
            or page.find('h1')
        )
        price_el = (
            page.find('h4[class*="Price"]')
            or page.find('[class*="discountedPrice"]')
            or page.find('[class*="finalPrice"]')
        )
        image_el = page.find('img[class*="ProductImage"]') or page.find('img[class*="sc-"]')

        if not title_el or not price_el:
            return None

        return {
            'title':       title_el.text.strip(),
            'price':       parse_inr(price_el.text),
            'product_url': url,
            'image_url':   image_el.attrib.get('src') if image_el else None,
            'source':      'meesho',
            'category':    guess_category(title_el.text),
        }
    except Exception as e:
        print(f'[Meesho] Error: {e}')
        return None


async def scrape_meesho_deal_page() -> list[dict]:
    """Scrape Meesho Trending page via headless browser (React SPA)."""
    url = 'https://www.meesho.com/trending'

    def _scrape_deals() -> list[dict]:
        deals_local: list[dict] = []
        try:
            page = StealthyFetcher.fetch(
                url,
                headless=True,
                network_idle=True,
                wait_selector='[class*="ProductCard"], [class*="productCard"]',
                timeout=30000,
            )
            if not page or page.status != 200:
                print(f'[Meesho] Trending page returned status {page.status if page else "None"}')
                return deals_local

            # After JS render — try multiple known selectors
            deal_cards = (
                page.css('[class*="ProductCard"]')
                or page.css('[class*="productCard"]')
                or page.css('[data-testid="product-card"]')
                or page.css('div.ProductList__GridCard-sc-8lnc8o-0')
            )
            print(f'[Meesho] Found {len(deal_cards)} deal cards')

            for card in deal_cards[:25]:
                try:
                    title_el = (
                        card.find('p[class*="ProductTitle"]')
                        or card.find('[class*="title"]')
                        or card.find('h3')
                        or card.find('p')
                    )
                    if not title_el:
                        continue
                    title = title_el.text.strip()
                    if not title or len(title) < 3:
                        continue

                    link_el = card.find('a[href]')
                    if not link_el:
                        continue
                    href = link_el.attrib.get('href', '')
                    if href.startswith('http'):
                        product_url = href
                    elif href.startswith('/'):
                        product_url = f'https://www.meesho.com{href}'
                    else:
                        product_url = f'https://www.meesho.com/{href}'

                    price_el = (
                        card.find('[class*="discountedPrice"]')
                        or card.find('[class*="finalPrice"]')
                        or card.find('h5')
                        or card.find('[class*="price"]')
                    )
                    if not price_el:
                        continue
                    price = parse_inr(price_el.text)
                    if price <= 0:
                        continue

                    img_el    = card.find('img[src]') or card.find('img[data-src]')
                    image_url = (
                        img_el.attrib.get('data-src', img_el.attrib.get('src'))
                        if img_el else None
                    )

                    deals_local.append({
                        'title':       title,
                        'price':       price,
                        'product_url': product_url,
                        'image_url':   image_url,
                        'source':      'meesho',
                        'category':    guess_category(title),
                    })
                except Exception:
                    continue

        except Exception as e:
            print(f'[Meesho] Deal page error: {e}')
        return deals_local

    loop = asyncio.get_running_loop()
    with ThreadPoolExecutor() as executor:
        deals = await loop.run_in_executor(executor, _scrape_deals)
    return deals
