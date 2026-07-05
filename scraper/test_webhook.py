import httpx
import asyncio
import os
from dotenv import load_dotenv

load_dotenv()

WEBHOOK_URL = os.getenv('SCRAPER_WEBHOOK_URL', 'http://localhost:3000/api/webhook/deals')
WEBHOOK_SECRET = os.getenv('SCRAPER_WEBHOOK_SECRET', '')

async def test_webhook():
    test_deals = [
        {
            'title': 'Test Product - Wireless Headphones',
            'price': 1299.0,
            'original_price': 2999.0,
            'product_url': 'https://www.amazon.in/dp/B08K567890',
            'image_url': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300',
            'source': 'amazon',
            'category': 'electronics',
            'coupon_code': 'FLAT20'
        },
        {
            'title': 'Test T-Shirt',
            'price': 499.0,
            'original_price': 999.0,
            'product_url': 'https://www.flipkart.com/p/test-shirt',
            'image_url': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300',
            'source': 'flipkart',
            'category': 'fashion'
        }
    ]

    payload = {
        'secret': WEBHOOK_SECRET,
        'deals': test_deals
    }

    print(f'Sending test payload to {WEBHOOK_URL}...')
    print(f'Payload: {payload}')

    async with httpx.AsyncClient(timeout=30) as client:
        try:
            response = await client.post(WEBHOOK_URL, json=payload)
            print(f'\nResponse Status: {response.status_code}')
            print(f'Response Body: {response.json()}')
        except Exception as e:
            print(f'\nError: {e}')

if __name__ == '__main__':
    asyncio.run(test_webhook())
