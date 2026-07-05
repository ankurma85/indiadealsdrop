"""
Dump full Amazon deal card HTML to find correct inner selectors.
"""
import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from scrapling import StealthyFetcher

url = 'https://www.amazon.in/gp/goldbox'
print(f'Fetching {url}...')
page = StealthyFetcher.fetch(url, headless=True, network_idle=True, timeout=30000)
print(f'status={page.status}')

cards = page.css('[data-asin]:not([data-asin=""])')
print(f'Found {len(cards)} deal cards')

# Dump first 2 cards fully
for i, card in enumerate(cards[:2]):
    print(f'\n{"="*60}')
    print(f'CARD {i+1} full HTML:')
    print(card.html_content[:3000])

# Also check what class-based inner elements exist in card 1
print('\n\n--- Inner elements of card 1 ---')
c = cards[0]
for el in c.css('*'):
    cls  = el.attrib.get('class', '')
    text = el.text.strip() if el.text else ''
    href = el.attrib.get('href', '')
    if text or href:
        print(f'  <{el.tag}> class={cls[:80]!r} text={text[:60]!r} href={href[:80]!r}')
