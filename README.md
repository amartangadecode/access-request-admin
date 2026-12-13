# Access Request Administration Dashboard

A triage dashboard for access request administrators: a server-paginated queue with search, filters and sorting, a detail view with full context, single and bulk approve/deny with justification, and conflict handling when another administrator gets there first.

## Run it

Requires **Node 22+**.

```bash
./run.sh     # installs on first run, starts both, prints the URLs
```

- **Dashboard** http://localhost:5173/requests · **Mock API** http://localhost:4000/requests
- **Two administrators:** open two windows and decide the same request in both; the second gets a clear conflict.
- **Another dataset:** `DATA_PATH=/path/to/requests.json ./run.sh` (other options are listed at the top of `run.sh`). The provided one is dated September 2026, so its pending requests show as overdue.
- **Tests:** `npm test` (unit) · `npm run test:e2e` (end-to-end, needs Chrome)

## Repository layout

```
data/requests.json                  the provided dataset, unchanged
apps/
  api/                              mock API (Express, in memory)
  web/                              the dashboard (React, TypeScript, Vite)
packages/
  access-requests-openapi/          the API contract (OpenAPI 3.1)
  api-client/                       typed client generated from the contract
  core/                             UI components, tokens and generic utilities (Storybook)
```

## Key design decisions

### Foundation

- **Contract first**: the client generates its types from the service's OpenAPI spec; every status, sort key and error code in the UI comes from them.
- **API client**: created once with middleware (identity header, `401` handling), calling same-origin `/api`. Scales by service: a new microservice is one new folder — types generated from its spec plus a small typed client.
- **UI library (Storybook)**: presentational primitives and composites, no business rules, all data via props; reusable across apps. Patterns: controlled components, slots for layout, render props for links (no router dependency), config for fixed structures (columns, filters, nav).
- **Configurable data table and filters**: `QueryTable` takes its columns and filter fields as config, and the URL format (filters, sort, page) follows from that config, so another list page reuses it with its own.
- **Monorepo**: web app, API client and UI library, each with its own tests.
- **Quality gates**: strict TypeScript, Biome lint and formatting, and unit tests (Testing Library, axe on every core component); a test enforces that core primitives import no other component.
- **Styling**: design tokens (CSS variables, light/dark) and CSS Modules — scoped, no runtime cost.
- **Stack**: React 19 and TypeScript (strict); Vite for instant dev reloads and per-route production chunks; React Router; TanStack Query; Vitest and Playwright; Biome for linting and formatting.

### Application

- **State**:
  - URL — filters, search, sort, page, open request: bookmarkable, survives reload and Back/Forward.
  - TanStack Query — server data; one invalidation after any decision refreshes the queue and the open request.
  - Component — draft justification, validation, selection.
- **Queue**:
  - Search plus status, type and risk filters, all served by the API.
  - Quick views (all pending, then by risk) for one-click triage.
  - Drawer to review and decide without leaving the queue; a full page at `/requests/:id` for direct links.
  - Selection clears when the view changes, so bulk never touches rows you can't see.
  - A `409` reloads the record and says who decided it; the draft is kept and nothing false is shown.
  - Server-side pagination; any filter or sort change goes back to page 1.
  - Keyboard operable, focus managed in dialogs, axe-checked components.
- **Request review** (drawer and full page):
  - **Compound component**: `RequestReview` loads the request and owns the decision flow; `RequestReview.Details` and `RequestReview.Actions` read it from context and go wherever a screen needs them (drawer body and footer, page header).
  - **Logic apart from look**: `DecisionDialog` and `BulkDecisionDialog` hold the rules, the call and the error handling; both render one shared `DecisionFormDialog`.
  - **State from the mutation**: submitting, saved and "not saved" come from TanStack's mutation; only the draft, its validation and a `409` conflict are local.
  - **One rules seam**: inline validation comes from `shared/rules.ts`, mirroring the server's rules.
- **Structure**: lazy-loaded routes (queue, detail, profile), each laid out like a core component: `Page.tsx`, `.types.ts`, `.module.css`, `.test.tsx`, one `api.ts` and `utils.ts`, then `hooks/`, `config/`, `components/` (one component per folder).

## Interpretations

Each open point, what I chose, and why.

