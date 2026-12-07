CREATE TABLE athlete_setup (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 step INTEGER NOT NULL DEFAULT 1 CHECK(step BETWEEN 1 AND 5),
 preferences TEXT NOT NULL DEFAULT '{}'
);

-- Resume existing athlete drafts at their corresponding stage.
INSERT INTO athlete_setup(user_id,step)
SELECT id,CASE onboarding_step WHEN 1 THEN 2 WHEN 2 THEN 3 ELSE 5 END
FROM users WHERE role='athlete' AND onboarding_complete=0;

CREATE TABLE athlete_photos (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 mime TEXT NOT NULL,
 bytes BLOB NOT NULL
);
CREATE INDEX athlete_photos_owner ON athlete_photos(user_id);

CREATE TABLE instagram_authorizations (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 session_hash TEXT NOT NULL REFERENCES sessions(token_hash) ON DELETE CASCADE,
 state_hash TEXT NOT NULL UNIQUE,
 expires_at INTEGER NOT NULL,
 return_to TEXT NOT NULL
);

CREATE TABLE instagram_imports (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 generation TEXT NOT NULL,
 stage TEXT NOT NULL,
 credentials TEXT,
 credentials_expires_at INTEGER,
 account_hash TEXT,
 authorized_at INTEGER,
 scenario TEXT,
 result TEXT,
 updated_at INTEGER NOT NULL
);
