# Enterprise Warehouse Management System (WMS) — Master Test Case Specification
**Project**: WMS Full-Stack (Angular 18 Frontend + ASP.NET Core 6 Web API + SQL Server Database)  
**Version**: 2.5.0  
**Scope**: Entire Application Lifecycle & End-to-End Functional Modules  
**Document Type**: Test Specification & Verification Matrix  

---

## 1. Document Overview & Test Structure

This specification provides a standardized, granular test suite covering all functional modules across frontend UI, backend REST APIs, database constraints, hardware peripheral emulation, and business logic workflows.

### Test Case Identifiers Breakdown:
* **`TC-AUTH-xxx`**: Identity, Authentication & Role-Based Access Control (RBAC)
* **`TC-MST-xxx`**: Master Data (Locations, Thermal Zones, SKU Master, Clients, Suppliers, Drivers)
* **`TC-INB-xxx`**: Inbound Fulfillment Pipeline (PO Creation, ASN, Dock Appointments, GRN Ingestion, QC Disposition & Pallet Putaway)
* **`TC-INV-xxx`**: Storage, Inventory Governance & Auditing (FUA, LPNs, Cycle Counting, Lot Genealogy & Heatmaps)
* **`TC-OUT-xxx`**: Outbound Fulfillment Pipeline (Order Creation, Waving, Floor Picking, Packing, Staging Putaway, Trailer Loading & Dispatch)
* **`TC-ADM-xxx`**: Outbound Admin Control Tower (Order Milestones, Stockout Holds, Multi-Delivery Split Engine, Batch Operations & Audit Trail)
* **`TC-IOT-xxx`**: IoT Sensors, Cold-Chain Telemetry, Video Analytics & Control Board
* **`TC-INT-xxx`**: Integration Hub, ERP/EDI Sync & Superuser Governance
* **`TC-VAL-xxx`**: Granular Field, Statutory Tax & Regulatory Compliance Validation

---

## 2. Authentication, Users & RBAC Module (`TC-AUTH`)

### TC-AUTH-001: Standard User Authentication with Valid Credentials
* **Module**: Authentication (`/login`, `AuthController.cs`)
* **Priority**: Critical | **Type**: Functional / API & UI
* **Preconditions**: User `admin.bhiwandi` exists in database with status `Active`.
* **Test Steps**:
  1. Navigate to `/login`.
  2. Enter Username: `admin.bhiwandi` and Password: valid enterprise secret.
  3. Click "Sign In".
* **Expected Result**:
  * HTTP 200 response with valid JWT token containing claims: `UserId`, `Role`, `CompanyId`, `WarehouseId`.
  * Redirection to default dashboard (`/control-tower` or `/role-dashboard`).
  * User profile details (Name, Site, Avatar) loaded in top navigation banner.

### TC-AUTH-002: Rejection of Inactive or Terminated User Credentials
* **Module**: Authentication (`AuthController.cs`)
* **Priority**: High | **Type**: Security / Negative
* **Preconditions**: User `usr-suspended` has `IsActive = false` in `Users` table.
* **Test Steps**:
  1. POST `/api/v1/auth/login` with credentials for `usr-suspended`.
* **Expected Result**:
  * HTTP 401 Unauthorized with message: *"Account is deactivated. Contact System Administrator."*
  * No JWT token issued.

### TC-AUTH-003: Multi-Warehouse Tenancy Boundary Enforcement
* **Module**: RBAC & Scoping (`UserControllers.cs`, `AdminScopeAssignments`)
* **Priority**: Critical | **Type**: Security / Data Isolation
* **Preconditions**: User `usr-07` is scoped strictly to Warehouse `2` (Noida).
* **Test Steps**:
  1. Login as `usr-07`.
  2. Attempt to query orders or GRNs from Warehouse `1` (`CFS Bhiwandi`) via `GET /api/v1/orders/admin-pipeline?site=CFS%20Bhiwandi`.
* **Expected Result**:
  * Backend scope evaluator blocks access or filters result set strictly to Noida warehouse assets.
  * No cross-tenant inventory or order leakage.

---

## 3. Master Data Management (`TC-MST`)

### TC-MST-001: Create Storage Location with Physical Dimensions and Thermal Zone
* **Module**: Location Master (`/locations-master`, `LocationMasterController.cs`)
* **Priority**: High | **Type**: Functional / Data Integrity
* **Preconditions**: Zone `ZONE-FREEZER-01` exists with Thermal Zone `Deep Freeze (-18°C)`.
* **Test Steps**:
  1. Open Location Master modal.
  2. Input: Aisle `A01`, Rack `R01`, Layer `L01`, Bin `B01`.
  3. Set Capacity: `1200` Units, Max Weight: `1500.00` kg.
  4. Set Dimensions: $L=1.2\text{m}, W=1.0\text{m}, H=1.6\text{m}$.
  5. Select Zone: `ZONE-FREEZER-01`.
  6. Click "Save Location".
* **Expected Result**:
  * Locator Code `BIN-FZ-A01-R01-L01-B01` generated.
  * Record inserted into `StockLocators` table with foreign key to Rack Layer and Zone.
  * HTTP 201 Created returned.

### TC-MST-002: SKU Master Packaging Hierarchy Calculation
* **Module**: SKU Master (`/sku-master`, `SetupMasterController.cs`)
* **Priority**: High | **Type**: Business Logic / Unit
* **Preconditions**: Units per Case = 24, Cases per Pallet = 40.
* **Test Steps**:
  1. Create new SKU `SKU-BEV-JUICE-1L`.
  2. Set Units per Case: `24`, Cases per Pallet: `40`.
  3. Verify automatic calculated `Units_per_Pallet`.
* **Expected Result**:
  * System calculates $24 \times 40 = 960$ units per pallet.
  * UOM conversion mappings (`EACH`, `CASE`, `PALLET`) created in database.

