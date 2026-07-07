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
    'electronics': ['laptop','phone','mobile','tablet','headphone','camera','tv','monitor','keyboard','mouse','charger','speaker','ssd','ram','iphone','samsung','oneplus','earphone','buds','ipad','smartwatch','television'],
    'kitchen':     ['cooker','pan','induction','chimney','mixer','grinder','kettle','bottle','knife','spatula','tawa','juicer','toaster','oven','air fryer'],
    'fashion':     ['shirt','tshirt','jeans','dress','kurta','saree','shoes','sneakers','jacket','hoodie','socks','watch','sunglasses','handbag','wallet','sandal'],
    'home':        ['sofa','curtain','bedsheet','pillow','rug','lamp','bulb','chair','table','shelf','hanger','clock','vase','mattress'],
    'beauty':      ['lipstick','shampoo','cream','serum','lotion','face wash','sunscreen','perfume','makeup','eyeliner','mascara','conditioner','moisturiser'],
    'sports':      ['cricket','bat','ball','badminton','racket','dumbbells','treadmill','cycle','yoga mat','shoes','jersey','gym','yoga','football','cycling','protein','fitness','dumbell'],
    'books':       ['book','novel','paperback','hardcover','comics','biography','textbook','encyclopedia'],
    'toys':        ['toy','doll','puzzle','lego','board game','diaper','baby','stroller','action figure','cradle'],
    'grocery':     ['tea','coffee','rice','oil','soap','detergent','pasta','snack','chocolate','biscuit','almond','cashew','dal','flour','sugar','juice','ghee','spice'],
}

def guess_category(title: str) -> str:
    t = title.lower()
    for cat, keywords in CATEGORY_MAP.items():
        if any(k in t for k in keywords):
            return cat
    return 'grocery'
