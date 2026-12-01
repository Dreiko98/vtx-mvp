# December iteration / Design Fair review

## Verified starting point

This repository is an independent React / TypeScript / Vite frontend and Express / SQLite backend. The browser calls same-origin `/api` endpoints. Netlify's existing configuration proxies those endpoints to the home backend; that backend stores this MVP's records in SQLite. There is no VTX product API client, VTX database connection, VTX authentication exchange or campaign synchronization in the application. No VTX production access was supplied or used.

Publishing Open Calls, applying, changing application status, coordination messages, private PDF storage and manual reports already worked. Those capabilities were reused. Deliverables previously required an athlete submission before brand review and could not be created from a collaboration. Collaboration activation previously depended on accepting a proposal. These were the gaps addressed here.

## Implemented scope

| Area | Result |
| --- | --- |
| VTX Index | Shared, prominent panel in discovery, profiles and application evaluation. TPI = Training; API = Athletic Performance (Competition); SPI = Social. The existing pending evaluation state is preserved; no numeric formula has been invented. |
| Offer fit | Existing calculation unchanged: sport 40, region 25, shared values 20, collaboration type 15. Factors and reasons are visible separately from the Index. Selecting an offer is optional in discovery. |
| Collaboration | From a selected athlete, a brand opens tracking directly with dates, operational terms, optional amount and optional review / renewal date. Existing collaboration IDs and routes survive. |
| External agreement | The brand uploads an externally signed PDF to existing authenticated SQLite storage. No signature, verification, negotiation, proposal editor or contract template is provided in the workflow. Old proposal endpoints return 410. |
| Deliverables | Brand creates and updates title, description, due date, evidence link and status. Completed / evidence-ready states require evidence. Deadlines must fall within the collaboration period. Athlete has read access to own tasks. |
| Results | Existing sourced manual investment and attributed-sales reports retained. No ROI displayed because no agreed methodology was supplied. No CSV importer added; manual entry satisfies the initial reporting path. |
| Funding | Separate `/campaigns` section for active athlete / club / team examples. Persistent demo interest is explicitly local and non-financial. Open Calls remain brand recruitment offers. No separate club / team portal. |

## Permissions

The owning brand manages the collaboration, operational terms, amount, next review, PDF files, deliverables and financial reports. The athlete reads their collaboration dates and deliverables, and uses existing messages for coordination. Reading a task does not expose agreement details, monetary fields, PDFs or financial reports. Other brands and unrelated athletes receive 404 for private records. Athletes receive 403 when attempting brand-only mutations or agreement downloads for their own collaboration. Responses are filtered on the server, not just hidden by the UI.

The stricter brand-only agreement permission also applies to legacy documents. Existing records are preserved in SQLite; this iteration does not remove them. Migration backfills the legacy value into the new optional amount; new records distinguish an absent amount (`null`) from zero. A private accepted snapshot remains in the legacy proposals table to satisfy existing foreign keys. It represents stored tracking details, not a proposal sent to an athlete.

## Design Fair walkthrough

Local preview: `http://127.0.0.1:3000`. Sign in as `vertice@vtx.test`, password `DemoVTX2026!`.

1. Open Discover → Lucía Ferrer. The VTX Index panel identifies each dimension and its declared source. Optionally select an Open Call to inspect its separate fit criteria.
2. Open `/applications/demo-v2-application-lucia-submitted`. This synthetic example has been selected and now links to an active collaboration.
3. Open `/sponsorships?deal=05323073-3239-40a6-b98b-046508149ac6`. The local demonstration record has no amount and a next review date.
4. Inspect **Publish a reel**, due **14 December 2026**, with a description, completed status and `https://example.com/vtx-demo/design-fair-reel` as explicitly synthetic evidence. No real reel has been published.
5. To repeat the creation flow, choose another candidate, set status to Selected, open a collaboration and add a deliverable. Use Manage to save its evidence and mark it Completed.
6. Reload or sign out and back in: the records remain. Sign in as `aqualis@vtx.test`: the other brand cannot access the demonstration collaboration or deliverable. Sign in as `lucia@vtx.test`: tasks are visible, agreement and amount are not.

The demonstration IDs above belong to the local database only. They are not hardcoded into the application or created on the published site.

## Verification

`npm test`: 15 passing tests, covering authentication, CSRF, existing Open Call/application flows, persisted coordination messages and profile changes, corrected Index labels and sources, unchanged fit calculation, selected-athlete activation, optional amount, required task evidence and dates, brand-only management, cross-brand denial, PDF restrictions, manual reports, funding examples and private demo interest. Persistence is tested across logout, new sessions and a full server/database restart. A separate migration test upgrades a populated legacy database and checks preserved users, agreements, documents, task descriptions and foreign keys.

`npm run build`: TypeScript and production build pass. Local frontend responds HTTP 200. Additional live local API checks created and reloaded the Design Fair record, verified athlete field redaction and confirmed another brand receives 404. Browser visual verification could not run because the browser access host was unavailable; no visual QA is claimed.

Before local migration, a SQLite backup was created under `data/backups/before-tracking-2026-11-30T20-27-06-144Z.sqlite`. Runtime databases and backups are ignored by Git. No push or deployment was performed. Netlify, the production backend, hosting configuration, Stripe, Instagram and notifications were not changed.

## What December can use, and what remains later

The local Index presentation, manual evaluation, collaboration tracking, private agreement storage, deliverables and sourced manual reports use the current stack with no added service dependency. They can be reviewed and then deployed using the existing hosting arrangement. This is a scope and dependency statement, not a hosting-cost or pricing estimate.

Real VTX campaign discovery or support, shared accounts and synchronization require a documented VTX API, access and confirmed permissions. A numeric Index requires the agreed calculation and data sources. ROI requires an agreed formula and sufficient reporting coverage. Real campaign backing requires VTX's support flow. Clubs and teams need needs validation before any dedicated portal. Shopify, generative AI, new messaging features and automations remain later work. No integration was activated and no paywall was introduced.