### TC-MST-003: Cold-Chain Shelf-Life Threshold Validation
* **Module**: SKU Master (`/sku-master`)
* **Priority**: Medium | **Type**: Validation / Negative
* **Test Steps**:
  1. Create perishable item with Shelf Life = 30 days.
  2. Attempt to set `Min_RSL_at_Receipt_%` to `110%` or `-5%`.
* **Expected Result**:
  * Form validation error: Percentage must be between `1` and `100`.
  * Save button disabled.

---

## 4. Inbound Operations Pipeline (`TC-INB`)

### TC-INB-001: Purchase Order Lifecycle (Draft to Approved)
* **Module**: PO Creation (`/po-creation`, `InboundControllers.cs`)
* **Priority**: High | **Type**: Functional / Workflow
* **Preconditions**: Supplier `SUP-AMUL-01` active.
* **Test Steps**:
  1. Create PO `PO-2026-9001` for `SUP-AMUL-01`.
  2. Add Line 1: `SKU-FZ-MEAT-01`, Qty: `500` CS, Unit Price: `₹1,200`.
  3. Add Line 2: `SKU-IC-VAN-5L`, Qty: `200` CTN, Unit Price: `₹450`.
  4. Submit PO $\rightarrow$ Click "Approve PO".
* **Expected Result**:
  * PO status transitions: `Draft` $\rightarrow$ `Submitted` $\rightarrow$ `Approved`.
  * PO lines locked against unauthorized price changes.

### TC-INB-002: Advanced Shipping Notice (ASN) Ingestion & Pre-Manifesting
* **Module**: ASN Management (`/asn-management`)
* **Priority**: High | **Type**: Functional / API
* **Test Steps**:
  1. Ingest ASN linked to `PO-2026-9001`.
  2. Provide Carrier: `Apex Cold Logistics`, Truck No: `MH-04-AZ-1122`, Driver License: `DL-99212`.
  3. Upload Packing Manifest with 4 Pallet LPNs.
* **Expected Result**:
  * ASN created with status `Awaiting_Arrival`.
  * Pre-allocated LPN numbers generated and registered in `LpnSequenceTracker`.

### TC-INB-003: Dock Appointment Scheduling & Vehicle Gate Entry
* **Module**: Dock Calendar (`/calendar-dock`)
* **Priority**: Medium | **Type**: UI / Scheduling
* **Test Steps**:
  1. Book appointment for Truck `MH-04-AZ-1122` at `DOCK-BAY-02` for 10:00 AM.
  2. Trigger "Gate Check-In" when vehicle arrives at security gate.
* **Expected Result**:
  * Dock status shifts to `Occupied`.
  * Gate Entry Pass generated with timestamp and vehicle odometer/seal number.

### TC-INB-004: Goods Receipt Note (GRN) Ingestion & Temperature Probe Logging
* **Module**: Inbound GRN (`/inbound-grn`, `GrnItem`)
* **Priority**: Critical | **Type**: Functional & Hardware Emulation
* **Test Steps**:
  1. Unload Pallet #1 from Truck `MH-04-AZ-1122`.
  2. Scan ASN Barcode $\rightarrow$ Fetch line details.
  3. Capture Reefer Chamber Probe Temp: `-19.2°C`.
  4. Print 2D QR LPN Label: `LPN-INB-2026-9001-P01`.
  5. Post GRN.
* **Expected Result**:
  * GRN created with status `Received`.
  * Cold-chain temperature audit passes (within $-18^\circ\text{C} \pm 2^\circ\text{C}$).
  * Pallet barcode generated and audio beep triggers on scanner.

### TC-INB-005: Quality Control Inspection & Damage Quarantining
* **Module**: QC Disposition (`/qc-disposition`, `QaRejectionsController.cs`)
* **Priority**: High | **Type**: Business Logic / Exception
* **Test Steps**:
  1. Select GRN `GRN-2026-9001`.
  2. Inspect 10 sample cartons:
     * 8 Cartons: Intact, Temperature OK $\rightarrow$ Set "Pass".
     * 2 Cartons: Crushed seals $\rightarrow$ Set "Quarantine / Damaged".
  3. Enter Root Cause: `TRANSIT_CRUSH_IMPACT`.
  4. Submit Disposition.
* **Expected Result**:
  * Passed items marked `Clean_Available` in FUA.
  * Damaged items allocated to `HOLD-QUARANTINE-01` with status `Quarantined`.
  * RTV (Return To Vendor) record initialized for supplier credit.

### TC-INB-006: System-Directed Putaway Engine to Thermal Bins
* **Module**: Receiving Putaway (`/receiving-putaway`, `PutawayTasks`)
* **Priority**: Critical | **Type**: Core Algorithm
* **Test Steps**:
  1. Operator scans Pallet `LPN-INB-2026-9001-P01` (Deep Freeze Meat).
  2. Putaway algorithm calculates target locator.
* **Expected Result**:
  * System directs pallet to a `Deep Freeze` bin (e.g. `BIN-FZ-A01-R01-L01-B01`).
  * System forbids putaway into Ambient or Chilled zone.
  * System validates rack weight capacity before directing pallet.

---

## 5. Storage, Inventory & Governance Module (`TC-INV`)

### TC-INV-001: Real-Time Free Units of Allocation (FUA) Balance Verification
* **Module**: Storage FUA (`/storage-fua`, `FuaItem`)
* **Priority**: Critical | **Type**: Data Integrity / Concurrency
* **Test Steps**:
  1. Query FUA balance for `SKU-FZ-MEAT-01` across bins.
  2. Calculate total: $\sum(\text{On-Hand}) - \sum(\text{Allocated to Waves}) - \sum(\text{Quarantined})$.
* **Expected Result**:
  * Net `AvailableWarehouseQty` precisely equals clean, unreserved physical inventory.

### TC-INV-002: LPN Nesting & Child Carton Decomposition
* **Module**: LPN Nesting (`/item-wise-inventory`, `LpnNestingController.cs`)
* **Priority**: High | **Type**: Business Logic
* **Test Steps**:
  1. Query Parent Pallet `PAL-2026-001`.
  2. De-nest 5 Cartons for loose piece picking.
