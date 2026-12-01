CREATE TABLE demo_index_evaluations (
 user_id TEXT PRIMARY KEY REFERENCES users(id),
 score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100),
 training_score INTEGER NOT NULL CHECK(training_score BETWEEN 0 AND 100),
 competition_score INTEGER NOT NULL CHECK(competition_score BETWEEN 0 AND 100),
 social_score INTEGER NOT NULL CHECK(social_score BETWEEN 0 AND 100),
 training_note TEXT NOT NULL,competition_note TEXT NOT NULL,social_note TEXT NOT NULL,
 source TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
