# Athlete journey review — 2 December 2026

Local review only. No push, Netlify deployment, production-backend update, database reset or demo-profile modification was performed.

## Changes

- Home gives athletes one primary next step. Profiles with the inputs needed for offer fit get **Explore opportunities**. Incomplete profiles get **Complete your profile**, the requested sports/location sentence, and an always-available secondary **Explore opportunities** link.
- Athlete navigation is **Home → Profile → Opportunities → Applications → Sponsorships**, followed by supporting Messages, Results and Brands. Brand navigation retains its existing groups and order.
- Opportunities use cards on mobile and the existing desktop list/detail frame. Each athlete card shows brand/title, Offer Fit, deadline/support type and an accented action. A submitted application has a direct **View application** action; an unapplied offer opens through **View opportunity**, with **Apply** still at the top of its detail.
- The already-established mobile detail view retains query filters and list scroll on return. Card and detail consume the same API `match` object. Concrete sport and region reasons remain visible in the detail; the athlete's VTX Index stays separate.
- Profile already had no duplicate opportunity list in this checkout. It now includes only a **See matching opportunities** link to `/offers?sort=fit`; its view/edit flow is preserved.
- An empty Applications screen has the requested short explanation and **Explore opportunities**. An empty filtered result is described as no matching results rather than incorrectly saying the athlete has never applied.

## Offer Fit behavior

The original weights are unchanged: sport 40, region 25, values 20 and preferred collaboration type 15. The existing display thresholds are reused: Strong fit at 80+, Moderate fit at 60+, Limited fit below 60. These labels describe the offer-specific rules, not an official athlete Index or an outcome prediction.

Scoring requires the declared inputs used by that formula: at least one nonblank sport, a nonblank country/region, values and collaboration preferences. City, social metrics and a VTX Index evaluation are not prerequisites for this calculation. Missing inputs now cause the API to omit `match`; UI shows **Not enough profile data** with no percentage. A genuine calculated 0 remains distinct from an unknown result. Best match sorts scored offers highest-first and unknown results last, including after a valid zero. Browsing and the existing application endpoint are not gated by profile completeness.

## How to review

1. Open `http://127.0.0.1:3000/home` as `lucia@vtx.test`, password `DemoVTX2026!`.
2. Follow **Explore opportunities**. In mobile view, search an offer, inspect its Offer Fit on the card, open it and read the concrete sport/location explanation. Apply / View application remains beside the deadline and support type.
3. Use **Back to opportunities**: search, filters and list position remain. Already-applied offers show a different action, linked to the exact application ID.
4. Open Profile → **See matching opportunities**. It opens Best match ordering without adding a recommendation list to Profile.
5. In an isolated test database, the suite clears Lucía's sport and region, verifies the Complete your profile CTA and confirms that exploring and opening Apply still work with no numeric score. It restores the test fixture afterward. The user's real local demo profiles remain intact.
6. Log in as `vertice@vtx.test` to review the unchanged brand navigation, Athletes, Open Calls and existing collaboration/document permissions.

## Verification

`npm test`: 40 passing tests. New coverage includes the mobile Home-to-Apply journey, card/detail score equality, concrete fit reasons, filters and scroll preservation, Apply versus View application, Profile's matching link, incomplete profiles and API score omission, true zero versus missing-data sorting, empty Applications and brand navigation. Existing authorization, private agreement, application/collaboration, results, migration and restart-persistence tests continue to pass. `npm run build` passes.

Interaction checks run in desktop/mobile DOM media states against an isolated real Express/SQLite API. A browser review was attempted, but the browser access host returned unavailable. Real-browser screenshot and physical-device visual QA remain pending; no such check is claimed.
