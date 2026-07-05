"""
Detailed DOM inspector — dumps all links and class samples from a page.
Usage: python inspect_dom.py [flipkart|meesho|amazon]
"""
import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from scrapling import Fetcher, StealthyFetcher
from dotenv import load_dotenv
load_dotenv()

STORE = sys.argv[1].lower() if len(sys.argv) > 1 else 'flipkart'

CONFIGS = {
    'flipkart': ('https://www.flipkart.com/offers/truevalue', False),
    'meesho':   ('https://www.meesho.com/trending', False),
    'amazon':   ('https://www.amazon.in/gp/goldbox', True),
}

url, stealth = CONFIGS[STORE]
print(f'Fetching {url} (stealth={stealth})...')

if stealth:
    page = StealthyFetcher.fetch(url, headless=True, network_idle=True, timeout=30000)
else:
    page = Fetcher.get(url, stealthy_headers=True, timeout=20)

if not page or page.status != 200:
    print(f'FAILED: status={page.status if page else None}')
    sys.exit(1)

print(f'OK status=200, html length={len(page.html_content)}')

# Show all <a> tags with href
all_links = page.css('a[href]')
print(f'\n=== ALL LINKS ({len(all_links)} total, showing first 30) ===')
for lnk in all_links[:30]:
    href = lnk.attrib.get('href', '')
    text = lnk.text[:60] if lnk.text else ''
    cls  = lnk.attrib.get('class', '')[:60]
    print(f'  href={href[:100]}')
    print(f'       text={text!r}  class={cls!r}')

# Show all elements with numbers in their text (likely prices)
print('\n=== PRICE-LIKE ELEMENTS (text contains digits and rupee) ===')
price_els = page.css('[class*="price"], [class*="Price"], [class*="amount"], [class*="Amount"]')
print(f'Found {len(price_els)} price elements')
for el in price_els[:10]:
    print(f'  class={el.attrib.get("class","")[:80]!r}  text={el.text[:60]!r}')

# Show all elements with data-* attributes
print('\n=== data-* ATTRIBUTE ELEMENTS (first 10) ===')
data_els = page.css('[data-id], [data-pid], [data-asin], [data-tkid], [data-testid]')
print(f'Found {len(data_els)} elements with data attrs')
for el in data_els[:10]:
    print(f'  tag={el.tag}  attrs={dict(list(el.attrib.items())[:4])}')
    print(f'       text={el.get_all_text()[:100]!r}')
