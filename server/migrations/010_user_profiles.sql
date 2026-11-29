-- 010_user_profiles.sql — profile pictures and the demo-data marker (D-128).
--
-- avatar_url points at a static asset under the web origin (public/images/…)
-- seeded for every demo account; NULL is normal for real accounts without a
-- picture, and the UI falls back to initials.
--
-- is_demo_account marks rows the seed script owns. The seed previously
-- recognised its synthetic data by the reserved example.com email domain; the
-- demo accounts now use gmail.com addresses at the owner's request, and a
-- domain pattern would be unsafe on a real deployment — a production re-seed
-- must never sweep up real gmail users. The marker makes the demo-data
-- deletion explicit and domain-independent.
--
-- Additive only: no existing column changes and no existing row is rewritten.
-- The application role already holds SELECT/UPDATE on users (migration 006),
-- which covers the new columns.

ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_demo_account boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS users_demo_account_idx ON users (is_demo_account) WHERE is_demo_account;