* **Expected Result**:
  * Parent Pallet unit count decremented by 5.
  * 5 child carton LPNs (`CTN-001` .. `CTN-005`) instantiated with distinct locators.

### TC-INV-003: Blind Cycle Count Discrepancy & Supervisor Approval
* **Module**: Cycle Count (`/cycle-count`, `InventoryControllers.cs`)
* **Priority**: High | **Type**: Governance & Workflow
* **Preconditions**: System records 100 units of `SKU-IC-VAN-5L` at `BIN-01`.
* **Test Steps**:
  1. Floor counter performs blind count and enters: `92` units.
  2. System records $-8$ variance.
  3. Supervisor reviews variance $\rightarrow$ Re-count triggered $\rightarrow$ Confirmed 92 units.
  4. Supervisor clicks "Approve Inventory Adjustment".
* **Expected Result**:
  * Inventory balance adjusted to 92.
  * `InventoryTransaction` record created with Reason: `CYCLE_COUNT_SHRINKAGE`.
  * Security Audit Log records supervisor identity and approval timestamp.

---

## 6. Outbound Fulfillment Pipeline (`TC-OUT`)

### TC-OUT-001: Sales Order Intake & Address / Cutoff Validation
* **Module**: Order Creation (`/order-creation`, `OrdersController.cs`)
* **Priority**: High | **Type**: Functional / Validation
* **Test Steps**:
  1. Create Sales Order for Customer `Annapurna Frozen Foods`.
  2. Set Destination: `Mumbai`, Carrier: `BlueDart Express`, Cutoff: `16:00`.
  3. Add 3 SKU lines with required lot criteria.
* **Expected Result**:
  * Order status created as `Awaiting_Allocation`.
  * Order milestone initialized at Stage 1: `Booked`.

### TC-OUT-002: Wave Allocation Engine (FIFO / FEFO Rotation)
* **Module**: Wave Workbench (`/order-wave`, `OutboundService.cs`)
* **Priority**: Critical | **Type**: Core Algorithm
* **Preconditions**: Batch A expires in 15 days; Batch B expires in 45 days.
* **Test Steps**:
  1. Release Wave `WV-CFS-9901` with Rule `FEFO_STRICT`.
* **Expected Result**:
  * Engine allocates inventory strictly from Batch A first.
  * Pick tasks generated with designated lot numbers matching Batch A.

### TC-OUT-003: Handheld Floor Picking & Short Pick Exception Handling
* **Module**: Floor Picking (`/picking-packing`, `PickTasks`)
* **Priority**: Critical | **Type**: Operational / Exception
* **Test Steps**:
  1. Picker navigates to directed bin `BIN-CHAMBER-01-A01` for 10 units.
  2. Physical bin only contains 7 undamaged units.
  3. Picker taps "Report Short Pick" $\rightarrow$ Enters: `7` Picked, `3` Short.
  4. Select Reason: `BIN_DAMAGED_LEAKAGE`.
* **Expected Result**:
  * Task records 7 picked units.
  * Order line flagged with `hasShortPick = true`.
  * Remaining 3 units logged to Exception Desk in Outbound Admin.

### TC-OUT-004: Pack Bench Scanning, Weighing & LPN Sealing
* **Module**: Pack Station (`/picking-packing`, `Cartons`)
* **Priority**: High | **Type**: Hardware & Operational
* **Test Steps**:
  1. Packer scans picked items into Shipper Carton `LPN-BULK-ORD-01`.
  2. Digital scale integration logs weight: `18.4 kg` (Tolerance $\pm 0.2\text{ kg}$).
  3. Click "Print Shipping Label & Seal Carton".
* **Expected Result**:
  * Carton status transitions to `Packed`.
  * Shipping barcode label printed.
  * Audio tone indicates successful pack completion.

### TC-OUT-005: Outbound Putaway & Transfer to Staging Bays
* **Module**: Staging Putaway (`/outbound-putaway`, `PutawayTasks`)
* **Priority**: High | **Type**: Layout & Scanning
* **Test Steps**:
  1. Verify scorecards render in strictly 1 horizontal row (4 cards).
  2. Select Equipment: `HPT-01 (Hand Pallet Truck)`.
  3. Scan Carton/LPN: `LPN-BULK-ORD-01`.
  4. Scan Dock Staging Bay QR: `STAGE-02`.
* **Expected Result**:
  * Transfer task completes.
  * Carton location updated to `STAGE-02`.
  * Stage metric increments in `Staged at Dock`.

### TC-OUT-006: Trailer Loading & Shipping Confirmation
* **Module**: Dispatch Yard (`/dispatch-yard`, `Dispatches`)
* **Priority**: High | **Type**: E2E / Fulfillment
* **Test Steps**:
  1. Check-in Trailer `MH-04-AZ-9988` at Dock `STAGE-02`.
  2. Scan all staged LPNs into trailer.
  3. Verify manifest complete $\rightarrow$ Click "Ship Confirm & Gate Out".
* **Expected Result**:
  * Order status moves to `Shipped`.
  * Vehicle Seal Number logged.
  * Electronic Shipping Manifest generated.

### TC-OUT-007: Trailer Capacity Short Ship & Proportional Freight Recalculation
* **Module**: Dispatch Yard / Outbound Service (`/dispatch-yard`, `ExecuteShortShipAsync`, `DispatchesController`)
* **Priority**: Critical | **Type**: Operational / Split / Financial
* **Test Steps**:
  1. Open Dock Door Ship modal for Delivery `DLV-586169-01` (Planned weight 800 kg, Planned freight ₹4,500.00).
  2. Toggle *"⚠️ Trailer Over-capacity? Enable Short Ship Split & Dynamic Freight"*.
  3. Select Reason Code: `TRUCK_FULL` (Trailer Weight/Volume Limit).
  4. Select Handling Policy: Option A (*Remain in Staging Lane for Delivery-B*).
  5. Select loaded pallets (2 loaded of 4 planned, 400 kg loaded).
  6. Click "Confirm Dock Ship & Relieve Stock".
