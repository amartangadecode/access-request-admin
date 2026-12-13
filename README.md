# Access Request Administration Dashboard

A triage dashboard for access request administrators: a server-paginated queue with search, filters and sorting, a detail view with full context, single and bulk approve/deny with justification, and conflict handling when another administrator gets there first.

## Run it

> Requires **Node 22+**.

```bash
./run.sh
```

Installs dependencies (first run only), starts both apps and prints their URLs. `Ctrl+C` stops both.

| App           | URL                              |
| ------------- | -------------------------------- |
| **Dashboard** | http://localhost:5173/requests   |
| **Mock API**  | http://localhost:4000/requests   |

**Worth trying**

- **Two administrators:** open the dashboard in two windows and decide the same request in both. The second gets a clear conflict, never a false success.
- **Another dataset:** `DATA_PATH=/path/to/requests.json ./run.sh`
- **No artificial delay:** `API_LATENCY_MS=0 ./run.sh` (it's 800 ms by default, so loading states are visible).

> The provided dataset's due dates are in September 2026, so today every pending request shows as **Overdue**.

<details>
<summary><b>Options</b> (environment variables, all optional)</summary>

| Variable                | Default                       | What it does                                     |
| ----------------------- | ----------------------------- | ------------------------------------------------ |
| `DATA_PATH`             | `./data/requests.json`        | Dataset the API loads at startup                 |
| `API_LATENCY_MS`        | `800`                         | Artificial API delay; `0` turns it off           |
| `API_PORT` / `WEB_PORT` | `4000` / `5173`               | Ports                                            |
| `VITE_USER_NAME`        | `Jordan Lee`                  | Administrator recorded as the decider            |
| `API_PROXY_TARGET`      | `http://localhost:$API_PORT`  | Where the dashboard's `/api` calls are forwarded |

</details>

**Other commands**

| Command                          | What it does                               |
| -------------------------------- | ------------------------------------------ |
| `npm test`                       | Unit tests (Vitest)                        |
| `npm run test:e2e`               | End-to-end tests (Playwright; uses your installed Chrome) |
| `npm run typecheck`              | TypeScript across every workspace          |
| `npm run check`                  | Lint + formatting (Biome)                  |
| `npm run generate`               | Regenerate API types from the OpenAPI spec |
| `npm run storybook -w @ping/core`| Component library                          |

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

- **Stack**: React 19 and TypeScript (strict); Vite for instant dev reloads and per-route production chunks; React Router; TanStack Query; Vitest and Playwright; Biome for linting and formatting.
- **Monorepo**: web app, API client and UI library, each with its own tests.
- **Contract first**: the client generates its types from the service's OpenAPI spec; every status, sort key and error code in the UI comes from them.
- **API client**: created once with middleware (identity header, `401` handling), calling same-origin `/api`. Scales by service: a new microservice is one new folder — types generated from its spec plus a small typed client.
- **UI library (Storybook)**: presentational primitives and composites, no business rules, all data via props; reusable across apps. Patterns: controlled components, slots for layout, render props for links (no router dependency), config for fixed structures (columns, filters, nav).
- **Styling**: design tokens (CSS variables, light/dark) and CSS Modules — scoped, no runtime cost.

### Application

- **Structure**: lazy-loaded routes (queue, detail, profile); every feature folder follows one template (component, `api.ts`, `utils.ts`, `hooks/`).
- **State**:
  - URL — filters, search, sort, page, open request: bookmarkable, survives reload and Back/Forward.
  - TanStack Query — server data and in-flight decisions; one invalidation after any decision.
  - Component — draft justification, validation, selection.
- **Design**:
  - Quick views for one-click triage; search plus status, type and risk filters, all server-side.
  - Server-side pagination; any filter or sort change goes back to page 1.
  - Drawer to review and decide without leaving the queue; a full page at `/requests/:id` for direct links.
  - Selection clears when the view changes, so bulk never touches rows you can't see.
  - A `409` reloads the record and says who decided it; the draft is kept and nothing false is shown.
  - Keyboard operable, focus managed in dialogs, axe-checked components.

## Interpretations

- **Queue overview** → _Quick views_: one-click saved filters (All pending, then pending by each risk flag). I tried live counts per view and removed them: the contract has no way to get counts and the page in one response, and separate requests made the screen disagree with itself (the chip said 18 while the list said 19). The current view's count comes from the same response as its rows. See "With one more day".
- **Bulk approve/deny**: selection is limited to pending rows on the current page and clears when the view changes. One justification applies to all; if any selected request is risk-flagged, approval requires it. Results show "3 of 5 approved" with a reason for each failure, and failed items stay selected for a retry.
- **Optimistic updates**: not used for decisions. Showing an outcome before the server confirms it would contradict "never show a decision that didn't happen", and conflicts (`409`) are expected in a shared queue. Decisions wait in the dialog (busy state) and the UI updates only on the server's answer.
- **Inline validation**: the UI mirrors the server's decision rules (deny needs a justification; approving a risk-flagged request needs one) from one file, `requests/shared/rules.ts`, so a reviewer is blocked before any request. The server stays the source of truth: its `422` is still handled. In production the rules would come from outside the UI — a policy engine behind the service, with the API returning per-request requirements — and only `rules.ts` would change.
- **Draft-preserving conflict recovery**: on `409 STALE_VERSION` the record is reloaded, the change is explained, and the typed justification is kept for a re-submit. On `ALREADY_DECIDED` the draft stays visible but read-only, with who decided it and when.
- **Due-date urgency**: Overdue (before today) and Due soon (today to two days ahead), by calendar day in the viewer's time zone, for pending requests only.
- **Detail**: a drawer over the queue for fast triage, and a full page at `/requests/:id` for links, audits and new tabs. Both render the same component in two layouts.
- **Default view**: pending requests, most urgent due date first, 10 per page.
- **Search** is case-insensitive as specified, and also ignores accents ("Tomas" finds "Tomás"): administrators type names without them.

## 100,000 open requests

What breaks first is the API, not the UI: every list request filters and sorts the whole array in memory, and `search` is a substring scan. In production that becomes a database with indexes on status, type, risk flag, due date and requested date, and a full-text index for search.

Then:

- **Offset pagination** gets slow and unstable on deep pages (rows shift while you page). Switch to cursor pagination keyed on the sort column plus `requestId`; the URL would hold a cursor instead of a page number.
- **`total`** on every request costs a count over a large filtered set. Return it approximately, or only on the first page.
- **Quick views** would need counts from the server: facet counts in the list response, computed with the same snapshot as the page.
- **Bulk** stays capped at 100 items per call (the API enforces it). "Select all 4,000 matching" would be a server-side job with progress, not a list of ids.

The UI already holds up: it only ever has one page in memory, requests are cancelled when superseded, and search is debounced.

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
