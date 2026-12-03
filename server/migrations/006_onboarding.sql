ALTER TABLE users ADD COLUMN onboarding_step INTEGER NOT NULL DEFAULT 3 CHECK(onboarding_step BETWEEN 1 AND 3);
ALTER TABLE users ADD COLUMN onboarding_complete INTEGER NOT NULL DEFAULT 1 CHECK(onboarding_complete IN (0,1));
