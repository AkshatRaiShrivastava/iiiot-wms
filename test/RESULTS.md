# Modules 1–20 execution — 2026-11-23

## M19 — Advance Shipping Notice (ASN) Validation

The ASN run executed 17 tests at `http://localhost:4200/asn-management`: 8 passed, 9 failed and 0 were blocked. A controlled approved PO supplied the manifest, and ASN create calls were intercepted so no permanent records were added.

Verified ASN failures:

- Submit remains enabled with a blank ASN reference.
- Whitespace-only ASN reference is accepted.
- Blank carrier name is accepted despite the required marker.
- Blank expected-arrival date and time are accepted.
- Zero and negative shipped quantities are accepted.
- Blank lot number is accepted.
- A past expiry date is accepted.

Plate format, driver phone, blank ASN, empty manifest, required attributes, quantity minimum and valid Pending Approval payload checks passed.

## M20 — Goods Receipt Note (GRN) Validation

The GRN run executed 15 tests at `http://localhost:4200/inbound-grn`: 8 passed, 7 failed and 0 were blocked. GRN create calls used controlled API responses and did not persist test receipts.

Verified GRN failures:

- Receipt submission does not require an ASN or PO selection.
- Supplier and Dock labels show required markers, but the controls have no `required` constraint.
- Negative received quantity is accepted.
- Zero conversion factor is accepted.
- Expired inventory is received instead of rejected; the implementation only places it on QC hold.
- Blank carrier and truck details are accepted.

Empty selector choices, numeric minimum attributes, deselect-all rejection, final-row protection, mandatory lot validation, total recalculation and valid GRN payload checks passed.

Every M19/M20 failure row includes its exact route plus clickable screenshot, video and trace evidence.

## M18 — PO Creation Validation

The dedicated PO Creation run executed 26 Administrator tests at `http://localhost:4200/po-creation`: 13 passed, 13 failed and 0 were blocked. Create requests were intercepted and returned controlled success responses, so validation probes did not add permanent PO records.

Passed behavior includes opening/cancelling the modal, PO/date/minimum field declarations, missing PO and supplier rejection, zero/negative quantity rejection, missing manual description rejection, final-line deletion protection, case-insensitive duplicate detection, total calculations, and one valid submission.

### Verified PO validation failures

| Area | Failed validation / observed behavior |
|---|---|
| Supplier | The required Supplier label is rendered, but the `<select>` has no `required` constraint. |
| Submit state | **Create & Submit for Approval** remains enabled when required header data is empty. |
| PO number | A whitespace-only PO reference is accepted and submitted. |
| Order date | A blank order date is accepted; the payload silently uses the current date instead. |
| Delivery date | A blank expected-delivery date is accepted and silently replaced with the current date. |
| Date sequence | Expected delivery before the order date is accepted. |
| Quick-add price | A negative unit price can be added as a new line. |
| Existing-line price | A negative unit price in an existing line is submitted, producing a negative line/PO amount. |
| SKU description | An existing line with a blank description is submitted. |
| UOM | An existing line with a blank UOM is submitted. |
| Whitespace handling | Manual SKU code and description containing only spaces are accepted. |
| Order-date integrity | The selected order date is discarded; the submitted payload uses the execution date. |
| Line delivery-date integrity | Changing the header delivery date does not update existing line-item delivery dates, so header and lines disagree. |

Each failed M18 row contains the exact URL `http://localhost:4200/po-creation` and clickable screenshot, video and trace evidence in the Excel report.

The final Chromium run for M07–M17 executed against the local Angular application at `http://localhost:4200` and the local non-production API at `http://localhost:8082/api/v1`.

- M07–M17: 140 tests, 136 passed, 4 failed, 0 blocked/skipped.
- Master workbook: 490 executed tests, 452 passed, 38 failed, 0 blocked/skipped.
- Dashboard: 100% execution coverage and 92.2% pass rate.
- M08 used unique QA transaction-reason records and deleted the created record in cleanup.
- TypeScript validation, Excel data tests, route discovery and UI inventory generation passed.
- Application source was not changed to make tests pass.

## Verified failures from M07–M17

| Module | Exact route | Finding |
|---|---|---|
| M07 | `http://localhost:4200/dashboard` | Sign Out removes `currentUser` and returns to login, but leaves `wms_is_authenticated=true` and the complete `wms_auth_user` profile in local storage. |
| M12 | `http://localhost:4200/users-rbac` | The protected parent registers `canActivate` but not `canActivateChild`; child role metadata is therefore not evaluated. |
| M12 | `http://localhost:4200/users-rbac` | A Pick Operator session can directly open the Administrator-only Users & RBAC page instead of being redirected to `/auth/access?returnUrl=/users-rbac`. |
| M13 | `http://localhost:4200/reports` | **Export Report** displays an alert but does not produce a browser download. |

The two M12 failures are configuration and runtime evidence for the same RBAC defect. They remain failed so the security gap stays visible.

## Existing route failures from M01 and M03

The earlier run also records four active navigation targets with no matching Angular route or component:

| Target | Source |
|---|---|
| `/master/passcode` | `angular-frontend/src/app/layout/component/app.topbar.ts` |
| `/rm-tracking` | `angular-frontend/src/app/layout/component/app.topbar.ts` |
| `/account-receivable/dashboard` | `angular-frontend/src/app/pages/auth/post-login-choose.component.ts` |
| `/case-management/dashboard` | `angular-frontend/src/app/pages/auth/post-login-choose.component.ts` |

M01 contains one aggregate source-registration failure and M03 contains one runtime navigation failure per URL. Product ownership should decide whether each control is removed, disabled, routed to an existing page, linked to an external application, or backed by a new module.

## Coverage notes

The local `qa.admin` account is created only through the repository's development mock authentication flow. M12 obtains an isolated Pick Operator token from the same local non-production endpoint to verify role behavior. This establishes local route and role behavior without using a production account.

## Artifacts and files

- HTML report: `test/artifacts/html/index.html`.
- Machine-readable results: `test/artifacts/results.json`.
- Failure screenshots, videos and traces: `test/artifacts/results/`.
- Durable linked evidence: `test/evidence/<module>/<test-id>/<run-id>/`.
- Persistent workbook state: `test/outputs/wms-qa/module-results.json`.

Each M01–M20 module has its own worksheet. Exact issue URLs and evidence links are stored in the failing rows; manually entered Priority and Defect ID values are preserved on later refreshes.
