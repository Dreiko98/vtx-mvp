# Signup, profile and navigation review — 2 December 2026

Local review only. The previous unpushed athlete-journey changes are retained. Nothing was pushed, deployed to Netlify or applied to the production backend.

## Navigation and screen identity

Desktop content reservation now follows the expanded rail: hover, keyboard focus-within and pin all use a 248 px main-column margin, matching the expanded menu. The old narrow-desktop pinned override that forced the margin back to 76 px was removed. Rail width and content margin use the same transition; reduced motion disables transitions. Mobile retains a touch drawer, closed when a section is chosen or Escape is pressed.

Athlete order stays Home → Profile → Opportunities → Applications → Sponsorships, with Messages / Results / Brands as support tools. Page titles have more weight. Home keeps its next-step CTA; Opportunities retain Offer Fit cards and desktop detail; mobile Applications now use status cards with the exact application / collaboration action; Sponsorships show collaboration progress bars and mobile cards.

The requested brand Sponsorships state is exercised in the DOM test with the navigation pinned, title, search and collaboration list present. Browser access was attempted at the local Sponsorships URL but returned “The browser access host is unavailable”. The CSS cause of overlap was corrected, but physical-browser geometry, hover screenshots and the supplied-capture comparison remain manual review items. No screenshot was attached to this request, and none is claimed as inspected.

## Real account and draft flow

- `/register?role=athlete` and `/register?role=brand` have separate role selection and account labels. Registration persists name, normalized unique email, role and scrypt password hash, and creates the same HttpOnly session / CSRF pair as login. Reserved `@vtx.test` addresses cannot be registered. No password or password hash is returned to the browser.
- `/onboarding` saves sports / location, preferences / tags, then optional story / photo URL / website. Each step is persisted server-side, including **Save & exit**. Returning after logout or restarting the server restores the profile and step. Profile and Home expose a resume action while setup is unfinished; athletes can still explore opportunities.
- Finishing requires sport, country / region, values and support preferences; a brand additionally needs a sector. City, photo URL, bio, website and tags can be left blank. Profile editing also supports those optional fields and the shared tag catalog.
- Public discovery excludes unfinished drafts. Other accounts cannot directly read, save or track a private draft profile. An athlete who explicitly applies to an offer still shares the profile associated with that application with the receiving brand through the existing permission checks.
- Migration `006_onboarding.sql` adds the draft step / completion columns and marks existing users complete. Original account/profile records are preserved. A local backup was created at `data/backups/before-signup-profile-2026-12-02T09-52-59-085Z.sqlite` before applying the migration.

Email delivery / verification, password recovery and external identity providers are not connected. Registration is real local authentication, not an email-ownership verification service. Photos are optional HTTP(S) image URLs, not a new binary upload service. These limits are explicit in the signup UI.

## Index, session animation and completion explanation

Athlete Home includes an SVG speedometer in its banner. A scored demo athlete animates from zero to the stored final score in approximately 1.1 seconds, with a persistent final value and Synthetic example label. A non-credential session marker derived from the session digest keys a session-storage flag, so revisiting or reloading Home does not replay the animation within that login session. A new login can animate again. React StrictMode and reduced motion are tested.

New users do not receive a made-up score. With or without completed profile data, they remain Pending evaluation until a real agreed calculation and verified training / competition / social source are available. The final setup screen briefly introduces **TPI — Training**, **API — Athletic Performance / Competition**, **SPI — Social**, explains what remains pending and leaves the Home button immediately usable. Its CSS animation is disabled under reduced motion. Offer Fit continues to use declared sport, region, values and support preferences separately.

## Profiles, Brands and filters

The checked-in Lovable reference (`mockup estetica/src/routes/atleta.perfil.tsx`) has a photo / cover-led identity. Existing VTX cover assets, monograms and card components are reused in the current repository; reference files are untouched. Profile now prioritizes photo or identity monogram, name, sports, bio and tags, followed by the Index and race / social / sponsor sections. Missing photos do not receive a fabricated athlete picture.

Brands uses cards with a supplied logo image or monogram, short public bio, values / tags and open-opportunity count. Selecting a card opens the existing public brand profile and opportunities. Previous collaboration descriptions remain limited to the public profile's declared experience, without exposing other athletes' private agreements.

Tags come from one validated catalog, including Vegan and Trail running, and can be edited in Profile. Brand filters combine selected tags (AND) with the existing sport, country and offer-fit controls. Minimum SPI / API filters require an available evaluation; 0 is not substituted for pending. Sorting by SPI or API places pending users last. Competition discipline filtering uses only explicit `competition.sport`, which can be added in Profile. No discipline is guessed from a race title or the athlete's primary sport. Current legacy demo race rows without that field do not offer fabricated discipline choices.

## How to review locally

1. Open `http://127.0.0.1:3000/login?role=brand`, use `vertice@vtx.test` / `DemoVTX2026!`, and open Sponsorships. Hover / keyboard-expand the rail and pin it; confirm the title, search and list stay to its right. On mobile choose a destination and confirm the drawer closes.
2. Log out and use `/register?role=athlete` with a new email and a password of at least 10 characters. Save a partly completed profile, exit and log in again. Continue setup from Home or Profile.
3. Finish with sport / region / value / support preference, leaving optional sections empty. Check the TPI / API / SPI introduction and Pending evaluation. Home must still show pending, while Opportunities can show rule-based Offer Fit.
4. As Lucía's demo account, log in fresh and open Home: the speedometer ends at 84, explicitly synthetic. Navigate away and back; it must not replay. Test reduced motion for an immediate final value.
5. Add Vegan in an athlete's completed profile, then enter as a brand and filter Athletes by Vegan. Combine with sport / region, SPI / API or declared competition discipline as applicable. A new real account without an evaluation will not pass numeric score filters.

44 tests pass, including real signup for both roles, role immutability, duplicate/reserved email rejection, origin / CSRF behavior, optional profile fields, private drafts, logout / restart resume, UI signup → draft → completion → profile-tag editing → brand filtering, gauge session/reduced-motion behavior, brand Sponsorships pinned state and the mobile Home → Opportunities → Apply regression. TypeScript and the production build pass. DOM / API checks do not substitute for the pending physical-browser visual check.