- **Queue overview → quick views.** One-click views: all pending, then pending by each risk flag. I removed live counts per view: the API can't return counts and the page in one response, and separate requests made the screen disagree with itself (a chip said 18, the list said 19). The current view's count comes with its rows, so it's always right.
- **View state in the URL.** Filters, search, sort, page and the open request live in the URL, not in memory. A refresh, a shared link or Back/Forward restores the exact view, and one path (URL → query → request) serves every way of changing it.
- **No global store.** Server data lives in TanStack Query's cache and the view in the URL; what's left (a draft, a selection) belongs to one component. A store would only hold a second copy of server data that can go stale.
- **Drawer and a separate page.** The drawer keeps the reviewer in the queue, with filters and place intact, for fast triage. The full page at `/requests/:id` is for links from email, tickets or audits. Both render the same `RequestReview`, so they can't drift apart.
- **Selection doesn't survive page changes.** Bulk acts only on rows the reviewer can see on the current page; changing filters, sort or page clears the selection. Rows on other pages may have changed or been decided since they were loaded, and acting on what you can't see is unsafe in an audit tool. "Select all 4,000 matching" would be a server-side job, not a client selection.
- **No optimistic updates.** Showing an outcome before the server confirms it would contradict "never show a decision that didn't happen", and conflicts are expected in a shared queue. The dialog stays busy and the UI changes only on the server's answer.
- **Nothing changes under an open dialog.** While a dialog or the drawer is open, returning to the window doesn't refresh the data, and a bulk dialog keeps the rows it was opened with. Anything another admin did meanwhile comes back as an honest result (a `409`, or "Already decided" per item).
- **Inline validation.** The UI mirrors the server's rules (deny needs a justification; approving a risk-flagged request needs one) from one file, `requests/shared/rules.ts`, so a reviewer is blocked before any request. The server's `422` is still handled. In production the rules would come from a policy engine behind the service, and only that file would change.
- **Conflict recovery.** On `409 STALE_VERSION` the record is reloaded, the change explained, and the typed justification kept for a re-submit. On `ALREADY_DECIDED` the draft stays visible but read-only, with who decided it and when.
- **Due-date urgency.** Overdue (before today) and Due soon (today to two days ahead), by calendar day in the viewer's time zone, for pending requests only.
- **Default view.** Pending requests, most urgent due date first, 25 per page (the API's default): what a triage shift starts with.
- **Search** is case-insensitive as specified, and also ignores accents ("Tomas" finds "Tomás"): administrators type names without them.

## 100,000 open requests

**What already holds up.** The UI never holds more than one page: pagination, filters, sort and search all run on the server. The previous page stays on screen while the next loads, a newer request cancels the one in flight, search is debounced, and bulk acts only on visible rows. Rendering 25–100 rows is cheap at any queue size.

**What breaks first: page numbers.** At 100,000 requests, "page 2,731 of 4,000" means nothing to a reviewer, and offset pages shift under them as others decide requests (a row can be skipped or shown twice).

**What I would change:**

- **Date-based pagination.** Page by due date instead of page number: "Next" continues after the last due date shown (with the request ID as tie-break), so pages don't shift when rows are decided, and the reviewer can jump to a date ("due this week", "due before 30 Sep") instead of guessing a page.
- **Start from a narrow view.** At this scale nobody triages "all pending". Default to what's urgent (overdue and due soon), and make quick views and saved filters the main way in.
- **Prefetch the next page,** so paging feels instant.
- **"Select all matching" as a tracked job:** a bulk action over thousands of requests needs its own progress and results view, not a selection of row checkboxes.

## Two administrators on the same queue

Today:

- Every decision sends the version the reviewer saw. If someone else decided first, the API returns `409`; the UI reloads the record, says who decided it and when, and never shows the reviewer's decision as made.
- Two decisions on the same version produce exactly one `200` (there's a test for this).
- Data is treated as stale immediately and refetched when the window regains focus, and after every decision.
- In bulk, items someone else already decided come back as per-item failures with the reason.

What I would change:

- **Push updates** (server-sent events) so the queue refreshes when a request changes, instead of on focus.
- **Soft claims**: "Priya is reviewing this" on a row, so two people don't spend time on the same request. Advisory only; the version check stays the real guard.

## Mock API

Scaffolding that implements the contract and stops: Express, in memory, dataset loaded at startup from `DATA_PATH`, state reset on restart. Tests cover filtering, search, sorting, pagination, every `409` and `422` case, the check order, bulk partial success and concurrent decisions.

Additions beyond the contract, each small:

- `404 NOT_FOUND` for an unknown id.
- `X-Actor` header sets `decidedBy` (there is no login).
- `API_LATENCY_MS` for demos.

## Tests

**537 unit tests** (Vitest, Testing Library, axe):

- API: filtering, sorting, pagination, every `409` / `422`, the check order, bulk, concurrent decisions, the real dataset
- Decision form validation and state: single and bulk, `409` stale vs already decided, `422`, network failure, draft kept
- Queue behaviour: URL state, page reset rules, cancellation, selection clearing
- API client: middleware, error mapping, aborts
- Core components: keyboard behaviour, focus management, accessibility checks
- Contract: generated types are up to date

**38 end-to-end tests** (Playwright, real Chrome against the real API and the production build). Any console error fails a test. They cover the queue (filters, sort, pagination, quick views, empty and error states, Back/Forward), the drawer and full page (focus return, deep links, every dataset record rendering), single decisions (inline validation with no request sent, two administrators, `409` stale, `422`, network failure) and bulk (partial success, network failure, selection rules).

```bash
npm run test:e2e
```

## With one more day

- Facet counts in the list response, and quick views with live counts from the same snapshot as the page.
- Keyboard triage: `j` / `k` to move through the queue, `a` / `d` to open the decision dialog.
- After a decision in the drawer, offer to move to the next pending request.
- Push updates for the second-administrator case.
- Token refresh in the client: on a `401`, refresh once and retry the queued requests.
