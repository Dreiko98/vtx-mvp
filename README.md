# VTX Athlete

React and Express application with a shared SQLite database. Requires Node.js 24.12 or newer.

## Local development

1. Run `npm ci`.
2. Copy `.env.example` to `.env` and set the local origin and database path.
3. Run `npm run db:migrate` and `npm run db:seed`.
4. Run `npm run db:enrich` for populated demonstration accounts.
5. Run `npm run dev` and open the configured origin (default `http://127.0.0.1:3000`).

Migrations are also applied automatically when the database opens. Use `npm test` for workflow and authorization checks, and `npm run build` to validate and build the frontend. `npm start` serves the production build and API.

## Synthetic accounts and activity

Athletes: `lucia`, `marta`, `iker`, `sofia`, `diego`, `nerea`, `carla`, `alex`, `elena`, `javi`.
Brands: `vertice`, `aqualis`, `nordpeak`, `fuelix`, `strata`.
Append `@vtx.test` to each name. The shared demo password is `DemoVTX2026!`.

`db:seed` creates the initial accounts only when no users exist. `db:enrich` adds a versioned activity pack: 15 offers, 60 applications, 240 messages, 30 sponsorships, 90 deliverables, 60 result reports and 30 sample PDF documents. Every athlete receives two active partnerships, one completed partnership, a pending proposal and applications under review and submitted. Brands share these same records.

The enrichment command backs up SQLite to `data/backups/` before writing, runs in a transaction and can be repeated without duplicating scenarios or overwriting existing edits. Dates are relative to the first execution. Existing scenarios are not refreshed on subsequent runs. Backups and runtime data are excluded from Git.

Seeded identities, sample conversations, reports, evidence links and payment entries are synthetic. New account registration and profile persistence use the actual local authentication and database. Seeded PDFs are unsigned samples with no legal effect. Instagram, Strava and other external integrations are simulated; no real payments or electronic signatures are processed.

## Account creation and profile setup

Use `/register?role=athlete` or `/register?role=brand`. New accounts use the existing hashed passwords, HttpOnly sessions, origin checks and CSRF protection. `/onboarding` saves a resumable profile in three steps for athletes and brands. Photos, bios, links and catalog tags are optional. See [athlete onboarding and Instagram](docs/athlete-onboarding.md) for the athlete flow and test configuration. Draft profiles are excluded from the public directory until setup is completed. Email verification and password recovery are not connected.

Migration `006_onboarding.sql` preserves existing users as completed profiles. Back up SQLite before applying it to an existing installation. New account data is real persisted application data, but new athletes remain Pending evaluation: numeric VTX Index examples are restricted to the seeded demo athletes. The Home gauge animates once per login session and respects reduced motion. The existing Offer Fit rules remain separate.

Profile tags use a shared catalog. Brand discovery combines tags, sport / region, optional minimum SPI / API and explicitly declared competition disciplines. Score ordering puts unevaluated athletes last, without assigning zero. See [the signup and profile review](docs/signup-profile-review.md) for verification and local review steps.

## Collaboration tracking iteration

The December workflow is **Discover athletes / VTX Index → Applications / Selected → Open collaboration → Add deliverable**. Existing routes remain: `/discover`, `/applications/:id`, `/sponsorships`, `/contracts`, `/results`. `/campaigns` adds funding discovery separately from brand Open Calls at `/offers`.

TPI means Training, API means Athletic Performance (Competition), and SPI means Social. The current MVP has no official numeric VTX Index calculation. Three reserved synthetic identities have curated example evaluations; other identities remain pending evaluation. Rule-based offer fit retains its existing sport, region, values and collaboration-type calculation and is displayed separately.

Brands select athletes and open active collaboration tracking directly. Operational dates and terms are required; the amount and next review / renewal date are optional. Negotiation and signing happen outside the app. Legacy proposal records remain in SQLite to preserve history and foreign keys, but proposal actions return HTTP 410 and are absent from the interface. New collaboration creation writes a private legacy snapshot for storage compatibility; it sends no proposal and performs no acceptance or signature.

The managing brand creates and edits deliverables, including description, deadline, status and evidence link. An evidence link is required for completed items. Athletes can read their own tasks and coordinate through existing messages; task management is initially brand-only. Agreements, amounts, operational terms and financial reports are private to the managing brand, independently of access to deliverables. PDFs use existing private SQLite storage and authenticated downloads (5 MB limit).

Results retain manual investment and attributed-sales entry with a source. ROI is withheld until a formula and reporting methodology are agreed. Funding campaigns are synthetic athlete, club and team examples. Saving demo interest persists locally in the MVP and does not support a real campaign, contact an organizer or process money.

Migration `002_collaboration_tracking.sql` preserves existing records and backfills tracking fields. Back up the database before applying migrations to an existing installation. See [the iteration review](docs/iteration-review.md) for permissions, verification, connections and the Design Fair walkthrough.

## Navigation and list/detail review

The current local iteration restores a collapsible left navigation rail with a persistent pin preference, a dedicated Profile entry and a touch-operated mobile drawer. Opportunities (`/offers`), brand / athlete discovery (`/discover`) and sponsorships (`/sponsorships`) share independent list and detail panes. Search, filters and explicit selection live in the URL; list scroll is retained in session storage. Documents are managed in the selected sponsorship. Old `/contracts?deal=...` bookmarks redirect directly to its Documents section, without a separate navigation entry.

Results are separated into visible collaboration blocks. Athletes see task progress calculated from their own authorized deliverables; brands retain their private financial reports. Metric explanations use keyboard-accessible `?` buttons and fixed overlays. Home has a dedicated greeting block. See [the usability review](docs/usability-review.md) for routes and verification. Interaction tests use jsdom as a development-only dependency; the production stack and backend permissions are unchanged by this UI iteration.

## Evaluation-to-results demo

Run `npm run db:migrate` and `npm run db:demo-index` to add the latest local schema and curated Index examples for all ten seeded demo athletes. `db:demo-index` backs up SQLite and inserts only missing evaluations for the exact synthetic athlete IDs and their reserved `@vtx.test` emails. Fresh `db:seed` also prepares them. These independently assigned overall and dimension scores are examples, not an official calculation or scores for real users.

Results links use `/results?deal=<collaboration-id>`. Optional `from=YYYY-MM-DD` and `to=YYYY-MM-DD` filter by each report's recorded period end date and update both the reports and totals. No full coverage dates are stored, so this is not an overlap calculation. Source references are preserved and `is_demo` distinguishes synthetic reports. Athlete results remain limited to their own task progress; private brand financial reports and agreements remain excluded by the backend.

See [the evaluation demo guide](docs/evaluation-demo.md) for the exact Lucía / Season partners walkthrough and verification.

## Existing hosting

Netlify serves `dist/` and proxies `/api/` using `netlify.toml`. The persistent Express backend needs its own running Node process, SQLite storage and an `APP_ORIGIN` matching the public frontend. Never publish `.env`, runtime databases or their backups.

### Open Calls support values

An offer stores one declared EUR value and optional support categories such as Fixed Pay, Product Included and Covered Expenses. It does not store a numeric amount for each category. Brand previews display “Not confirmed cash”. Showing a breakdown would require optional, separately entered amounts for cash, product and expenses, with validation and a way to leave existing totals unallocated.
