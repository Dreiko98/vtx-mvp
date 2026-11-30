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

All identities, conversations, reports, evidence links and payment entries are synthetic. PDFs are unsigned samples with no legal effect. Instagram, Strava and other external integrations are simulated; no real payments or electronic signatures are processed.

## Hosting

Netlify serves `dist/` and proxies `/api/` using `netlify.toml`. The persistent Express backend needs its own running Node process, SQLite storage and an `APP_ORIGIN` matching the public frontend. Never publish `.env`, runtime databases or their backups.
