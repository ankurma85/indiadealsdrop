-- ═══════════════════════════════════════════════════════════════════════
-- IndiaDealsDrop — Retroactive Category Fix
-- Run once from the Supabase SQL editor after deploying the updated ai.ts
-- ═══════════════════════════════════════════════════════════════════════

-- ── Step 0: Preview current distribution ───────────────────────────────
SELECT
  COALESCE(c.slug, 'NULL') AS category_slug,
  COUNT(*) AS deal_count
FROM deals d
LEFT JOIN categories c ON c.id = d.category_id
WHERE d.is_active = true
GROUP BY c.slug
ORDER BY deal_count DESC;

-- ── Step 1: Fix deals with NULL category_id ────────────────────────────
-- Assign 'electronics' as a safe default (most common on Indian e-commerce)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'electronics')
WHERE category_id IS NULL
  AND is_active = true;

-- ── Step 2: Fix deals wrongly assigned to 'grocery' ───────────────────
-- These were miscategorised by the old first-match-wins + wrong default logic.
-- Re-route each deal based on title keywords.

-- Electronics (was: grocery)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'electronics')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'grocery')
  AND (
    title ILIKE '%laptop%' OR title ILIKE '%phone%' OR title ILIKE '%mobile%'
    OR title ILIKE '%tablet%' OR title ILIKE '%headphone%' OR title ILIKE '%earphone%'
    OR title ILIKE '%earbuds%' OR title ILIKE '%speaker%' OR title ILIKE '%camera%'
    OR title ILIKE '%monitor%' OR title ILIKE '%keyboard%' OR title ILIKE '%ssd%'
    OR title ILIKE '%smartwatch%' OR title ILIKE '%television%' OR title ILIKE '% tv %'
    OR title ILIKE '%charger%' OR title ILIKE '%router%' OR title ILIKE '%pendrive%'
    OR title ILIKE '%iphone%' OR title ILIKE '%samsung%' OR title ILIKE '%oneplus%'
    OR title ILIKE '%redmi%' OR title ILIKE '%realme%' OR title ILIKE '%airpods%'
    OR title ILIKE '%printer%' OR title ILIKE '%webcam%' OR title ILIKE '%hard disk%'
  );

-- Kitchen (was: grocery)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'kitchen')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'grocery')
  AND (
    title ILIKE '%cooker%' OR title ILIKE '% pan %' OR title ILIKE '%induction%'
    OR title ILIKE '%chimney%' OR title ILIKE '%mixer%' OR title ILIKE '%grinder%'
    OR title ILIKE '%kettle%' OR title ILIKE '%tawa%' OR title ILIKE '%juicer%'
    OR title ILIKE '%toaster%' OR title ILIKE '%microwave%' OR title ILIKE '%air fryer%'
    OR title ILIKE '%refrigerator%' OR title ILIKE '%fridge%' OR title ILIKE '%washing machine%'
    OR title ILIKE '%cookware%' OR title ILIKE '%kadai%'
  );

-- Beauty (was: grocery)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'beauty')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'grocery')
  AND (
    title ILIKE '%lipstick%' OR title ILIKE '%shampoo%' OR title ILIKE '%serum%'
    OR title ILIKE '%lotion%' OR title ILIKE '%face wash%' OR title ILIKE '%sunscreen%'
    OR title ILIKE '%perfume%' OR title ILIKE '%makeup%' OR title ILIKE '%eyeliner%'
    OR title ILIKE '%mascara%' OR title ILIKE '%conditioner%' OR title ILIKE '%moisturiser%'
    OR title ILIKE '%body wash%' OR title ILIKE '%face mask%' OR title ILIKE '%deodorant%'
    OR title ILIKE '%hair oil%' OR title ILIKE '%hair color%' OR title ILIKE '%lip balm%'
    OR title ILIKE '%kajal%' OR title ILIKE '%nail polish%'
  );

-- Home (was: grocery)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'home')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'grocery')
  AND (
    title ILIKE '%bedsheet%' OR title ILIKE '%pillow%' OR title ILIKE '%mattress%'
    OR title ILIKE '%blanket%' OR title ILIKE '%curtain%' OR title ILIKE '% rug %'
    OR title ILIKE '%towel%' OR title ILIKE '%sofa%' OR title ILIKE '%vacuum%'
    OR title ILIKE '%doormat%' OR title ILIKE '%wall art%' OR title ILIKE '%photo frame%'
    OR title ILIKE '%organiser%' OR title ILIKE '%dustbin%' OR title ILIKE '%fairy light%'
  );

-- Sports (was: grocery)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'sports')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'grocery')
  AND (
    title ILIKE '%cricket%' OR title ILIKE '%badminton%' OR title ILIKE '%dumbbell%'
    OR title ILIKE '%treadmill%' OR title ILIKE '%yoga mat%' OR title ILIKE '%gym%'
    OR title ILIKE '%protein%' OR title ILIKE '%whey%' OR title ILIKE '%cycling%'
    OR title ILIKE '%running shoes%' OR title ILIKE '%sports shoes%'
    OR title ILIKE '%football%' OR title ILIKE '%basketball%' OR title ILIKE '%volleyball%'
    OR title ILIKE '%skipping%' OR title ILIKE '%creatine%'
  );

-- Fashion (was: grocery)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'fashion')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'grocery')
  AND (
    title ILIKE '%shirt%' OR title ILIKE '%tshirt%' OR title ILIKE '% jeans%'
    OR title ILIKE '%kurta%' OR title ILIKE '%saree%' OR title ILIKE '%jacket%'
    OR title ILIKE '%hoodie%' OR title ILIKE '%sneakers%' OR title ILIKE '%handbag%'
    OR title ILIKE '%wallet%' OR title ILIKE '%sandal%' OR title ILIKE '%leggings%'
    OR title ILIKE '%kurti%' OR title ILIKE '%blazer%' OR title ILIKE '% suit %'
    OR title ILIKE '%innerwear%' OR title ILIKE '%trackpant%'
  );

-- Books (was: grocery)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'books')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'grocery')
  AND (
    title ILIKE '%book%' OR title ILIKE '%novel%' OR title ILIKE '%paperback%'
    OR title ILIKE '%hardcover%' OR title ILIKE '%textbook%' OR title ILIKE '%biography%'
    OR title ILIKE '%kindle%' OR title ILIKE '%ebook%' OR title ILIKE '%audiobook%'
    OR title ILIKE '%comics%'
  );

-- Toys (was: grocery)
UPDATE deals
SET category_id = (SELECT id FROM categories WHERE slug = 'toys')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'grocery')
  AND (
    title ILIKE '%toy%' OR title ILIKE '% doll%' OR title ILIKE '%lego%'
    OR title ILIKE '%board game%' OR title ILIKE '%diaper%' OR title ILIKE '%stroller%'
    OR title ILIKE '%action figure%' OR title ILIKE '%baby%' OR title ILIKE '%tricycle%'
    OR title ILIKE '%rc car%' OR title ILIKE '%remote control car%'
  );

-- ── Step 3: Verify updated distribution ────────────────────────────────
SELECT
  COALESCE(c.slug, 'NULL') AS category_slug,
  COUNT(*) AS deal_count
FROM deals d
LEFT JOIN categories c ON c.id = d.category_id
WHERE d.is_active = true
GROUP BY c.slug
ORDER BY deal_count DESC;