* **Expected Result**:
  * System splits order into Delivery-A (`DLV-586169-01`) and Delivery-B (`DEL-ORD-2026-3292-01-B`).
  * Delivery-A status moves to `SHIPPED`, actual gross weight recorded as 400 kg.
  * Freight dynamically recalculated proportionally: ₹4,500.00 × (400 / 800) = ₹2,250.00.
  * BOL generated as `BOL-DEL-ORD-2026-3292-01-REV1`.
  * Delivery-B remains staged in `STAGE-LANE-01` with status `STAGED` and remaining weight 400 kg.
  * Two records staged in `WmsRaInterfaceLines` (shipped line items + adjusted freight line).

### TC-OUT-008: Oracle Receivables (AR) AutoInvoice Staging & Error Diagnostics
* **Module**: Outbound Admin Control Tower (`/outbound-admin`, `AutoInvoiceController`, `WmsRaInterfaceLines`)
* **Priority**: High | **Type**: Financial Integration & Diagnostics
* **Test Steps**:
  1. Navigate to `/outbound-admin` and switch to tab *"AR Invoicing & AutoInvoice Workbench"*.
  2. Verify KPI cards show Total Staged, Awaiting Transfer, Interfaced, and Validation Errors.
  3. Locate record with status `VALIDATION_ERROR` (Tax GSTIN mismatch exception).
  4. Click "Diagnose & Fix Rejection" $\rightarrow$ review simulated Oracle AR exception `AR_INVALID_TAX_ID`.
  5. Click "Apply Tax Fix & Revalidate".
  6. Click "Run AutoInvoice Concurrent Engine" to process pending batches.
* **Expected Result**:
  * Validation error is cleared and line is updated with status `INTERFACED`.
  * Generated Oracle AR Invoice number stamped (e.g. `INV-AR-2026-XXXX`).
  * Invoiced revenue and billed metrics update in real-time.

---

## 7. Outbound Admin Control Tower (`TC-ADM`)

### TC-ADM-001: Control Tower Scorecard 2-Line Layout Verification
* **Module**: Outbound Admin (`/outbound-admin`)
* **Priority**: Medium | **Type**: UI / Responsive
* **Test Steps**:
  1. Navigate to `/outbound-admin`.
  2. Inspect top KPI ribbon across screen resolutions ($1280\text{px} \dots 1920\text{px}$).
* **Expected Result**:
  * Scorecard strictly occupies **2 horizontal lines**:
    * Line 1: `Total Orders`, `Booked`, `Waved`, `Picking`, `Packed` (5 cards).
    * Line 2: `Staged`, `Shipped`, `Backordered`, `On Hold` (4 cards).
  * No awkward single-card wrap onto a third line.

### TC-ADM-002: Real-Time Stock Availability Flagging (`IN_STOCK` / `PARTIAL` / `OUT_OF_STOCK`)
* **Module**: Outbound Admin (`/outbound-admin`, `GetAdminPipelineOrdersAsync`)
* **Priority**: Critical | **Type**: Algorithmic & UI
* **Test Steps**:
  1. Order A requires 20 units of `SKU-01` (Warehouse has 150 free units).
  2. Order B requires 10 units of `SKU-01` and 10 units of `SKU-02` (Warehouse has 0 free units of `SKU-02`).
  3. Order C requires 20 units of `SKU-03` (Warehouse has 0 free units).
  4. Load `/outbound-admin`.
* **Expected Result**:
  * Order A shows green badge: `100% In Stock`.
  * Order B shows amber badge: `Partial (10/20)`.
  * Order C shows red badge: `Stockout (0 Available)`.

### TC-ADM-003: One-Click Stockout Hold Freeze
* **Module**: Outbound Admin (`POST /api/v1/orders/{id}/hold-stockout`)
* **Priority**: High | **Type**: Functional / Workflow
* **Test Steps**:
  1. Locate Order C with stockout.
  2. Click button `pi-ban` ("Place on Stock Shortage Hold").
* **Expected Result**:
  * Backend updates order status to `On Hold` and reason to `Stock Shortage - Awaiting Inbound Replenishment`.
  * Wave allocation engine skips this order during bulk release.
  * Audit log records operator ID and timestamp.

### TC-ADM-004: Multi-Delivery Split Engine for Partial Fulfillment
* **Module**: Outbound Admin (`POST /api/v1/orders/split-delivery`)
* **Priority**: Critical | **Type**: End-to-End Business Logic
* **Preconditions**: Order `ORD-2026-3292` has 40 units ordered; only 20 units available in clean bin storage.
* **Test Steps**:
  1. Click `pi-share-alt` ("Split into Multiple Deliveries") on `ORD-2026-3292`.
  2. Modal opens with live SKU distribution table.
  3. Assign:
     * Delivery #1 (Ship Now): `20` units available.
     * Delivery #2 (Backorder): `20` units shortage.
  4. Check: "Release Delivery #1 to Wave & Picking immediately".
  5. Check: "Place Delivery #2 on Backorder Hold until PO arrives".
  6. Enter Inbound PO reference: `PO-2026-8801`.
  7. Click "Confirm Split & Dispatch Available".
* **Expected Result**:
  * Backend creates 2 sibling `WmsDelivery` records:
    * `DEL-ORD-2026-3292-01` (`PARTIAL_INITIAL`, 20 units, Status: `RELEASED_TO_WAVE`).
    * `DEL-ORD-2026-3292-02` (`BACKORDER_REMAINDER`, 20 units, Status: `ON_HOLD`, PO: `PO-2026-8801`).
  * Parent order status becomes `SPLIT_ACTIVE` with `DeliveryCount = 2`.
  * Table row displays badge `2 Deliveries`.
  * Deep-Dive Drawer displays breakdown cards for Delivery #1 and Delivery #2.

