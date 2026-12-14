# Plug & Power

## Run locally

Install Node.js, run `npm ci`, then run `npm run dev`. Configure
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` for the
Supabase project used by the app.

The phone number and office address on the contact page are examples, not
working contact details. Replace them in `src/data/contact.ts` before use.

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

## Trip planner setup

The trip planner uses OpenRouteService for place search and driving directions.
Create an API key and configure it as the Supabase Edge Function secret
`OPENROUTESERVICE_API_KEY`; do not put it in a frontend environment variable.
Apply `20261214120000_create_saved_trips_and_stations.sql` and
`20261214130000_limit_routing_requests.sql` before deploying the `routing` and
updated `stations` functions. Saved trips and favourite stations are private
to the signed-in user. Routing requests share a server-side limit of 120 per
minute and 1,000 per UTC day. The limit protects the provider quota but does
not prevent one visitor from consuming the shared budget; monitor usage and
add gateway-level per-client limits for a public deployment. The routing
function fails closed if the budget database is unavailable.

The planner sends entered places and coordinates to OpenRouteService and
queries Open Charge Map near the route. Users can also choose either endpoint
on an OpenStreetMap map or enter coordinates; map tiles are requested from
OpenStreetMap, and browser location is requested only when the user chooses
that option. OpenStreetMap's public tile service is subject to its usage
policy; use an appropriate tile provider for production traffic. Not every
building, address, or road is mapped, so an exact point may still not be
routable. Results show possible first stops,
not a complete multi-stop itinerary. Up to 100 nearby matching stations are
checked using estimated driving distance from the starting place; the road
route can differ from the original route, and snapped coordinates may not
reflect actual station access. Connector and vehicle data can be incomplete
or inaccurate. Range, road distance, cost, and charging times are estimates;
confirm compatibility, access, and station operation before travelling.
Notifications require browser permission and service-worker support and are
triggered only when a trip is planned while the page is open. They do not
monitor the vehicle's battery.

## EV news setup

Deploy the public `news` Supabase Edge Function to enable worldwide and India
EV news pages. It fetches Google News RSS search results without an API key;
the interface displays headlines, publishers and dates with links rather than
republishing articles. Results are in English, limited to 30 per page, and may
be cached for up to 15 minutes. Google can change or block access to its feed;
the page displays an error and links to Google News when that happens.
