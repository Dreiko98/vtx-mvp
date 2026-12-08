# VTX Index → application → collaboration → results

Local review iteration, 1 December 2026. No production deployment or Git push was performed.

## What was already present

The existing routes, two-panel screens, authentication, server permissions, selected-athlete activation, external-agreement storage, optional amount, review date and sourced manual reports were retained. Existing application detail already exposed `sponsorshipId` and a View collaboration link. The current model gives each application a unique ID and each collaboration a unique application ID; Lucía can therefore have multiple independent applications and collaborations with Vértice without matching by name.

The prior interaction test substituted a placeholder for application detail, so it did not cover the full evaluation journey. That placeholder has been replaced with the real Applications and ApplicationDetail components and their real Express / SQLite API in tests.

## Navigation finding and correction

Code inspection found a concrete Open Calls fallback in the reused athlete profile panel: without an explicitly selected offer, it could not find an application and its primary link led to `/offers`, even when the athlete had applications with the brand. This fallback has been removed. The profile now lists explicit application IDs, opportunity titles and statuses. The application status in the table is also an explicit link to the same application as the athlete and offer links.

The canonical Applications → Lucía → Season partners link itself did not reproduce a redirect to Open Calls in the local test. It is now covered end-to-end, including clicking the Collaboration opened status, opening its exact collaboration and opening that collaboration's results. The fixed profile-panel fallback is the confirmed incorrect destination; no additional unobserved cause is claimed.

## Example Index data

| Synthetic identity | VTX Index | TPI — Training | API — Athletic Performance (Competition) | SPI — Social |
| --- | ---: | ---: | ---: | ---: |
| Lucía Ferrer | 84 | 90 | 82 | 74 |
| Marta Soler | 77 | 81 | 88 | 60 |
| Iker Soto | 80 | 76 | 72 | 93 |

These are curated fixture values, with an independently assigned overall score. No formula combines the dimensions; none is represented as official or verified. The API only exposes these evaluations for the ten exact seeded athlete IDs with their reserved `@vtx.test` emails and athlete role. The table is separate from editable profiles. Other identities remain Pending evaluation. Existing evaluation records are not overwritten on repeated fixture preparation.

The same evaluation object is used in the Athletes list, public profile and application detail. Labels and the How the VTX Index works explanation are shared. Sport and location fit reasons reuse the existing compatibility criteria and weights, with concrete athlete and offer values; no generative AI service is involved. Offer fit remains a separate percentage.

## Reproduce the local demo

1. Open `http://127.0.0.1:3000` and sign in as **Vértice Running**: `vertice@vtx.test` / `DemoVTX2026!`.
2. Open **Athletes**, search **Lucia**, and compare its example score in the list and profile. Marta and Iker have different breakdowns. Choose an offer to see two rule-based fit reasons, separate from the Index.
3. Open **Applications** → **Lucía Ferrer** → **Season partners** → **Collaboration opened**. The exact local application is `/applications/demo-v2-application-lucia-active-a`. The profile's explicit application links provide the same entry.
4. Choose **View collaboration**. It must open `/sponsorships?deal=demo-v2-application-lucia-active-a-sponsorship`, not another Lucía application or the Open Calls screen.
5. In that collaboration, the local **Community session recap** was reviewed from Submitted for review to Approved during verification. Its saved synthetic evidence URL remains attached. The state was fetched again from SQLite through the API. Other pending / submitted tasks remain available for further demonstration; the automated tests run the full review interaction in an isolated database.
6. Choose **View results**. The address must be `/results?deal=demo-v2-application-lucia-active-a-sponsorship`. Only that collaboration appears and its current deliverable state is shown. Reload: the filter remains. The local example report end dates are **23 November 2026** and **27 November 2026**. Selecting 27 November as both From and To keeps only that report and recalculates the totals.
7. Sign in as `lucia@vtx.test`: the same task is Approved in Sponsorships and Results. Agreement documents, financial reports, amount, private operational terms and review date remain brand-private. An athlete download request for the private agreement returns 403; another brand's request for the task returns 404.

Status labels are shared across Sponsorships, Results and the task editor: **Pending**, **Submitted for review**, **Changes requested**, **Approved**. Each role gets a short next-step explanation. Existing brand-only task management is unchanged.

Results filter by collaboration ID, never by athlete name. Brand date filters refer to the report's stored period-end date; current task states remain visible independently of the reporting period. Athlete date filters apply to task due dates because private brand reports are not supplied to that role. Manual sources and notes remain visible to the authorized brand. Sales and investment stay in EUR with no ROI calculation. Existing generated reports are marked synthetic, and new manual reports have an explicit Example data checkbox.

## Offers and funding

Apply / View application now sits beside the application deadline and support type in the offer detail header, including the mobile detail view. Product opportunities label their budget as estimated product value, not cash. Other support values explicitly say that the brief does not separate equipment, expenses and cash; no unsupported cash breakdown is invented.

Funding campaigns remain separate from Open Calls, with athlete / club / team filters. Inspection found local SQLite examples, no VTX campaign API client and no configured VTX API / campaign connector. Real active campaigns and support require an authorized VTX campaigns API, campaign-ID mapping and VTX-provided support URLs / access permissions. Existing demo interest is only a local bookmark-like record and does not provide funding or contact an organizer. No real contribution or integration was added.

## Persistence, verification and review limits

Migrations `004_demo_index.sql` and `005_report_provenance.sql` are additive. A local backup was created at `data/backups/before-index-results-2026-12-01T16-35-41-045Z.sqlite`, followed by the migration and guarded fixture command. No database was reset. The local review changed only the explicitly synthetic Community session recap from submitted to approved; existing custom records and private files were retained.

35 tests pass, including the real application route, six other application states, the profile fallback regression, the exact Lucía / Season partners collaboration, review persistence after rerender / API reload, athlete state consistency, private-document and amount restrictions, scoped results after reload, inclusive date filters, missing-ID behavior, example scores versus unscored profiles, campaign segment filtering and mobile header action. Existing restart-persistence, migration, CSRF and cross-brand isolation tests continue to pass. TypeScript and the production build pass.

Interaction verification uses DOM tests against a real isolated API plus live local API checks, not a physical-browser visual walkthrough. Browser automation was unavailable in the prior review environment; no screenshot or real-device layout verification is claimed for this iteration. No Netlify or production backend update was performed.
