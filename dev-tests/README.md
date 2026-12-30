# Development-only browser smoke tests

This tooling is not a runtime dependency and does not run in CI (CI uses the dependency-free Node tests).

```bash
cd dev-tests
npm install
npx playwright install chromium --with-deps
npm run smoke
```

Before running the smoke tests, serve the repository root in a separate terminal:

```bash
python3 -m http.server 8000
```

Expected output: PASS/FAIL checks, desktop and mobile screenshots, and exit code 0.

The smoke tests cover CSP, filters and resets, guarded inventory transitions, completion after checklist validation, independent event histories, P&L and operating margin, cash flow reconciliation, keyboard tab navigation, horizontal table scrolling, and absence of external network requests or console errors.
