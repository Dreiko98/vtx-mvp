# Navigation and orientation review — 1 December 2026

This iteration builds on the unpushed collaboration-tracking work already in the repository. It does not publish to Netlify, synchronize with VTX, change hosting or modify backend permissions. The local development server is available at `http://127.0.0.1:3000`.

## Screens to review

| Route | Changes and checks |
| --- | --- |
| `/home` | Dedicated green greeting block with prominent “Hi, Lucía”. No Browse Opportunities button in the greeting. |
| `/offers` | Discover → Opportunities for athletes, Open Calls for brands. Search above a plain summary list; complete offer, requirements, value, dates and application action in the right pane. No list accordions. Existing application endpoint, validation and application-detail route are reused. |
| `/discover` | Discover → Brands for athletes, Athletes for brands. Search at the top; sport, country / region and offer-fit criteria grouped under Filters. Saved is a separate visible control. Save stays visible in the selected profile. Public brand description, cover, identity monogram, open offers and declared public experience are shown; no private collaboration records are inferred or fetched. The existing VTX Index and evaluation panel are retained for brand accounts. |
| `/sponsorships` | Collaboration list stays marked while the selected detail scrolls independently. Deliverables, evidence links and Documents are direct sections. Private agreement tracking remains brand-only. No featured negotiation destination. |
| `/sponsorships?deal=<id>&section=documents` | Direct Documents entry. Manage Documents scrolls this pane to the section; it does not open a second document screen. Only files returned by the existing authorized API are listed. Athlete accounts currently receive no private agreement files and see an explicit availability message. |
| `/contracts?deal=<id>` | Legacy bookmark redirects to the matching sponsorship's Documents section. Documents is removed from navigation. |
| `/results` | Bordered, spaced blocks with a clear partner name and collaboration title. Brand figures remain manually sourced financial / audience reports. Athlete results show completed-task counts and evidence-link counts derived from their own authorized tasks, not hidden brand financial reports. No ROI added. |
| `/profile` | Own icon and label in the left navigation. Sign Out stays inside the account menu. |

Brand profiles do not have supplied brand-logo assets in the current data model. Their existing monogram and a generic cover image are reused; the cover is not presented as a verified brand logo. Previous collaborations are displayed only from `profile.experience`, which is already public through the existing people endpoint. Synthetic examples remain synthetic.

## Navigation and mobile behavior

Desktop icons remain usable with labels collapsed. Hover and focus-within expand the rail over the content; they do not change the main content margin. The explicit pin button remembers its state in local storage. Mobile uses a button-operated drawer with Escape dismissal and a contained keyboard tab sequence, with no hover dependency.

The same `MasterDetail` component serves all three directories. On desktop, list and detail have independent scroll areas. The selected row has a persistent highlight and `aria-current`. Changing the selected ID resets the detail to its top. On mobile, the explicit URL selection opens a separate detail view in the same route. Back to list removes only the selection, preserving search and filters. The list remains mounted; its position is also retained in session storage for navigation back from other routes. Detail focus and list-row focus are managed without programmatic page scrolling.

Search is case- and accent-insensitive, so a query such as `Vertice` can find `Vértice`. Search and filters reset only the explicit selection, not unrelated criteria. Saved lives outside the Filters disclosure.

## Results explanations

Each `?` is a native button with an accessible metric-specific name, expanded state and a reference to its explanation. Native button activation works with Enter / Space; Escape, blur or outside interaction closes it. The explanation is rendered into a fixed overlay outside the page's content tree, so opening it does not insert a disclosure into the layout or call scroll-to. Labels distinguish EUR, task counts, evidence links and manually reported reach. The source of a number is explained only from fields actually used by the application.

## Verification

`npm test`: 28 passing tests. New DOM interaction tests exercise desktop and mobile media states against an isolated, real Express / SQLite API: opportunity search and selection, existing application submission and persistence, brand Save and Saved filtering, returning with filters / scroll retained, detail scroll reset, task and document visibility, legacy document redirection, mobile drawer dismissal, Profile / Sign Out placement and metric-help Escape behavior. Existing authentication, CSRF, cross-brand isolation, private PDF access, migration and restart-persistence tests continue to pass.

`npm run build`: TypeScript and the production frontend build pass. jsdom and its type declarations are development-only additions for interaction tests. No production service or runtime framework was added.

Browser automation inventory returned “The browser access host is unavailable”. The desktop / mobile interaction checks above are DOM tests, not screenshots or physical-browser layout measurements. Real-browser visual QA, hover positioning, touch sizing and a geometric no-page-jump check remain for manual local review before publication. No claim is made that those visual checks have passed.

Use `lucia@vtx.test` / `DemoVTX2026!` for the athlete journey and `vertice@vtx.test` / `DemoVTX2026!` for private brand Documents / Results. All automated mutations run in a disposable in-memory database; this UI iteration does not reseed or reset the user's local database. No Git push, Netlify deployment or production-backend update was performed.
