-- Preserve accepted legacy records while moving management out of proposals.
ALTER TABLE sponsorships ADD COLUMN start_date TEXT;
ALTER TABLE sponsorships ADD COLUMN end_date TEXT;
ALTER TABLE sponsorships ADD COLUMN operational_terms TEXT;
ALTER TABLE sponsorships ADD COLUMN review_date TEXT;
ALTER TABLE sponsorships ADD COLUMN amount REAL CHECK(amount IS NULL OR amount >= 0);
UPDATE sponsorships SET
 start_date=(SELECT start_date FROM proposals WHERE id=proposal_id),
 end_date=(SELECT end_date FROM proposals WHERE id=proposal_id),
 operational_terms=(SELECT terms FROM proposals WHERE id=proposal_id),
 amount=(SELECT value FROM proposals WHERE id=proposal_id);
ALTER TABLE deliverables ADD COLUMN description TEXT NOT NULL DEFAULT '';
UPDATE deliverables SET description=title WHERE description='';

CREATE TABLE funding_campaigns (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, organizer TEXT NOT NULL,
 segment TEXT NOT NULL CHECK(segment IN ('athlete','club','team')),
 description TEXT NOT NULL, goal REAL NOT NULL, raised REAL NOT NULL,
 deadline TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('active','closed')),
 source TEXT NOT NULL
);
CREATE TABLE campaign_interest (
 campaign_id TEXT NOT NULL REFERENCES funding_campaigns(id),
 brand_id TEXT NOT NULL REFERENCES users(id),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 PRIMARY KEY(campaign_id,brand_id)
);
INSERT INTO funding_campaigns VALUES
 ('demo-funding-athlete','A season on the start line','Lucia Ferrer','athlete','Example campaign for race travel and equipment.',5000,2850,date('now','+90 days'),'active','Synthetic example; not connected to VTX'),
 ('demo-funding-club','Community trail access','Sierra Endurance Club','club','Example campaign for shared equipment and inclusive club sessions.',8000,4200,date('now','+120 days'),'active','Synthetic example; not connected to VTX'),
 ('demo-funding-team','The next team relay','Coastal Endurance Team','team','Example campaign for team entry fees and transport.',6500,3100,date('now','+100 days'),'active','Synthetic example; not connected to VTX');
