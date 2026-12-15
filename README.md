<div align="center">

# Plug & Power

### A smarter starting point for your electric journey

Find charging stations, estimate your range, plan a trip and follow EV news
in one India-focused app.

[![Live app](https://img.shields.io/badge/Explore_the_app-plugpower.vercel.app-16a34a?style=for-the-badge)](https://plugpower.vercel.app/)
[![React](https://img.shields.io/badge/React-18-087ea4?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ecf8e?style=flat-square&logo=supabase)](https://supabase.com/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)

**[Live app](https://plugpower.vercel.app/)** &nbsp; | &nbsp;
**[Quick start](#quick-start)** &nbsp; | &nbsp;
**[System design](#system-design)** &nbsp; | &nbsp;
**[Backend setup](#backend-setup)** &nbsp; | &nbsp;
**[Known limitations](#known-limitations)**

</div>

---

## Explore

| Feature | What you can do |
| --- | --- |
| [Charging stations](https://plugpower.vercel.app/stations) | Browse nearby stations from Open Charge Map. |
| [Trip planner](https://plugpower.vercel.app/trip-planner) | Search for places or select points on a map, estimate a route, and discover possible charging stops. |
| [Range & cost calculator](https://plugpower.vercel.app/calculator) | Estimate range and charging cost using vehicle, traffic, weather and tariff inputs. |
| [Your dashboard](https://plugpower.vercel.app/dashboard) | Sign in to record charging sessions and self-reported benefits, and see monthly summaries. |
| EV updates | Read recent Google News headlines from [around the world](https://plugpower.vercel.app/updates/world) or [India](https://plugpower.vercel.app/updates/india). |

> **Before you travel:** routes, range, costs and charging times are estimates.
> Check the station's compatibility, access and operating status independently.

## System design

The browser runs the React app served by Vercel. It talks directly to Supabase
for authentication and personal data, and calls Edge Functions for external
services. Provider API keys stay on the backend.

```mermaid
flowchart TB
    Visitor([Visitor]) -->|Opens website| Vercel[Vercel hosting]
    Vercel -->|Serves frontend| App[React app in browser]

    subgraph Frontend
        App --> Pages[Pages and components]
        Pages --> Map[Leaflet map picker]
        Pages --> Notify[Browser notifications]
    end

    subgraph Supabase
        Auth[Supabase Auth]
        DB[(Postgres database<br/>and row-level security)]
        Stations[stations function]
        Routing[routing function]
        News[news function]
    end

    Pages -->|Sign in| Auth
    Pages -->|User records and saved trips| DB
    Pages -->|Find stations| Stations
    Pages -->|Places and routes| Routing
    Pages -->|Headlines| News
    Routing -->|Shared request budget| DB

    Stations --> OCM[Open Charge Map]
    Routing --> ORS[OpenRouteService]
    News --> Google[Google News RSS]
    Map --> OSM[OpenStreetMap tiles]
```

### Tech stack

| Layer | Technologies | Role |
| --- | --- | --- |
| Frontend | React, TypeScript, React Router | Interactive pages and client-side navigation. |
| UI & maps | Tailwind CSS, Lucide React, Leaflet | Styling, icons and map-based location selection. |
| Backend | Supabase Auth, Postgres, Row Level Security, Edge Functions | Authentication, private user data and provider integrations. |
| External services | Open Charge Map, OpenRouteService, OpenStreetMap, Google News RSS | Station listings, routing, map tiles and news headlines. |
| Build & hosting | Vite, Node.js, npm, Vercel | Local development, production builds and frontend hosting. |

<details>
<summary><strong>Website and project structure</strong></summary>

**Website routes**

```text
/                 Home
/about            About
/stations         Charging stations
/calculator       Range and cost calculator
/trip-planner     Trip planning and saved trips
/dashboard        Personal dashboard
/login            Sign in and sign up
/updates/world    Worldwide EV news
/updates/india    India EV news
/contact          Contact page
```

**Project folders**

```text
src/
  components/     Reusable UI, map picker and tracking
  context/        Authentication context
  data/           Feature data and calculation helpers
  pages/          Website pages
public/           Static assets and notification service worker
supabase/
  functions/      stations, routing and news Edge Functions
  migrations/     Database schema, policies and routing budget
tests/            Focused Node.js tests
```

</details>

## Quick start

### 1. Prerequisites

- [Node.js 24](https://nodejs.org/) and npm. Node 24 is also needed for the
  included tests that import TypeScript directly.
- Git.
- A Supabase project with the app's migrations and Edge Functions deployed.
  See [Backend setup](#backend-setup) to create your own.

### 2. Clone and install

Run these commands in a terminal:

```sh
git clone https://github.com/12Rishit/PlugPower.git
cd PlugPower
npm ci
```

### 3. Configure the frontend

Copy `.env.example` to `.env` in the project root. For example, run
`copy .env.example .env` in Windows Command Prompt, or
`cp .env.example .env` in PowerShell, macOS or Linux. Edit `.env`:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Find the project URL and **anon** key in your Supabase project's API settings.
These values identify the backend used by your local frontend. Use your own
project or one you have permission to access.

> `VITE_` variables are included in browser code. Never put a Supabase
> service-role key, Open Charge Map key, or OpenRouteService key in `.env`
> as a `VITE_` variable. The `.env` file is ignored by Git.

### 4. Start the app

```sh
npm run dev
```

Open the localhost URL printed by Vite, normally
[http://localhost:5173](http://localhost:5173). If you change `.env`, restart
the development server.

<details>
<summary><strong>Windows tip: Node or npm is not recognized</strong></summary>

Install Node.js and reopen your terminal. If you use a portable Node
installation, add its folder to `PATH` in the terminal you are using. The
syntax differs between Command Prompt and PowerShell. For example, in
**Command Prompt**:

```bat
set "PATH=C:\path\to\node;%PATH%"
```

Replace `C:\path\to\node` with the folder containing `node.exe` and `npm.cmd`.
Check with `node --version` and `npm --version`.

</details>

## Backend setup

The local Vite frontend connects to the Supabase project in `.env`; starting
Vite does **not** start a local database or local Edge Functions.

<details>
<summary><strong>Set up your own Supabase project</strong></summary>

1. Create a [Supabase project](https://supabase.com/) and add its URL and anon
   key to `.env` as shown above.
2. Log in and link the Supabase CLI from the project root. Replace the
   placeholder with your project reference:

   ```sh
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

   Review the target project and migrations before confirming. The migrations
   create profiles, tracking tables, saved trips, favourites and the shared
   routing budget, with owner-scoped policies for personal data.
3. Obtain API keys from [Open Charge Map](https://openchargemap.org/) and
   [OpenRouteService](https://openrouteservice.org/). Create a separate
   `.env.supabase.local` file in the project root:

   ```dotenv
   OPENCHARGEMAP_API_KEY=YOUR_OPEN_CHARGE_MAP_KEY
   OPENROUTESERVICE_API_KEY=YOUR_OPENROUTESERVICE_KEY
   ```

   Upload the keys as Edge Function secrets:

   ```sh
   npx supabase secrets set --env-file .env.supabase.local
   ```

   This file matches the Git ignore rules. Keep it private and never commit
   keys. Supabase supplies its own URL and service-role key to hosted functions.
4. Deploy the public Edge Functions:

   ```sh
   npx supabase functions deploy stations --no-verify-jwt --use-api
   npx supabase functions deploy routing --no-verify-jwt --use-api
   npx supabase functions deploy news --no-verify-jwt --use-api
   ```

   These endpoints are public; `--no-verify-jwt` disables gateway JWT
   verification for them. The routing quota is shared across visitors, not
   per client. Monitor usage and add gateway-level per-client limits before
   a public deployment.
5. In Supabase Authentication URL Configuration, allow
   `http://localhost:5173/dashboard` for email-confirmation redirects. Add
   the equivalent `127.0.0.1` URL if you use it, and your deployed dashboard
   URL for production. Sign-up details are stored in user metadata; a profile
   is created on the first authenticated visit. Users can complete it if
   details are missing or a username is already taken.

</details>

<details>
<summary><strong>How the services fit together</strong></summary>

| Service | Purpose |
| --- | --- |
| Supabase Auth & database | Accounts, profiles, charging sessions, benefit records, saved trips and favourites. |
| Supabase Edge Functions | Server-side access to station, routing and news providers. |
| Open Charge Map | Station directory; an API key is required. |
| OpenRouteService | Place search and driving estimates; an API key is required. |
| OpenStreetMap | Map tiles for choosing trip endpoints. Follow its tile usage policy or use an appropriate provider for production traffic. |
| Google News RSS | English-language headlines and links, without an API key. |

The planner sends entered places and coordinates to OpenRouteService and
queries Open Charge Map near the route. Browser location is requested only
when the user chooses it. Routing has a shared limit of 120 requests per
minute and 1,000 per UTC day; it fails closed if the budget database is
unavailable.

</details>

## Development

```sh
npm run dev       # Start the development server
npm run build     # Build for production
npm run preview   # Preview a production build
npm run lint      # Run ESLint
node --test       # Run the included tests (Node 24)
```

The app is built with React, TypeScript, Vite, Tailwind CSS, Leaflet and
Supabase. Frontend code lives in `src/`, Edge Functions and migrations in
`supabase/`, and focused tests in `tests/`. Vercel rewrites client-side routes
to the app entry point. GitHub Actions runs lint, tests and a build on pushes
and pull requests using placeholder frontend configuration; it does not
connect to a live Supabase project.

## Known limitations

- **Station availability:** listings are not connected to a live operator
  feed. Connector availability and power status are unknown; sample stations
  are not live data. The station page searches around the selected city or
  the coordinates returned by the browser. On phones, location sharing
  requires HTTPS and permission in both the browser and device settings.
- **Trip planning:** mapped addresses and roads can be incomplete. Results
  suggest possible first stops, not a complete multi-stop itinerary. Up to
  100 matching nearby stations are checked using estimated driving distance
  from the start; road routes and snapped coordinates may not represent
  actual station access. Connector and vehicle data can be inaccurate.
- **Notifications:** require permission and service-worker support. They are
  triggered when a trip is planned while the page is open; they do not
  monitor the vehicle's battery.
- **Tracking:** sessions and FAME II benefits are manually entered. Benefit
  amounts and statuses do not establish eligibility or payment. Monthly
  reports use the recorded sessions.
- **News:** headlines are fetched on page load or region change, not
  continuously. Each page shows up to 30 English-language results from the
  past 14 days; responses may be cached for up to 15 minutes. Google can
  change or block its feed, in which case the page shows an error and a
  Google News link.
- **Contact and footer:** the contact form does not send messages. The phone
  number and Bengaluru address are examples, not working contact details;
  replace them in `src/data/contact.ts`. Privacy and terms pages and social
  links are not yet implemented.

## License

Distributed under the [MIT License](LICENSE).

---

<div align="center">
  Built for curious EV drivers and more informed journeys.
</div>
