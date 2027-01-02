# PropFlow AI

**Modern real estate marketplace portfolio** built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, and **Tailwind CSS**, featuring **natural-language AI property search**, **real Leaflet + OpenStreetMap / CARTO interactive maps**, a **real-time mortgage calculator**, a **rule-based PropFlow Assist chatbot**, and a unified **Agent CRM workspace**.

**Live Demo (Production · Phase 2 Full-Stack):** **[https://propflow-ai.pages.dev](https://propflow-ai.pages.dev)** *(Cloudflare Pages, auto-deployed from `main`, backed by Spring Boot 3 + Neon Postgres + JWT)*
**Local Default (Zero-Cost Demo):** Running locally without API env overrides defaults to `mock`/`demo` mode (`$0`, no backend or API keys required).

Designed with an **adapter-ready REST architecture** aligned to an OpenAPI 3.1 contract so **Phase 2: Spring Boot 3 + PostgreSQL + Spring Security JWT** powers Production while local development can still run the zero-cost `mock`/`demo` mode without rewriting UI components.

---

## Key Features (Phase 1 MVP)

- **Editorial Home (`/`)** — Full-bleed architectural hero with search mode tabs (`Buy`, `AI Search`, `Agent CRM`), centered pill AI search bar with quick prompts, Popular Homes, Browse by Category cards, and editorial split banners.
- **Split-Screen Search & Real Leaflet Map (`/buy`)**
  - Sticky AI natural-language parser (deterministic rule-based, handles beds, baths, price ranges, auto-swapping inverted `min > max`, sqft, home type, cities, amenities, removable filter chips, fallback guidance on unclear input, max 300 chars).
  - Horizontal rounded filter pills (`City`, `Max Price`, `Beds`, `Baths`, `Home Type`, `Saved`, `Sort`).
  - **Client-only Leaflet + OpenStreetMap map** (clean Light Mode & CSS-tuned Dark Mode basemap with zero API key or watermark, full OSM attribution, pan/zoom, `fitBounds`, custom price-pill markers, bidirectional hover/click sync Card ↔ Pin, and floating preview card). *Note: CARTO's public tile endpoints currently return an "API KEY REQUIRED" watermark without a key, so OpenStreetMap standard tiles are used as the default $0 keyless provider.*
  - Skeleton loading preview, empty states, and a sticky mobile `390px` `List view / Map view` toggle.
- **No-Reload Property Detail Modal**
  - 2-column LDP layout with multi-photo carousel (`Prev`/`Next`, counter, thumbnails, keyboard `←` / `→` / `Esc`).
  - **Interactive Mortgage Calculator** (`Down Payment 0%–90%`, `APR 0%–15%` with safe `0%` division handling, `10/15/20/30` yr terms, editable tax & insurance, and real-time SVG donut chart).
  - **`Schedule a Tour`** form with 5 date cards, time slots, inline validation, double-submit protection, `localStorage` persistence, and toast shortcut `View in Agent CRM →`.
- **`PropFlow Assist` Floating Chatbot (3 Rule-Based Tasks, $0 API Cost)**
  1. **`SEARCH`** — Converts natural-language requests into structured filters and jumps to `/buy`.
  2. **`ADVISE_LISTING`** — Estimates monthly payment, compares `$/sqft` against the city average, and summarizes amenities/HOA for the active home.
  3. **`SCHEDULE_TOUR`** — Captures a buyer tour lead directly inside chat and saves it to Agent CRM with `source: "AI_CHATBOT"`.
- **Agent CRM Workspace (`/crm`)**
  - Wrapped in `RoleGuard` reading from `AuthContext` (`Demo Mode` 1-click switcher — no login required in Phase 1).
  - 4 KPI tiles (`Total Leads`, `New Leads`, `Scheduled Tours`, `Conversion Rate`), clickable pipeline distribution bar, lead sources breakdown chart (including `AI_CHATBOT`), search/filter table (stacked cards on mobile), inline status updates, and `Reset Demo Data` confirm dialog.
- **Warm Editorial Light & Dark Mode** — WCAG AA (`>= 4.5:1`) contrast pairs, persisted in `localStorage` with zero-flash theme initialization.

---

## Tech Stack

- **Framework:** Next.js 15 App Router (`output: "export"`, `images: { unoptimized: true }`)
- **UI & Styling:** React 19, TypeScript (strict), Tailwind CSS v3, CSS Design Tokens
- **Typography:** `Lora`, `Plus Jakarta Sans`, `Inter` via `next/font/local` (3 self-hosted Latin variable `.woff2` files in `src/app/fonts/`, SIL OFL 1.1)
- **Icons:** `lucide-react`
- **Maps:** `leaflet` + OpenStreetMap contributors / CARTO Basemaps ($0, no API key)
- **Persistence:** Spring Boot 3 + Neon PostgreSQL 17 in Production (local `mock` mode falls back to browser `localStorage` via `MockAdapters`)
- **Hosting:** Cloudflare Pages (static export `out/`, auto-deployed from `main`) + Railway (Spring Boot 3 API) + Neon (PostgreSQL 17)

---

## Project Structure

```text
src/
├── app/                      # App Router routes: /, /buy, /crm, /detail (fallback)
├── components/
│   ├── assist/               # PropFlow Assist floating FAB & 3-task drawer
│   ├── auth/                 # AuthContext, RoleGuard, DemoModeBadge (Option A stub)
│   ├── buy/                  # Split-screen /buy search view
│   ├── calculator/           # Interactive MortgageCalculator + SVG donut
│   ├── crm/                  # Agent CRM dashboard, pipeline & source charts
│   ├── detail/               # No-reload PropertyDetailModal & Schedule a Tour form
│   ├── home/                 # Editorial Home view
│   ├── layout/               # AppHeader, AppFooter, AppProviders
│   ├── map/                  # MapProvider (ssr: false), LeafletMap, PricePin
│   ├── search/               # AiSearchBar, FilterChips, FilterBar
│   └── ui/                   # Logo, SafeImage, ListingCard, ToastProvider, Skeletons, ConfirmModal
├── data/                     # 14 fictional U.S. listings & 8 seed CRM leads
├── domain/                   # Types, pure mortgage math, form validators
├── lib/                      # Formatters & class helpers
└── services/
    ├── contracts.ts          # Service interfaces aligned with docs/02-openapi.yaml
    ├── assist/               # Rule-based assistant (search, advise, tour lead flow)
    └── adapters/
        ├── mock/             # Phase 1 mock/localStorage & rule-based AI parser
        └── http/             # Phase 2 REST client & HTTP adapters (Spring Boot ready)
```

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verification Commands

```bash
npm run lint        # ESLint flat config check (non-interactive)
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm run build       # Static export build into out/
```

---

## Phase 2 Backend, Auth & Security Summary

Implemented in `backend/` and integrated via the frontend HTTP/JWT adapters powering Production, without breaking local Phase 1 `mock`/`demo` defaults:

- **Backend & Database:** Spring Boot 3.3.6 (Java 21) REST API deployed on Railway, connected to Neon PostgreSQL 17 with Flyway migrations (`V1__init_schema.sql` + `V2__seed_data.sql`: 14 listings, 8 CRM leads).
- **Auth & RBAC:** Stateless Spring Security JWT (`BearerAuth`) protecting `/api/v1/leads` and `/api/v1/dashboard/stats` for `ROLE_AGENT` / `ROLE_ADMIN` (`RoleGuard` renders sign-in when unauthenticated and `403 · Restricted` for `ROLE_BUYER`).
- **Security Hardening:** Rate limiting (`RateLimitFilter`), CRLF-safe request IDs (`RequestIdFilter`), live DB role/active revocation check, anti-enumeration BCrypt dummy check, strict CORS allowlist, explicit security headers, and fail-fast secret configuration.
- **API Contract:** Full endpoint spec documented in `docs/02-openapi.yaml` (`v2.0.0`).

---

## Demo Mode & Phase 2 Upgrade Path

Phase 1 runs in **Demo Mode** (`NEXT_PUBLIC_DATA_SOURCE=mock`, `NEXT_PUBLIC_AUTH_MODE=demo`). No backend, database, login, or paid API keys are required. All 14 property listings, coordinates, agents, and 8 CRM leads are fictional sample data.

Copy `.env.example` to `.env.local` to configure future adapters:

1. **Spring Boot 3 + PostgreSQL Backend:**
   - Implement the REST endpoints defined in `docs/02-openapi.yaml` (`v2.0.0`).
   - Set `NEXT_PUBLIC_DATA_SOURCE=api` and `NEXT_PUBLIC_API_BASE_URL=https://your-api.example/api/v1`.
2. **Authentication (Spring Security + JWT):**
   - Set `NEXT_PUBLIC_AUTH_MODE=jwt`.
   - `RoleGuard` automatically enforces `ROLE_AGENT` / `ROLE_ADMIN` on `/crm` without modifying view components.
3. **Google Maps (Optional):**
   - Switch `NEXT_PUBLIC_MAP_PROVIDER=google` and add `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` inside `src/components/map/MapProvider.tsx`.
4. **LLM Function Calling (Optional):**
   - Move `POST /api/v1/search/ai-parse` and PropFlow Assist tool calls to the backend with rate-limiting and hidden API keys.

---

## License & Asset Attribution

- Photography in `public/images/listings/` is sourced from **Unsplash** under the Unsplash License (see [public/images/attribution.md](public/images/attribution.md)).
- Map tiles &copy; **OpenStreetMap contributors** (CARTO endpoint optional with API key).
- Fonts (`Lora`, `Plus Jakarta Sans`, `Inter`) self-hosted in `src/app/fonts/` under SIL Open Font License 1.1.
