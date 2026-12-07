UPDATE athlete_setup
SET step = CASE WHEN step <= 2 THEN 1 WHEN step = 3 THEN 2 ELSE 3 END
WHERE user_id IN (SELECT id FROM users WHERE onboarding_complete = 0);
