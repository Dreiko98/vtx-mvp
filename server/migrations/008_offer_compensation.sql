ALTER TABLE offers ADD COLUMN compensation_json TEXT NOT NULL DEFAULT '[]';

-- The reviewed product-testing briefs explicitly request public content and cover product and expenses.
UPDATE offers
SET compensation_json = '["Product Included","Covered Expenses"]'
WHERE type = 'Product'
  AND instr(description, 'Product and expenses are included in the stated collaboration value.') > 0;

-- These demo briefs explicitly cover expenses. The fee terms are agreed separately.
UPDATE offers
SET compensation_json = '["Covered Expenses"]'
WHERE id GLOB 'demo-v2-offer-*'
  AND instr(description, 'Support includes expenses and a content fee; final terms are agreed in the proposal.') > 0;

UPDATE offers
SET type = CASE type
  WHEN 'Product' THEN 'Content'
  WHEN 'Event' THEN 'Event Appearance'
  WHEN 'Sponsorship' THEN 'Athlete Sponsorship'
END
WHERE type IN ('Product','Event','Sponsorship');
