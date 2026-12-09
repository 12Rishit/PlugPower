# Plug & Power

## Run locally

Install Node.js, run `npm ci`, then run `npm run dev`. Configure
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` for the
Supabase project used by the app.

For email confirmation, add `http://localhost:5173/dashboard` (and the
equivalent `127.0.0.1` address if used) to the Supabase Authentication URL
Configuration redirect allow list. Add the deployed app's dashboard URL when
deploying. Sign-up details are stored in user metadata and the profile is
created on the first authenticated visit; users can complete their profile
if a username is already taken or details are missing.

## Tracking setup

Apply the migrations in `supabase/migrations` to the configured Supabase
project, including `20261209140000_create_tracking_tables.sql`, using the
Supabase SQL editor or a linked Supabase CLI project. The migration creates
owner-scoped row-level security policies. Users must sign in to add and
manage their own charging sessions and benefit records. Monthly reports are
computed from manually entered sessions. Benefit amounts and statuses are
self-reported and do not establish eligibility or payment under FAME II.
To run the monthly-report tests with Node.js 24 or later, use
`node --test tests/monthlyReport.test.mjs`.

The range calculator uses approximate, user-selected traffic and weather
factors, not live conditions. Keep a safety margin when planning a trip.

Station listings use the `stations` Supabase Edge Function and an Open Charge
Map API key configured server-side as `OPENCHARGEMAP_API_KEY`. Deploy the
function after changing it. The directory does not provide a connected
real-time operator feed; connector availability and live power status are
shown as unknown. Listings or sample stations must not be interpreted as
live availability.