### TC-ADM-005: Order 360 Deep-Dive Drawer Operational Linking
* **Module**: Outbound Admin Drawer
* **Priority**: High | **Type**: UI / Integration
* **Test Steps**:
  1. Click Order ID in Cockpit table.
  2. Verify drawer slides in with sections:
     * Linked Wave ID, Floor Pick Tasks count, Packed LPN count, Dock Staging Bay.
     * Line Items table showing `Whs Free Avail` and `Shortage` columns.
* **Expected Result**:
  * All metrics match real-time backend state accurately.

### TC-ADM-006: Batch Transporter Reassignment & Mass Wave Release
* **Module**: Outbound Admin Tab 3 (`Batch Bulk Operations`)
* **Priority**: High | **Type**: Batch / Concurrency
* **Test Steps**:
  1. Multi-select 5 ready orders in Bulk Hub.
  2. Select Action: "Bulk Reassign Transporter" $\rightarrow$ Choose `Delhivery Cold`.
  3. Click "Apply to Selected".
* **Expected Result**:
  * All 5 orders updated simultaneously.
  * Audit logs written for each modified record.

---

## 8. Telemetry, IoT & Facility Control (`TC-IOT`)

### TC-IOT-001: BLE Beacon Real-Time Equipment Telemetry
* **Module**: IoT Sensor (`/iot-sensor`, `DeviceMappingController.cs`)
* **Priority**: Medium | **Type**: Telemetry / Streaming
* **Test Steps**:
  1. Transmit BLE coordinates for Forklift `FL-01`.
* **Expected Result**:
  * Control tower floor map updates coordinates within $< 500\text{ms}$.
  * Geofence boundary breach alert fires if forklift enters non-authorized pedestrian zone.

### TC-IOT-002: Reefer Chamber Excursion Escalation Alert
* **Module**: Alerts & Escalation (`/alerts-escalation`, `NotificationsController.cs`)
* **Priority**: Critical | **Type**: Safety & Alerting
* **Preconditions**: Threshold set to $-15^\circ\text{C}$ max for Deep Freeze.
* **Test Steps**:
  1. Send sensor reading: $-11.5^\circ\text{C}$ from `CHAMBER-FZ-02`.
* **Expected Result**:
  * Critical Alert generated in system toast bar and audio alarm triggered.
  * Push notification dispatched to shift supervisor.

---

## 9. Integration, ERP Feeds & Forensic Governance (`TC-INT`)

### TC-INT-001: SAP / Oracle Sales Order XML Ingestion & Duplicate Protection
* **Module**: Integration Hub (`OracleStageOrderController.cs`)
* **Priority**: High | **Type**: API / Idempotency
* **Test Steps**:
  1. Post external Order XML payload with Order ID `SO-EXT-8899`.
  2. Immediately post the exact same payload a second time.
* **Expected Result**:
  * First request returns HTTP 201 Created.
  * Second request returns HTTP 409 Conflict with message: *"Duplicate External Order Reference detected"*.

### TC-INT-002: Immutable Security & Audit Log Verification
* **Module**: Superuser Governance (`/superuser-governance`, `SecurityAuditLogs`)
* **Priority**: High | **Type**: Compliance & Forensic
* **Test Steps**:
  1. Execute a sensitive administrative action (e.g. Force stock allocation override or order hold release).
  2. Inspect `SecurityAuditLogs` table via database or UI timeline.
* **Expected Result**:
  * Entry contains: `Id`, `Action`, `TargetType`, `TargetId`, `ChangedByUserId`, `ChangedByUserName`, `IpAddress`, `Remarks`, and UTC `Timestamp`.
  * Logs cannot be deleted or modified via regular user roles.

---

---

## 10. Granular Field, Statutory & Input Validation Test Cases (`TC-VAL`)

This section specifies granular, input-level boundary value analysis (BVA), regular expression format validation, and statutory compliance checks implemented across the frontend utility engines (`validation.utils.ts`) and backend API data annotations.

### TC-VAL-001: Indian GSTIN 15-Character Format & ISO 7064 Mod 36,36 Checksum Validation
* **Module**: Regulatory Validation (`validation.utils.ts`, `isValidGstin`, `isValidGstinChecksum`)
* **Priority**: Critical | **Type**: Boundary Value & Algorithm
* **Test Inputs**:
  * Input 1 (Valid): `27AABCA1234B1Z5` (Valid Maharashtra state code 27, valid PAN, valid checksum).
  * Input 2 (Invalid State Code): `99AABCA1234B1Z5` (State code 99 does not exist in 01..38).
  * Input 3 (Invalid Length): `27AABCA1234B1Z` (14 chars) and `27AABCA1234B1Z55` (16 chars).
  * Input 4 (Invalid Checksum): `27AABCA1234B1Z9` (Valid pattern, corrupted 15th checksum character).
  * Input 5 (Invalid 14th Character): `27AABCA1234B1X5` (14th char must strictly be `Z`).
* **Expected Result**:
  * Input 1 returns `true` (valid format & passes ISO 7064 Mod 36,36 checksum).
  * Inputs 2, 3, 4, 5 return `false` with descriptive error from `getGstinValidationError()`:
    * *"Unknown GST state code: First 2 digits must be between 01 and 38"*
    * *"GSTIN must be 15 chars in valid format"*
    * *"Invalid GSTIN checksum: Checksum character does not match ISO 7064 algorithm"*.

### TC-VAL-002: HSN/SAC Code Digit Length Validation (4, 6, or 8 Digits)
* **Module**: SKU Master (`validation.utils.ts`, `isValidHsnCode`)
* **Priority**: High | **Type**: Regex / Format
* **Test Inputs**:
  * Valid: `0201` (Chapter 4-digit), `020130` (Subheading 6-digit), `02013000` (Tariff item 8-digit).
  * Invalid: `020` (3 digits), `02013` (5 digits), `0201300` (7 digits), `020130009` (9 digits), `0201AB00` (contains letters).
