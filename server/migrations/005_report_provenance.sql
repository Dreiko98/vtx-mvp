ALTER TABLE results ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0 CHECK(is_demo IN (0,1));
UPDATE results SET is_demo=1 WHERE source='Synthetic demo report · manually entered';
