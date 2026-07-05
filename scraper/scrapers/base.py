import re

def parse_inr(text: str) -> float:
    """Parse an INR price string to float.

    Handles:  '₹1,299', 'Rs. 2,499.00', '1299', '₹ 45,000.50'
    Returns 0.0 on any parse failure.
    """
    if not text:
        return 0.0
    # Remove everything except digits and dots, then strip edge dots
    # (e.g. 'Rs. 2,499.00' → '.2499.00' → '2499.00')
    cleaned = re.sub(r'[^\d.]', '', text.replace(',', '')).strip('.')
    if not cleaned:
        return 0.0
    # Collapse multiple internal dots: keep only the last one as decimal
    # e.g. '2499.00' is fine; '249900' is also fine
    parts = cleaned.split('.')
    if len(parts) > 2:
        # e.g. '1.23.456.50' → integer part = '123456', frac = '50'
        cleaned = ''.join(parts[:-1]) + '.' + parts[-1]
    try:
        return float(cleaned)
    except ValueError:
        return 0.0

CATEGORY_MAP = {
    'electronics': ['laptop','phone','mobile','tablet','headphone','camera','tv','monitor','keyboard','mouse','charger','speaker'],
    'fashion':     ['shirt','jeans','shoes','saree','kurta','dress','jacket','watch','bag','wallet','sneaker','sandal'],
    'home':        ['mixer','cooker','fan','mattress','pillow','sofa','curtain','lamp','vacuum','iron','kettle','pressure'],
    'beauty':      ['serum','moisturiser','lipstick','shampoo','conditioner','sunscreen','perfume','foundation','mascara','cream'],
    'grocery':     ['oil','rice','dal','flour','sugar','tea','coffee','biscuit','snack','juice','ghee','spice'],
    'sports':      ['gym','yoga','cricket','football','cycling','protein','fitness','dumbell','treadmill'],
}

def guess_category(title: str) -> str:
    t = title.lower()
    for cat, keywords in CATEGORY_MAP.items():
        if any(k in t for k in keywords):
            return cat
    return 'other'