* **Expected Result**:
  * 4, 6, and 8 numeric digit strings evaluate to `true`.
  * All odd lengths (3, 5, 7, 9) and non-numeric strings evaluate to `false` with message: *"Invalid HSN/SAC Code: Must be 4, 6, or 8 numeric digits."*

### TC-VAL-003: Statutory Indian GST Tax Slab Enforcement
* **Module**: Setup Master / SKU (`validation.utils.ts`, `isValidGstRate`, `VALID_GST_RATE_SLABS`)
* **Priority**: High | **Type**: Boundary / Set Membership
* **Test Inputs**:
  * Statutory Slabs: `0%`, `0.25%`, `3%`, `5%`, `12%`, `18%`, `28%`.
  * Non-Statutory Rates: `2%`, `7.5%`, `10%`, `15%`, `20%`, `-5%`, `35%`.
* **Expected Result**:
  * Official slabs return `true`.
  * Arbitrary/non-statutory tax percentages return `false` with error: *"Invalid GST %: Must match official statutory Indian GST rate slabs (0%, 0.25%, 3%, 5%, 12%, 18%, or 28%)."*

### TC-VAL-004: Indian Motor Vehicle Registration Plate & State RTO Prefix Validation
* **Module**: Transport & Yard Management (`validation.utils.ts`, `isValidVehiclePlate`)
* **Priority**: High | **Type**: Pattern / Regex
* **Test Inputs**:
  * Valid Standard RTO: `MH-04-AB-1234`, `DL 1C 9999`, `KA01M1000`, `GJ-01-XX-9876`.
  * Valid Bharat Series (BH): `22BH1234AA`, `24BH9876B`.
  * Invalid RTO Prefix: `ZZ-04-AB-1234` (State code ZZ does not exist).
  * Invalid Structure: `MH-04-1234` (missing series letters), `1234-MH-AB` (inverted order).
* **Expected Result**:
  * Valid plates evaluate to `true`.
  * Non-existent state prefixes or malformed license plate structures evaluate to `false`.

### TC-VAL-005: Indian Driving Licence Regulatory Format Validation
* **Module**: Driver Onboarding (`validation.utils.ts`, `isValidDriverLicense`, `DRIVER_LICENSE_REGEX`)
* **Priority**: High | **Type**: Regex / Format
* **Test Inputs**:
  * Valid: `MH0420240098765`, `DL12 2022 0055432`, `UP14-2018-0076543`.
  * Invalid: `12MH0420240098` (Starts with digits), `XX0420240098765` (Invalid state prefix XX), `MH042024` (Incomplete length).
* **Expected Result**:
  * Strict pattern enforcement (2 letters valid state + 2 digits RTO + 4 digits issuance year + 7 digits serial).
  * Incomplete or invalid state codes rejected immediately.

### TC-VAL-006: Postal PIN Code & Permanent Account Number (PAN) Validation
* **Module**: Client & Supplier Master (`validation.utils.ts`, `isValidPinCode`, `isValidPan`)
* **Priority**: Medium | **Type**: Format / Boundary
* **Test Inputs (PIN Code)**:
  * Valid: `400601` (Bhiwandi), `110001` (New Delhi), `560001` (Bangalore).
  * Invalid: `012345` (Starts with 0), `40060` (5 digits), `4006011` (7 digits), `400 60A` (alphanumeric).
* **Test Inputs (PAN)**:
  * Valid: `AABCA1234B`, `BKZPS9876C`.
  * Invalid: `12345ABCDE` (inverted), `AABC12345B` (4 letters only), `AABCA12345` (missing trailing letter).
* **Expected Result**:
  * PIN code strictly matches `^[1-9][0-9]{5}$`.
  * PAN strictly matches `^[A-Z]{5}[0-9]{4}[A-Z]{1}$`.

### TC-VAL-007: GS1 Barcode Modulo-10 Check Digit Validation (EAN-13 & SSCC-18)
* **Module**: Barcode Label Engines (`validation.utils.ts`, `isValidEan13`, `isValidSscc18`)
* **Priority**: High | **Type**: Checksum / Algorithmic
* **Test Inputs (EAN-13)**:
  * Valid: `8901030865421` (Valid Indian GS1 manufacturer prefix 890 with valid Mod-10 check digit).
  * Corrupted: `8901030865429` (Corrupted 13th digit).
* **Test Inputs (SSCC-18 Pallet LPN)**:
  * Valid: `(00) 0 8901234 567890123 4` (18 digits with valid Mod-10 check digit).
  * Corrupted: `(00) 0 8901234 567890123 9`.
* **Expected Result**:
  * System executes odd/even weighting calculation: $\sum (\text{odd} \times 1 + \text{even} \times 3) \pmod{10}$.
  * Validates only barcodes with matching check digit; rejects scanner misreads.

### TC-VAL-008: Cold-Chain Reefer Probe Temperature Range & Bound Validation
* **Module**: Inbound GRN & Storage Master (`inbound-grn.component.ts`, `LocationMasterController.cs`)
* **Priority**: Critical | **Type**: Boundary Value Analysis
* **Test Inputs**:
  * Deep Freeze Probe Input: `-18.5°C` (Valid, within $-25^\circ\text{C} \dots -15^\circ\text{C}$).
  * High Excursion: `+4.0°C` (Breaches $-15^\circ\text{C}$ threshold for frozen goods).
  * Physically Impossible Sensor Noise: `-999.0°C` or `+150.0°C` or non-numeric `ABC`.
* **Expected Result**:
  * Input between $-50.0^\circ\text{C}$ and $+50.0^\circ\text{C}$ accepted for logging.
  * Non-numeric values trigger `"Invalid temperature reading"`.
  * High excursion temperature prompts mandatory QC Hold and supervisor escalation.

