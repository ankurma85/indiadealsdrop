import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from scrapling import StealthyFetcher

url = 'https://www.flipkart.com/offers/deal-of-the-day'
print(f'Fetching {url}...')
page = StealthyFetcher.fetch(url, headless=True, network_idle=True, timeout=30000)

print(f'HTML snippet: {page.html_content[10000:15000]}')
