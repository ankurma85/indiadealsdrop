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
    'electronics': [
        'laptop','phone','mobile','tablet','headphone','camera','tv','monitor',
        'keyboard','mouse','charger','speaker','ssd','ram','iphone','samsung',
        'oneplus','earphone','buds','ipad','smartwatch','television','redmi',
        'realme','oppo','vivo','poco','asus','lenovo','hp','dell','acer',
        'power bank','powerbank','usb','hdmi','adapter','cable','router','wifi',
        'bluetooth','airpods','earbuds','neckband','led','processor','gpu',
        'pendrive','hard disk','hard drive','webcam','printer','graphics card',
        'mi','sony','lg','boAt','boat','jbl','noise','pnb','zebronics',
    ],
    'kitchen': [
        'cooker','pan','induction','chimney','mixer','grinder','kettle','bottle',
        'knife','spatula','tawa','juicer','toaster','oven','air fryer','pressure',
        'kadai','cookware','utensil','bowl','plate','cup','mug','flask','thermos',
        'refrigerator','fridge','washing machine','dishwasher','microwave',
    ],
    'fashion': [
        'shirt','tshirt','t-shirt','jeans','dress','kurta','saree','shoes',
        'sneakers','jacket','hoodie','socks','watch','sunglasses','handbag',
        'wallet','sandal','leggings','top','kurti','palazzo','salwar','dupatta',
        'heels','boots','loafers','cap','hat','belt','trouser','blazer','suit',
        'innerwear','brief','bra','lingerie','trackpant','shorts','skirt','blouse',
    ],
    'home': [
        'sofa','curtain','bedsheet','pillow','rug','lamp','bulb','chair','table',
        'shelf','hanger','clock','vase','mattress','bed','blanket','towel',
        'doormat','laundry','vacuum','broom','mop','bucket','dustbin','organiser',
        'photo frame','wall art','mirror','candle','decoration','fairy light',
    ],
    'beauty': [
        'lipstick','shampoo','cream','serum','lotion','face wash','sunscreen',
        'perfume','makeup','eyeliner','mascara','conditioner','moisturiser',
        'body wash','face mask','toner','foundation','blush','kajal','nail polish',
        'hair oil','hair serum','face oil','deodorant','body lotion','lip balm',
        'face scrub','under eye','hair color','henna','beard',
    ],
    'sports': [
        'cricket','bat','ball','badminton','racket','dumbbells','treadmill',
        'cycle','yoga mat','jersey','gym','yoga','football','cycling','protein',
        'fitness','dumbbell','exercise','skipping','sports shoes','running',
        'swimming','gloves','shin guard','helmet','basketball','volleyball',
        'whey','supplement','creatine','shaker',
    ],
    'books': [
        'book','novel','paperback','hardcover','comics','biography','textbook',
        'encyclopedia','magazine','journal','notebook','planner','diary',
    ],
    'toys': [
        'toy','doll','puzzle','lego','board game','diaper','baby','stroller',
        'action figure','cradle','rattle','stuffed','tricycle','scooter',
        'remote control','rc car','play','kids','children',
    ],
    'grocery': [
        'tea','coffee','rice','oil','soap','detergent','pasta','snack',
        'chocolate','biscuit','almond','cashew','dal','flour','sugar','juice',
        'ghee','spice','sauce','pickle','jam','honey','dry fruit','oats',
        'cornflakes','cereal','noodles','chips','popcorn','drink','water',
        'mineral water','vitamin','health drink',
    ],
}

# Pre-compile word-boundary patterns once at import time for performance.
# Using \b ensures "fan" won't match inside "shampoo", "phone" won't match
# inside "earphone" (which is its own keyword), etc.
# Multi-word keywords (e.g. "air fryer") are matched as literal phrases with \b on edges.
_CATEGORY_PATTERNS: dict[str, re.Pattern] = {}

def _build_patterns() -> None:
    for cat, keywords in CATEGORY_MAP.items():
        # Sort longest keywords first so multi-word phrases match before substrings
        sorted_kws = sorted(keywords, key=len, reverse=True)
        pattern = '|'.join(r'\b' + re.escape(kw) + r'\b' for kw in sorted_kws)
        _CATEGORY_PATTERNS[cat] = re.compile(pattern, re.IGNORECASE)

def guess_category(title: str) -> str:
    """
    Returns the best-matching category slug for a product title.

    Fixes applied vs the naive version:
    - Bug 1 (first-match wins): Scores ALL categories, picks the highest.
    - Bug 2 (substring false positives): Uses \\b word-boundary regex so
      "fan" inside "shampoo" won't match, "phone" inside "earphone" won't
      double-count, "laptop" inside "laptop stand" is a full-word match only.
    - Bug 3 (no weighting): Category with most keyword hits wins; ties are
      broken by whichever has more total characters matched (specificity).
    """
    if not _CATEGORY_PATTERNS:
        _build_patterns()

    best_cat = 'electronics'   # sensible default for Indian e-commerce
    best_score = 0
    best_chars = 0

    for cat, pattern in _CATEGORY_PATTERNS.items():
        matches = pattern.findall(title)
        score = len(matches)
        if score == 0:
            continue
        chars = sum(len(m) for m in matches)   # tie-break by total chars matched
        if score > best_score or (score == best_score and chars > best_chars):
            best_score = score
            best_chars = chars
            best_cat = cat

    return best_cat

