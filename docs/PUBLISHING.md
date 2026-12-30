# Publication guide — Ferrari19988

## 1. Run locally

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

## 2. Test

```bash
node --test tests/*.test.js
```

Optional development-only browser tests:

```bash
cd dev-tests
npm install
npx playwright install chromium --with-deps
npm run smoke
```

Keep the local server running in another terminal.

## 3. Deploy manually, with a test gate

1. Create a public repository under Ferrari19988 (for the English edition: portfolio-en) and push the package files, including .nojekyll and the two workflows.
2. Review repository content and workflow permissions. Direct actions are pinned by commit SHA. Transitive dependencies are not automatically pinned; review upstream changes before updating direct SHAs.
3. Open Settings → Pages → Build and deployment → Source → GitHub Actions. Do not select Deploy from a branch, which can publish irrespective of a failing CI run.
4. Open Actions → Publish site (manual) → Run workflow. The workflow must pass tests before building and deploying.
5. Check the github-pages environment's URL and validate the live demos. Confirm the synthetic-data disclosure is visible and the browser makes only same-site asset requests.

## 4. Rollback

- To revert content, run `git revert <hash>`, push and rerun the manual publication workflow.
- To take the site offline, use Settings → Pages → Unpublish site or disable Pages there. Deleting deployment records does not establish that the website has been removed.

## 5. Limits

- No credentials are included. GitHub authentication is required for publication.
- Normal CI runs tests only; manual deployment is gated by tests.
- No licence has been selected.
- No formal accessibility or rights audit has been performed.
