# WMS Playwright framework

Modules M01–M17 are implemented. Framework code and output live in the existing root `test/` directory. Dependencies and npm commands live in `angular-frontend/package.json`; the existing Karma `npm test` command is unchanged. Run commands from `angular-frontend/`.

```bash
npm ci
npx playwright install chromium
npm run test:typecheck
npm run test:discover
npm run test:module1 -- --list
WMS_START_SERVER=1 npm run test:module1
npm run test:modules2-6
npm run test:modules7-17
npm run test:summary
npm run test:report
```

With the application already running at http://localhost:4200, omit `WMS_START_SERVER=1`. To target another non-production environment, set `WMS_BASE_URL` and start that environment separately. The optional managed server uses the existing `npm start` Angular development command and port 4200; it does not start or seed the .NET backend. The frontend config points to backend http://localhost:8082. Do not use these checks against production: application initialization itself may have side effects.

```bash
npm run test:all
npm run test:ui
npm run test:module1 -- --grep M01-TC007
npm run test:module2
npm run test:module3
npm run test:module4
npm run test:module5
npm run test:module6
npm run test:module7
# test:module8 through test:module17 follow the same pattern
```

## Authentication

Without credentials, public and anonymous checks can execute while tests requiring an authenticated session report the configured authentication prerequisite. They are never reported as passed. Invalid supplied credentials or session state cause failures.

Authenticated checks run as **Administrator only**. From `angular-frontend/`:

```bash
cp ../test/.env.example ../test/.env
# Edit ../test/.env and replace both dummy values with an existing test Administrator's credentials.
npm run test:module1
```

For this repository's local-only mock authentication flow, set `WMS_LOCAL_QA_BOOTSTRAP=1`, choose a dedicated username such as `qa.admin`, keep `WMS_API_URL=http://localhost:8082/api/v1`, then capture and verify the browser session before the suite:

```bash
npm run test:auth
npm run test:module1
```

`test:auth` provisions the local QA profile through the development auth endpoint when bootstrap is enabled, signs in through the UI, verifies both application session stores identify an Administrator, and writes `test/.auth/admin.json`. This mode is for the local non-production backend only; its current mock login endpoint does not validate the supplied password. Keep bootstrap disabled for UAT/staging and use an account issued by that environment's owner.

The config automatically loads `test/.env` using Node 22; shell/CI variables take precedence. The template enables the local dev server. The real `.env` is gitignored. Dummy placeholders keep authenticated tests blocked; they do not create an account or bypass authentication. No real credentials are embedded in the framework.

Alternatively set `WMS_STORAGE_STATE` to a real Administrator Playwright storage-state JSON path. Absolute paths are supported; relative paths resolve from `test/` (for example `.auth/admin.json`). Saved state takes precedence over credentials. Put sessions in `test/.auth/` (gitignored). The real UI login is used; temporary-password setup, registration and password resets are not automated. After login or loading state, the fixture verifies that both session stores identify an Administrator. Missing, expired, malformed or non-admin sessions fail instead of being relabeled as admin. Public and anonymous guard checks still use clean contexts. Role-matrix testing remains outside Module 1.

The app uses both AuthenticationService's `currentUser` JWT store and WmsService's `wms_*` session values. Do not fabricate tokens. Saved state must come from the same base URL, contain the actual authenticated session, and be unexpired. Each test gets a separate browser context. Credentials login executes independently per test; storage state avoids repeated login. Authenticated setup has been typechecked but cannot be runtime-validated without test credentials.

## Coverage and maintenance

`utils/discover-routes.mjs` reads TypeScript AST route declarations, resolves nested guarded routes, the auth lazy routes, redirect aliases, component selectors and heading text. It also extracts literal navigation targets from the active sidebar/topbar and portal chooser. `utils/discover-ui.mjs` maps those routes to their Angular templates and inventories search, filter, dropdown, required, table, sortable, paginator, button, dialog, file-input and download controls. `routes.json` and `ui-inventory.json` are the committed baselines used by tests. Run `test:discover` after intentional route or template changes and review the diff.

There are 43 concrete URLs: 36 protected component routes, 3 redirect aliases including `/`, and 4 public auth pages. One additional wildcard redirects to `/dashboard`. No dynamic path parameters were found. Sidebar query parameters select tabs on existing pages; full tab interaction belongs to later modules. Runtime link checks preserve query strings and discover rendered anchors, including server-provided menus when logged in. Hidden menu items and navigation buttons are covered only where their static literal targets can be extracted; future navigation-module tests should exercise their interactions.

