import re

def parse_inr(text: str) -> float:
    """Parse an INR price string to float.

    Handles:  '₹1,299', 'Rs. 2,499.00', '1299', '₹ 45,000.50'
    Returns 0.0 on any parse failure.
    """
    if not text:
        return 0.0
    cleaned = re.sub(r'[^\d.]', '', text.replace(',', '')).strip('.')
    if not cleaned:
        return 0.0
    parts = cleaned.split('.')
    if len(parts) > 2:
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
        'sweater','sweatshirt','pullover',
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
        'cycle','yoga mat','jersey','gym','yoga','football','cycling',
        'fitness','dumbbell','exercise','skipping','sports shoes','running',
        'swimming','gloves','shin guard','helmet','basketball','volleyball',
        'whey','protein powder','creatine','shaker',
    ],
    'books': [
        'book','novel','paperback','hardcover','comics','biography','textbook',
        'encyclopedia','magazine','journal','notebook','planner','diary',
    ],
    'toys': [
        'toy','doll','puzzle','lego','board game',
        'action figure','cradle','rattle','stuffed','tricycle','scooter',
        'remote control','rc car','play','kids','children',
    ],
    'baby': [
        'baby','diaper','diapers','nappy','wipes','baby wipes','stroller',
        'pacifier','onesie','infant','baby food','baby oil','baby powder',
        'baby lotion','baby shampoo','bassinet','high chair','baby carrier',
    ],
    'health': [
        'vitamin','vitamins','multivitamin','supplement','supplements',
        'magnesium','ashwagandha','immunity','immunity booster','capsule',
        'capsules','tablet','tablets','probiotics','fish oil','omega 3',
        'calcium','biotin','collagen','health drink',
    ],
    'grocery': [
        'tea','coffee','rice','oil','soap','detergent','pasta','snack',
        'chocolate','biscuit','almond','cashew','dal','flour','sugar','juice',
        'ghee','spice','sauce','pickle','jam','honey','dry fruit','oats',
        'cornflakes','cereal','noodles','chips','popcorn','drink','water',
        'mineral water',
    ],
}

_CATEGORY_PATTERNS: dict[str, re.Pattern] = {}

def _build_patterns() -> None:
    for cat, keywords in CATEGORY_MAP.items():
        sorted_kws = sorted(keywords, key=len, reverse=True)
        pattern = '|'.join(r'\b' + re.escape(kw) + r'\b' for kw in sorted_kws)
        _CATEGORY_PATTERNS[cat] = re.compile(pattern, re.IGNORECASE)

def guess_category(title: str) -> str | None:
    """
    Returns the best-matching category slug for a product title, or None
    if nothing matched (caller should route this to 'all'/uncategorized
    rather than guessing — see route.ts, which already handles None by
    calling autoClassifyCategory as a fallback).

    Changes from the previous version:
    - baby/diaper/wipes/stroller/nappy/pacifier/infant/onesie moved out of
      'toys' into a new 'baby' category (diapers/wipes were being tagged toys).
    - new 'health' category for vitamin/supplement/multivitamin/magnesium/
      ashwagandha/immunity/capsule/tablet (previously 'vitamin' sat under
      grocery and 'supplement' sat under sports, so e.g. "Magnesium
      supplement" matched sports via the word 'supplement').
    - kept whey/protein powder/creatine/shaker under sports (gym-specific)
      so fitness supplements and general health supplements don't collide.
    - fallback for zero keyword matches changed from hardcoded 'electronics'
      to None, so unmatched titles land in 'all' instead of being silently
      mis-tagged as electronics.
    """
    if not _CATEGORY_PATTERNS:
        _build_patterns()

    best_cat = None
    best_score = 0
    best_chars = 0

    for cat, pattern in _CATEGORY_PATTERNS.items():
        matches = pattern.findall(title)
        score = len(matches)
        if score == 0:
            continue
        chars = sum(len(m) for m in matches)
        if score > best_score or (score == best_score and chars > best_chars):
            best_score = score
            best_chars = chars
            best_cat = cat

    return best_cat