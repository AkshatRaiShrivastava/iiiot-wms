# Test module registry

| Module ID | Module Name | Description | Total Tests | Passed | Failed | Status |
|---|---|---|---:|---:|---:|---|
| M01 | Page Discovery & Route Health | Discover routes, render pages, check guards, refresh and internal links | 171 | 170 | 1 | Implemented; missing-route aggregate failed |
| M02 | Search Functionality | Valid, invalid and empty-result searches, clear/reset and response time | 26 | 26 | 0 | Implemented |
| M03 | Navigation | Registered targets, reachable destinations and browser history | 42 | 38 | 4 | Implemented; four unregistered targets |
| M04 | Filters | Filter selection and reset behavior | 14 | 14 | 0 | Implemented |
| M05 | Dropdowns | Options, reversible selection and conditional dropdown visibility | 27 | 27 | 0 | Implemented |
| M06 | Forms & Validation | Required inputs and safe validation checks without data creation | 12 | 12 | 0 | Implemented |
| M07 | Authentication & Sessions | Session persistence, logout, missing state, locked and inactive accounts | 5 | 4 | 1 | Implemented; logout leaves WMS session values |
| M08 | CRUD Operations | Isolated transaction-reason create, read, update, delete and validation | 3 | 3 | 0 | Implemented |
| M09 | Tables, Sorting & Pagination | Visible headers, available sorting and pagination across table pages | 34 | 34 | 0 | Implemented |
| M10 | Buttons & UI Actions | Accessible button names and safe UI actions | 33 | 33 | 0 | Implemented |
| M11 | Modals & Dialogs | Safe dialog opening and dismissal | 25 | 25 | 0 | Implemented |
| M12 | Role-Based Access Control | Declared role guard and permission behavior | 4 | 2 | 2 | Implemented; child-role enforcement failed |
| M13 | File Uploads & Downloads | Import allowlists and visible export/download behavior | 5 | 4 | 1 | Implemented; reports export produces no file |
| M14 | Error Handling | Recoverable backend failures, fallback and public error pages | 6 | 6 | 0 | Implemented |
| M15 | Responsive UI | Layouts across mobile, tablet and desktop viewport sizes | 16 | 16 | 0 | Implemented |
| M16 | WMS-Specific Business Workflows | Inbound, outbound, inventory, cold-chain and FEFO workflow coverage | 5 | 5 | 0 | Implemented |
| M17 | End-to-End User Journeys | Rendered navigation journeys and browser-history continuity | 4 | 4 | 0 | Implemented |
| M18 | PO Creation Validation | Header, supplier, dates, line items, calculations, duplicate handling and request integrity | 26 | 13 | 13 | Implemented; validation and payload-integrity gaps verified |
| M19 | ASN Validation | Transport details, approved PO manifest, quantities, lot/expiry and request integrity | 17 | 8 | 9 | Implemented; required-field and manifest validation gaps verified |
| M20 | GRN Validation | Intake linkage, supplier/dock, receiving quantities, conversion, lot/expiry and totals | 15 | 8 | 7 | Implemented; receipt validation gaps verified |

Counts are Playwright test instances. The M19–M20 run executed 32 tests: 16 passed, 16 failed and 0 were blocked or skipped. The single workbook contains 490 executed tests across M01–M20: 452 passed, 38 failed, 100% execution coverage and 92.2% pass rate.