TC003/004/005/006/008 share one test per route to avoid repeated identical loads: assert document HTTP status, final URL, real component root, source-derived heading where available, no unexpected error heading, and no uncaught JavaScript error during loading. TC009 separately checks refresh. TC010 checks static targets and rendered internal anchor destinations; wildcard fallback cannot make an unregistered URL pass. TC007 checks anonymous redirects for all guarded destinations. Intentional `/auth/error` and `/auth/access` pages are valid public pages. Missing headings fall back to the actual component root, not invented content. This does not prove backend data correctness or asynchronous errors after the route-ready assertions.

## Results

### One Excel workbook for all modules

The project-root `WMS_Test_Report.xlsx` is the single master workbook and refreshes **during execution**, starting when the first test starts. Updates are batched every 3 seconds by default, plus export time. Set `WMS_EXCEL_REFRESH_SECONDS=1` in `test/.env` for more frequent updates. A final complete update is awaited when the run ends. The Dashboard displays `LIVE RUN` while execution is active. Pending and Running results never count as passes.

Each module gets its own worksheet. The current workbook contains Dashboard plus M01 through M17. Future `moduleN-name` directories automatically add another sheet on their first run; no reporter changes are needed. Test listing (`--list`) does not change the workbook. Selected tests start as Pending, replacing their old results for this run; unselected tests and other module sheets retain their last recorded results.

Excel does not automatically reload an open `.xlsx` when the file changes. Reopen the workbook to see the latest saved snapshot. If Excel locks the file, close it so the next refresh can succeed. A refresh error is printed, the last saved workbook is retained, and later updates retry; a failed final export makes the run fail visibly. Do not use manual `test:excel` regeneration while a run is active, since it reads the last completed JSON report.

The Dashboard provides overall KPIs, module totals, current-run counts, an execution chart and a Critical/High failure area. **Execution Coverage** is Executed ÷ Total, where blocked, skipped, pending and not-run tests are not executed. **Pass Rate** is Passed ÷ Executed, so missing authentication reduces coverage without being presented as an application failure. Each module sheet contains the required 14 reporting columns plus freshness, exact Issue URL(s), and source. Browser HTTP responses with status 400 or higher are captured as issue URLs. Broken internal targets are expanded to full application URLs using `WMS_BASE_URL`. Failure screenshots, video and traces are copied under `test/evidence/<module>/<test-id>/<run-id>/`, and the Evidence cell links to the saved artifact. Tables are filterable and headers/identifying columns are frozen.

To regenerate from the latest existing Playwright JSON report without running the browser:

```bash
npm run test:excel
```

`test/outputs/wms-qa/module-results.json` is the persistent result store. Filtered runs preserve unselected cases and other module sheets, with Result Freshness marking retained rows as Stale. Stable IDs are assigned once. Manual values in Priority and Defect ID are imported from the current workbook before every refresh and preserved. Completed state snapshots are kept under `test/outputs/wms-qa/history/`. Reports and evidence are gitignored because they may contain application details.

Excel generation uses the installed Codex artifact runtime (no additional application dependency). On another machine, set `WMS_ARTIFACT_RUNTIME` to the bundled runtime's `node` directory containing `bin/node` and `node_modules/@oai/artifact-tool`. The default is `~/.cache/codex-runtimes/codex-primary-runtime/dependencies/node`. Missing runtime or write errors are reported explicitly; the previous workbook remains available. `WMS_EXCEL_DIR` overrides the report/state directory. These are local/CI environment settings, not application credentials.

HTML: `test/artifacts/html/index.html`; JSON: `test/artifacts/results.json`; failure screenshots, video and traces: `test/artifacts/results/`. Reports may contain application data and are gitignored. Use `npm run test:summary` after a run to update the M01 registry row from actual JSON results (do not run it after `--list`, which is not execution). Review failures and blocked annotations; never label static discovery alone as browser coverage.

Application defects: wrong content, unexpected redirects, unregistered links or uncaught errors after a successful server/browser launch. Environment failures: unavailable server, failed build, missing browser/system libraries, missing/expired session or backend outage. HTTP resource errors are attached as diagnostics; backend 4xx/5xx are not automatically treated as route failures when the page itself renders correctly. Screenshots/traces should distinguish these causes. M08 creates only unique transaction-reason QA data and deletes it in cleanup; other modules avoid destructive business actions.

Modules M01–M17 are implemented. Keep stable test IDs, reusable fixtures/page objects, real locators and explicit prerequisites when extending coverage. The test directory is the maintenance entry point; no IDE-specific integration is required.
