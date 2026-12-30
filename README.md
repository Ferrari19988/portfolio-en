# João Pedro Ferrari | Software and operations portfolio

[Open the portfolio](https://ferrari19988.github.io/portfolio-en/) · [Português](https://ferrari19988.github.io/portfolio/) · [LinkedIn](https://www.linkedin.com/in/jo%C3%A3o-pedro-ferrari/)

Browse 57 projects across eight areas. Filter by business area and technology, open the contribution notes and share a specific entry using its number. Switching languages keeps the same project or demo open. Related editions are grouped, and client names and private links are omitted.

The interactive examples are independent demonstrations with synthetic data. They do not establish sole authorship or production outcomes.

[Desk](https://ferrari19988.github.io/portfolio-en/#desk) · [Legal CRM](https://ferrari19988.github.io/portfolio-en/#crm) · [Kanban](https://ferrari19988.github.io/portfolio-en/#kanban) · [Messaging](https://ferrari19988.github.io/portfolio-en/#messaging) · [Orders](https://ferrari19988.github.io/portfolio-en/#order) · [Inventory](https://ferrari19988.github.io/portfolio-en/#inventory) · [Finance](https://ferrari19988.github.io/portfolio-en/#finance)

Desk simulates a support inbox and tracks first-contact resolution. In the legal CRM, move a deal to Won and see how the financial dashboard changes. The Messaging demo remains in the catalog. All data is fictional, actions stay in the browser and no messages are sent.

## Business impact

[One-page summary](assets/Ferrari-EN.pdf) · [ROI calculator](https://ferrari19988.github.io/portfolio-en/#roi)

The 57 measurement suggestions are prospective. The order check and the inventory and finance examples use fictional inputs. The calculator models first-year ROI using setup and operating costs. The share of saved time that translates to spending reductions is adjustable. The figures are illustrative. Changing language reloads the sample inputs.

## Interactive demos

| Demo | Business problem | Functionality |
| --- | --- | --- |
| Operational inventory | Plan and monitor inventory requests against available daily capacity. | Workload by block/day, checklists, guarded status transitions, filters and an in-memory event log. |
| Financial management | Understand operating performance and cash flow across alternative scenarios and units. | Hierarchical profit and loss (P&L), monthly cash flow, operating margin, and arithmetic reconciliation based on source line items. |

The inventory workflow requires a complete checklist before completion and sufficient capacity before starting work. Financial totals are recalculated from line items instead of being hard-coded. Both demos have independent reset controls and keyboard-accessible tabs. Wide tables scroll within their own panels.

## Run locally

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

No build, backend, external dependencies, CDN, or data collection. Use any modern browser.

## Automated tests

```bash
node --test tests/*.test.js
```

Node 18+; zero dependencies. Tests cover workflow guards, workload calculation, filters, fixture reset, P&L reconciliation, cash flow, and restrictive static security rules. For optional browser smoke tests (desktop, mobile, keyboard, overflow and reset), see [dev-tests/README.md](dev-tests/README.md).

## Architecture and delivery

- Vanilla HTML, CSS and JavaScript. The interface uses native DOM APIs rather than injecting HTML.
- Fixture data and pure, testable business logic are separated from the UI.
- No persistent storage, external requests, login, or free-text fields.
- CI runs tests and static checks on push and pull requests.
- GitHub Pages deployment is **manual only** (workflow_dispatch); the workflow runs tests, builds a static artifact, and deploys only if the tests pass.
- Direct workflow actions are pinned to commit SHAs. Transitive dependencies are not automatically pinned by this mechanism.

See [Architecture decision](docs/ADR-001.md) and [Publication guide](docs/PUBLISHING.md).

## Repository structure

```text
index.html                  Single-page app with direct demo links
assets/css/styles.css       Styles without a framework
assets/js/fix-*.js          Synthetic fixtures
assets/js/logica-*.js       Pure business logic
assets/js/app.js            Native DOM UI
tests/                      Dependency-free Node tests
dev-tests/                  Optional Playwright browser smoke tests
docs/                       Architecture and publication documentation
.nojekyll                   Static GitHub Pages marker
.github/workflows/ci.yml    Automated tests (no deployment)
.github/workflows/publish.yml  Manual deployment with test gate
```

## Scope and limitations

- All units, scenarios and figures are fictitious; monetary values remain in Brazilian reais (BRL).
- Reloading the page resets the in-memory data; no user or client information is collected.
- No WhatsApp, ERP, Supabase, backend, login, attachments, uploads, or analytics are included.
- Basic keyboard accessibility is implemented; no formal accessibility audit has been carried out.
- The Content Security Policy is specified via a meta tag. The frame-ancestors directive requires an HTTP header and is not enforced by a meta tag.
- GitHub Pages availability is subject to the account plan and service limits.
- No licence has been specified; absence of a licence does not authorise code reuse.

Version 2.0.0 adds the bilingual project catalog. To test the language switch locally, serve both repositories from their shared parent directory using the names portfolio and portfolio-en.
