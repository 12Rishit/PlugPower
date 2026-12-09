/*
# Create profiles table for user accounts with vehicle selection

1. New Tables
- `profiles`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user; one profile per user)
  - `full_name` (text, not null) — display name entered at sign-up
  - `username` (text, not null, unique case-insensitive) — public handle
  - `phone` (text, nullable) — phone with country code, e.g. +91 98765 43210
  - `vehicle_id` (text, nullable) — id of the selected EV model from the app catalog
  - `created_at` (timestamptz, default now)

2. Security
- Enable RLS on `profiles`.
- Grant SELECT, INSERT, UPDATE to `authenticated` only (no anon; the app requires sign-in).
- Owner-scoped policies: each user can read/insert/update only their own profile row.
- Unique index on lower(username) so two accounts cannot differ only by case.
- Unique index on user_id so each user has at most one profile.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  full_name text NOT NULL,
  username text NOT NULL,
  phone text,
  vehicle_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_user_id_key ON profiles (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_key ON profiles (lower(username));

GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own profile" ON profiles;
CREATE POLICY "Users can create own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