### TC-VAL-009: Product Date Chronology Validation (Mfg Date $\le$ Today $<$ Expiry Date)
* **Module**: Inbound GRN / Batch Creation (`inbound-grn.component.ts`, `InboundControllers.cs`)
* **Priority**: Critical | **Type**: Business Logic / Date Integrity
* **Test Inputs**:
  * Scenario 1: Manufacturing Date = `2026-11-01`, Expiry Date = `2027-11-01` (Valid future expiry).
  * Scenario 2 (Expired on Arrival): Expiry Date = `2026-10-01` (Past date).
  * Scenario 3 (Time Travel Paradox): Manufacturing Date = `2026-12-01` (Future manufacturing date).
  * Scenario 4 (Inverted): Manufacturing Date = `2027-01-01`, Expiry Date = `2026-11-01`.
* **Expected Result**:
  * Scenario 1 passes.
  * Scenario 2 rejected: *"Cannot receive already expired inventory"*.
  * Scenario 3 rejected: *"Manufacturing date cannot be in the future"*.
  * Scenario 4 rejected: *"Expiry date must be later than manufacturing date"*.

### TC-VAL-010: Inbound GRN Quantity Tolerance & Over-Receipt Rejection
* **Module**: Inbound GRN Line Ingestion (`InboundControllers.cs`, `GrnItem`)
* **Priority**: High | **Type**: Business Rule / Boundary
* **Preconditions**: PO Line ordered quantity is `100` units with allowed over-receipt tolerance of `5%` (Max 105 units).
* **Test Inputs**:
  * Input 1: Receive `100` units (Exact match).
  * Input 2: Receive `104` units (Within $+5\%$ tolerance).
  * Input 3: Receive `120` units ($+20\%$ over-receipt).
  * Input 4: Receive `-5` units (Negative quantity).
  * Input 5: Receive `0` units (Zero quantity).
* **Expected Result**:
  * Inputs 1 and 2 succeed.
  * Input 3 rejected: *"Received quantity (120) exceeds ordered quantity (100) beyond permitted tolerance (5%). Maximum allowable: 105 units."*
  * Input 4 and 5 rejected: *"Received quantity must be a positive number greater than 0."*

### TC-VAL-011: Multi-Delivery Split Quantities Boundary Validation
* **Module**: Outbound Admin Split Engine (`/outbound-admin`, `POST /api/v1/orders/split-delivery`)
* **Priority**: Critical | **Type**: Integrity / Boundary Value
* **Preconditions**: Order line has `OrderedQty = 40` units.
* **Test Inputs**:
  * Valid Split: `ShipNowQty = 25`, `BackorderQty = 15` ($25 + 15 = 40$).
  * Invalid Excess Ship Now: `ShipNowQty = 50` ($> 40$).
  * Invalid Negative Quantity: `ShipNowQty = -10`.
  * Non-Numeric Input: `ShipNowQty = "TEN"`.
* **Expected Result**:
  * Form input enforces `min="0"` and `[max]="item.orderedQty"`.
  * Dynamic calculation automatically binds `backorderQty = orderedQty - shipNowQty`.
  * Backend API returns HTTP 400 Bad Request if `shipNowQty + backorderQty != orderedQty` or `shipNowQty < 0`.

### TC-VAL-012: Storage Locator Dimensions & Weight Capacity Positivity Validation
* **Module**: Location Master (`LocationMasterController.cs`, `StockLocators`)
* **Priority**: High | **Type**: Numerical Boundary
* **Test Inputs**:
  * Valid: Length: `1.2m`, Width: `1.0m`, Height: `1.6m`, Max Weight: `1500.00kg`, Capacity: `1200 units`.
  * Zero / Negative Dimensions: Length: `0.0m`, Width: `-1.2m`.
  * Zero / Negative Weight: Max Weight: `-500kg`.
* **Expected Result**:
  * Form fields validate `num > 0`.
  * Database check constraints prevent insertion of non-positive dimensional coordinates.

### TC-VAL-013: Carrier SLA Cutoff Time Format & Priority Tier Enum Validation
* **Module**: Outbound Order Admin (`OrdersController.cs`, `outbound-admin.component.ts`)
* **Priority**: Medium | **Type**: Enum & Format Validation
* **Test Inputs (Cutoff Time)**:
  * Valid: `16:00`, `08:30`, `23:59`.
  * Invalid: `25:00` (Hour $> 23$), `14:75` (Minute $> 59$), `4 PM` (Must be 24-hr `HH:mm`).
* **Test Inputs (Priority Tier)**:
  * Valid: `Standard`, `Rush`, `Emergency`.
  * Invalid: `Urgent`, `Low`, `ASAP` (Not recognized by wave sorting engine).
* **Expected Result**:
  * Valid time formats parse correctly; invalid formats show visual warning.
  * Priority tier dropdown restricted strictly to permitted enum tiers.

### TC-VAL-014: Pack Station Digital Scale Weight Tolerance Validation
* **Module**: Pack Station Carton Weighing (`picking-packing.component.ts`, `CartonItem`)
* **Priority**: High | **Type**: Physical Hardware Boundary
* **Preconditions**: Calculated theoretical carton weight based on SKU master is `15.0 kg`. System tolerance is $\pm 3\%$ ($\pm 0.45\text{ kg}$).
* **Test Inputs**:
  * Reading 1: `15.1 kg` (Within tolerance $\rightarrow$ Pass).
  * Reading 2: `14.8 kg` (Within tolerance $\rightarrow$ Pass).
  * Reading 3 (Underweight / Short-Packed): `12.5 kg` (Missing SKU units).
  * Reading 4 (Overweight / Foreign Object): `19.2 kg` (Potential double-pack or wrong item).
* **Expected Result**:
  * Readings 1 and 2 allow automated label generation.
  * Readings 3 and 4 trigger *"Weight Discrepancy Alert: Actual weight deviates by > 3% from expected pack weight"* $\rightarrow$ Blocks carton sealing until supervisor override.

---

---

## 12. Oracle WMS Locator & Non-Locator Subinventory Control (`TC-LOC`)

