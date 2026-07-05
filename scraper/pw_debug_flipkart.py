import asyncio
from playwright.async_api import async_playwright
import sys

# Force UTF-8 output
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        # Use a realistic user agent
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        )
        page = await context.new_page()
        
        print("Fetching Flipkart DOD...")
        await page.goto("https://www.flipkart.com/offers/deal-of-the-day", wait_until="networkidle")
        
        # Take screenshot to see what's rendered
        await page.screenshot(path="flipkart_debug.png")
        
        # Dump some HTML
        html = await page.content()
        print(f"HTML Length: {len(html)}")
        
        # Look for typical product classes or links
        links = await page.locator("a").evaluate_all("els => els.map(e => e.href)")
        print(f"Total links: {len(links)}")
        print("First 20 links:")
        for l in links[:20]:
            print(f"  {l}")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