### TC-LOC-001: WMS Organization Policy: Storage Subinventory Non-Locator Restriction
* **Module / Area**: Setup Module / Location Master / `POST /api/location-master/subinventories`
* **Test Objective**: Verify that when `WmsEnabled == "Yes"`, any storage subinventory created with `LocatorControlType == "NONE"` is rejected unless assigned a default logical locator.
* **Preconditions**: Organization `CFS-BHIWANDI` has `WmsEnabled = "Yes"`.
* **Test Steps**:
  1. Open Setup Module $\rightarrow$ Subinventories screen.
  2. Attempt to create a new storage subinventory `BULK-COLD-01` with `Type: "Storage"` and `LocatorControlType: "NONE"` without specifying `DefaultLocatorId`.
  3. Submit the record.
* **Expected Result**:
  * Request fails with HTTP 400 Bad Request.
  * System alerts: *"Oracle WMS Rule: In a WMS-enabled warehouse, storage subinventories cannot be Non-Locator controlled. Open floor staging/dock zones must have a DefaultLocatorId specified."*

---

### TC-LOC-002: Oracle Conversion Safety Rule: Freeze on Conversion with Active On-Hand Stock
* **Module / Area**: Subinventory Management / EF Core Balance Check
* **Test Objective**: Verify the system prohibits modifying `LocatorControlType` (e.g. from `NONE` to `PRESPECIFIED` or vice-versa) if active on-hand stock ($Qty > 0$) exists in the subinventory.
* **Preconditions**: Subinventory `RCV-DOCK` has 40 units of `SKU-AMUL-BUTTER-500G` on-hand.
* **Test Steps**:
  1. Edit subinventory `RCV-DOCK`.
  2. Change `LocatorControlType` from `DYNAMIC` to `NONE`.
  3. Attempt to save the modification.
* **Expected Result**:
  * Validation halts the update.
  * System returns HTTP 400: *"Oracle WMS Conversion Rule: Cannot change Locator Control on subinventory 'RCV-DOCK' while active on-hand stock exists (40 units). Stock must be transferred out before changing control mode."*

---

### TC-LOC-003: Dynamic Entry Resolver: Auto-Creation of Stock Locator on Floor Scan
* **Module / Area**: Floor Putaway / `POST /api/location-master/locators/dynamic-resolve`
* **Test Objective**: Verify that in a `DYNAMIC` subinventory (e.g. Receiving Dock / Staging), an operator scanning an unlisted locator tag creates it dynamically with default geometry.
* **Preconditions**: Subinventory `RCV-DOCK` configured with `LocatorControlType: "DYNAMIC"`.
* **Test Steps**:
  1. Post payload `{ "subinventoryCode": "RCV-DOCK", "scannedLocatorCode": "RCV-DOCK-BAY-09" }` to `/api/location-master/locators/dynamic-resolve`.
* **Expected Result**:
  * System detects locator does not exist in DB.
  * System automatically inserts a new `StockLocator` with `Code = "RCV-DOCK-BAY-09"`, `Subinventory = "RCV-DOCK"`, `LocatorType = "DYNAMIC_STAGING"`, and `Status = "Active"`.
  * Returns HTTP 200 with the newly generated locator ID and `isNew: true`.

---

### TC-LOC-004: 3D Pick Path Routing & Equipment Assignment ($Z$-Elevation Rule)
* **Module / Area**: Outbound Wave Release / Task Type Optimizer / `OutboundService.cs`
* **Test Objective**: Verify that outbound wave release calculates 3D locator elevation and dispatches picks with $Z \ge 2.0\text{m}$ to `HIGH_RACK_PICK` (`REACH-TRUCK`) and $Z < 2.0\text{m}$ to `FLOOR_PICK` (`HPT-01` / Pallet Jack).
* **Preconditions**:
  * Bin `A01.B01.L01` has $Z = 0.5\text{m}$.
  * Bin `A01.B01.L04` has $Z = 6.5\text{m}$.
  * Sales Order has stock allocated from both bins.
* **Test Steps**:
  1. Trigger Outbound Wave Release for the order.
  2. Inspect generated `PickTask` records in DB and on Mobile / Outbound Admin screens.
* **Expected Result**:
  * Pick task for `A01.B01.L01` has `TaskType = "FLOOR_PICK"`, `EquipmentCode = "HPT-01"`, `CoordZ = 0.5`.
  * Pick task for `A01.B01.L04` has `TaskType = "HIGH_RACK_PICK"`, `EquipmentCode = "REACH-TRUCK"`, `CoordZ = 6.5`.

---

## 13. Test Execution Verification Matrix Summary

| Category | Suite Code | Total Test Cases | Critical | High | Medium |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Authentication & RBAC** | `TC-AUTH` | 3 | 2 | 1 | 0 |
| **Master Data & Thermal Zones** | `TC-MST` | 3 | 0 | 2 | 1 |
| **Inbound Pipeline (PO/ASN/GRN/Putaway)** | `TC-INB` | 6 | 2 | 3 | 1 |
| **Storage & Inventory Governance** | `TC-INV` | 3 | 1 | 2 | 0 |
| **Outbound Fulfillment (Wave/Pick/Pack/Stage)** | `TC-OUT` | **8** | **3** | **5** | 0 |
| **Outbound Admin Control Tower** | `TC-ADM` | 6 | 2 | 3 | 1 |
| **Telemetry, IoT & Sensors** | `TC-IOT` | 2 | 1 | 0 | 1 |
| **Integration & Forensic Governance** | `TC-INT` | 2 | 0 | 2 | 0 |
| **Granular Field & Statutory Validation** | `TC-VAL` | **14** | **4** | **8** | **2** |
| **Oracle WMS Locator & Non-Locator Control** | `TC-LOC` | **4** | **2** | **2** | **0** |
| **TOTAL** | | **51** | **17** | **28** | **6** |

---
*Created and maintained as the master quality assurance blueprint for the WMS platform.*

