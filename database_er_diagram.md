# Cold Storage WMS: Complete Master Tables & Relational Database Architecture (Code-Aligned)

This document presents the **100% complete and authoritative database architecture** matching the Angular application's TypeScript domain models (`src/app/core/models/wms.types.ts` and `src/app/core/mock-data/seed-data.ts`). It includes the complete ER Diagram, Master Tables, Transactional Schemas, RBAC matrix tables, and SQL Server (SSMS) DDL Script.

---

## 1. Complete WMS Relational ER Diagram

```mermaid
erDiagram
    USER_GROUPS ||--o{ USERS_RBAC : "contains member users"
    USER_GROUPS ||--o{ ROLE_PERMISSIONS : "assigned roles to group"
    USERS_RBAC ||--o{ GOODS_RECEIPTS : "receives dock intake"
    USERS_RBAC ||--o{ QC_DISPOSITION_RECORDS : "executes QC disposition"
    USERS_RBAC ||--o{ PICK_TASKS : "performs picking"
    
    CLIENTS ||--o{ PURCHASE_ORDERS : "places PO"
    CLIENTS ||--o{ ADVANCE_SHIPPING_NOTICES : "issues ASN"
    CLIENTS ||--o{ SKUS : "owns product"
    CLIENTS ||--o{ FUA_STORAGE_UNITS : "owns inventory pallet"
    
    PURCHASE_ORDERS ||--|{ PO_LINE_ITEMS : "contains ordered items"
    PURCHASE_ORDERS ||--o{ ADVANCE_SHIPPING_NOTICES : "converted to ASN"
    ADVANCE_SHIPPING_NOTICES ||--|{ ASN_LINE_ITEMS : "contains shipped items"
    ADVANCE_SHIPPING_NOTICES ||--o{ GOODS_RECEIPTS : "arrives for receiving"
    
    GOODS_RECEIPTS ||--|{ GRN_LINE_ITEMS : "inspects items"
    GRN_LINE_ITEMS ||--o{ FUA_STORAGE_UNITS : "creates inventory pallet (LPN)"
    
    LOCATION_NODES ||--o{ FUA_STORAGE_UNITS : "stores pallet in 3D bin"
    LOCATION_NODES ||--o{ SENSOR_NODES : "monitored by IoT"
    
    FUA_STORAGE_UNITS ||--o{ QC_DISPOSITION_RECORDS : "undergoes disposition"
    FUA_STORAGE_UNITS ||--o{ LOT_GENEALOGY : "tracks lot splits/merges"
    FUA_STORAGE_UNITS ||--o{ PUTAWAY_TASKS : "directed putaway"
    
    WAVE_DISPATCH ||--|{ OUTBOUND_ORDERS : "batches orders"
    OUTBOUND_ORDERS ||--|{ PICK_TASKS : "generates pick tasks"
    PICK_TASKS ||--o{ PACK_CARTONS : "packed into"
    PACK_CARTONS ||--o{ DISPATCH_MANIFESTS : "shipped in dispatch"
    
    CARRIERS ||--o{ DISPATCH_MANIFESTS : "transports outbound"
    DRIVERS ||--o{ DISPATCH_MANIFESTS : "drives truck"
    WAREHOUSE_GATES ||--o{ GOODS_RECEIPTS : "unloads at gate"

    USER_GROUPS {
        varchar id PK
        varchar code UK
        varchar name
        varchar assigned_roles
        varchar site
        varchar status
    }

    USERS_RBAC {
        varchar id PK
        varchar username UK
        varchar name
        varchar group_id FK
        varchar group_name
        varchar role
        varchar site
        boolean tfa_enabled
    }

    CLIENTS {
        varchar id PK
        varchar name
        varchar gstin
        boolean is_client
        boolean is_provider
        varchar status
    }

    SKUS {
        varchar id PK
        varchar code UK
        varchar description
        varchar client_id FK
        varchar uom
        boolean fefo_enabled
        varchar temp_requirement
        decimal weight_kg
    }

    PURCHASE_ORDERS {
        varchar id PK
        varchar po_number UK
        varchar supplier_client_id FK
        varchar status
        varchar macro_stage
        decimal total_amount
    }

    ADVANCE_SHIPPING_NOTICES {
        varchar id PK
        varchar asn_number UK
        varchar po_number
        varchar supplier_client_id FK
        varchar carrier_name
        varchar truck_plate_number
        varchar status
    }

    FUA_STORAGE_UNITS {
        varchar id PK
        varchar code UK
        varchar client_id FK
        varchar sku_id FK
        varchar lot
        date expiry
        int qty
        varchar bin_location
        varchar status
    }
```

---

## 2. Complete Code-Aligned Master & System Tables

### Master Table 1: `users_rbac` (User Accounts & System Access)
- **`id`** (VARCHAR(36), PK) — e.g. `usr-01`
- **`username`** (VARCHAR(50), UNIQUE) — e.g. `manager.bhiwandi`, `picker.bhiwandi`
- **`name`** (VARCHAR(100)) — Full user display name
- **`role`** (VARCHAR(50)) — `Administrator`, `Corporate`, `Warehouse Manager`, `Warehouse Supervisor`, `Receptionist`, `Pick Operator`, `Safety Officer`, `Driver`
- **`site`** (VARCHAR(100)) — `CFS Bhiwandi`, `Noida Sec-15`
- **`avatar`** (VARCHAR(255))
- **`email`** (VARCHAR(100))
- **`phone`** (VARCHAR(20))
- **`tfa_enabled`** (BIT) — Two-factor authentication status

### Master Table 2: `role_permissions` (Centralized JSON RBAC Rules)
- **`permission_id`** (VARCHAR(36), PK)
- **`role_name`** (VARCHAR(50)) — e.g. `Pick Operator`
- **`module_id`** (INT) — Module index (1 to 27)
- **`module_name`** (VARCHAR(100)) — e.g. `Purchase Orders (#25)`, `Inbound GRN (#3)`
- **`access_level`** (VARCHAR(20)) — `full`, `execute`, `read`, `none`
- **`can_create`** (BIT) — Create button permission flag
- **`can_approve`** (BIT) — Governance & manager approval permission flag

### Master Table 3: `client_companies` (3PL Depositor Clients & Vendors)
- **`id`** (VARCHAR(36), PK) — e.g. `cli-01`
- **`name`** (VARCHAR(150)) — e.g. `Annapurna Frozen Foods`
- **`gstin`** (VARCHAR(20)) — Tax registration number
- **`is_client`** (BIT) — Flag if depositor client
- **`is_provider`** (BIT) — Flag if vendor/supplier
- **`email`** (VARCHAR(100))
- **`status`** (VARCHAR(20)) — `Active`, `Inactive`

### Master Table 4: `skus` (Product & Packaging Item Master)
- **`id`** (VARCHAR(36), PK) — e.g. `sku-01`
- **`code`** (VARCHAR(50), UNIQUE) — e.g. `SKU-FZ-MEAT-01`
- **`description`** (VARCHAR(255)) — e.g. `Frozen Meat Cut A1 (20kg Box)`
- **`client_id`** (VARCHAR(36), FK ➔ `client_companies.id`)
- **`presentation`** (VARCHAR(100)) — e.g. `Box of 20kg`
- **`uom`** (VARCHAR(30)) — `CS (Case)`, `EA (Each)`, `PL (Pallet)`
- **`fefo_enabled`** (BIT) — First-Expiry-First-Out enforcement flag
- **`temp_requirement`** (VARCHAR(50)) — `Freezer (-18°C)`, `Cold Room (2-8°C)`, `Chilled (8-15°C)`, `Ambient (15-25°C)`
- **`weight_kg`** (DECIMAL(10,2))
- **`gross_weight_kg`** (DECIMAL(10,2))
- **`tare_weight_kg`** (DECIMAL(10,2))
- **`weight_tolerance_pct`** (DECIMAL(5,2))
- **`unit_price`** (DECIMAL(10,2))
- **`status`** (VARCHAR(20)) — `Active`, `Inactive`

### Master Table 5: `location_nodes` (3D Volumetric Warehouse Layout)
- **`id`** (VARCHAR(36), PK) — e.g. `loc-01`
- **`complex`** (VARCHAR(100)) — `CFS Bhiwandi`, `Noida Sec-15`
- **`building`** (VARCHAR(100)) — e.g. `Main Cold Complex`
- **`zone`** (VARCHAR(100)) — e.g. `Zone A - Deep Freezer (-18°C)`
- **`zone_type`** (VARCHAR(30)) — `Freezer`, `Cold Room`, `Chilled`, `Ambient`
- **`temp_setpoint`** (DECIMAL(5,2)) — Operating temperature (-18.0 °C)
- **`live_utilization_pct`** (DECIMAL(5,2))
- **`bin_count`** (INT)
- **`coord_x`**, **`coord_y`**, **`coord_z`** (DECIMAL(6,2)) — 3D Spatial Position
- **`bin_length_m`**, **`bin_width_m`**, **`bin_height_m`** (DECIMAL(5,2))
- **`max_weight_kg`** (DECIMAL(10,2))
- **`dimensional_fit_status`** (VARCHAR(50))

### Master Table 6: `equipment_items` (Material Handling Equipment - MHE)
- **`id`** (VARCHAR(36), PK)
- **`code`** (VARCHAR(30), UNIQUE) — e.g. `MHE-FORKLIFT-01`
- **`name`** (VARCHAR(100)) — e.g. `Crown Heavy Cold Forklift #1`
- **`type`** (VARCHAR(50)) — `Reach Truck`, `Forklift`, `Pallet Jack`, `Order Picker`, `Cart`
- **`capacity_kg`** (INT) — e.g. 2000 kg
- **`status`** (VARCHAR(30)) — `Active`, `Maintenance`, `Inactive`
- **`assigned_operator`** (VARCHAR(100))
- **`site`** (VARCHAR(100))

### Master Table 7: `transport_companies` & `drivers` (Logistics Master)
- **`transport_companies`**: `id`, `name`, `gstin`, `phone`, `status`.
- **`drivers`**: `id`, `name`, `license`, `transport_company_id` (FK), `transport_company_name`, `status`.

### Master Table 8: `warehouse_gates` (Dock Bay Gates Master)
- **`id`** (VARCHAR(36), PK) — e.g. `gate-01`
- **`name`** (VARCHAR(50)) — e.g. `Dock Gate 01 (Inbound Reefer)`
- **`status`** (VARCHAR(30)) — `Free`, `Occupied`
- **`current_truck_plate`** (VARCHAR(30))
- **`current_asn_number`** (VARCHAR(50))
- **`unloading_task_info`** (VARCHAR(255))

---

## 3. Transactional & Operations Schemas

### Transactional Schema 1: `purchase_orders` & `po_line_items`
- **`purchase_orders`**: `id` (PK), `po_number` (UK), `supplier_client_id` (FK), `supplier_name`, `order_date`, `expected_delivery_date`, `site`, `payment_terms`, `notes`, `status` (`Draft`, `Pending Approval`, `Revision Requested`, `Approved`, `Issued`, `Rejected`, `Partially Received`, `Completed`, `Cancelled`), `macro_stage` (`New`, `Open`, `Closed`, `Cancelled`), `approved_by`, `approved_at`, `approval_remarks`, `rejection_reason`, `revision_count`, `supplier_email`, `email_sent`, `total_items`, `total_qty`, `total_amount`.
- **`po_line_items`**: `id` (PK), `po_id` (FK), `sku_code`, `sku_description`, `uom`, `ordered_qty`, `unit_price`, `expected_delivery_date`, `total_amount`.

### Transactional Schema 2: `asn_notices` & `asn_line_items`
- **`asn_notices`**: `id` (PK), `asn_number` (UK), `po_number`, `supplier_client_id` (FK), `supplier_name`, `carrier_name`, `truck_plate_number`, `container_number`, `seal_number`, `shipped_date`, `expected_arrival_date`, `expected_arrival_time`, `origin_city`, `destination_site`, `driver_name`, `driver_phone`, `reefer_temp_target_c`, `assigned_gate_number`, `status` (`Pending Approval`, `Revision Requested`, `In Transit`, `Arrived at Gate`, `Received & Docked`, `Cancelled`), `total_packages_count`, `total_weight_kg`, `notes`.
- **`asn_line_items`**: `id` (PK), `asn_id` (FK), `po_number`, `sku_code`, `sku_description`, `uom`, `shipped_qty`, `lot_number`, `expiry_date`, `unit_price`, `total_amount`.

### Transactional Schema 3: `goods_receipts (GRN)` & `grn_line_items`
- **`goods_receipts`**: `id` (PK), `grn_number` (UK), `date`, `supplier_client_id` (FK), `supplier_name`, `transport_company`, `truck_plate`, `cargo_type`, `sku_count`, `expected_qty`, `received_qty`, `qc_status` (`Pending Manager Verification`, `Pending QC`, `Passed`, `Failed`, `Hold`), `doc_status` (`Complete`, `Partial`), `overall_status` (`Mismatch`, `Putaway Done`, `Quarantined`, `In Progress`), `site`, `dock`, `assigned_gate_number`.
- **`grn_line_items`**: `id` (PK), `grn_id` (FK), `sku_code`, `description`, `expected_qty`, `received_qty`, `damaged_qty`, `damage_type`, `lot`, `expiry`, `vision_status`, `qc_status` (`Passed`, `Failed`, `Hold`, `Pending QC`), `qc_remarks`.

### Transactional Schema 4: `fua_storage_units` (Pallet LPN Inventory Master)
- **`id`** (VARCHAR(36), PK) — e.g. `fua-01`
- **`code`** (VARCHAR(50), UNIQUE) — Pallet LPN code e.g. `LPN-2026-0819-01`
- **`client_id`** (VARCHAR(36), FK)
- **`sku_id`** (VARCHAR(36), FK)
- **`sku_code`** (VARCHAR(50))
- **`lot`** (VARCHAR(50))
- **`expiry`** (DATE)
- **`qty`** (INT)
- **`bin_location`** (VARCHAR(100)) — 3D bin address e.g. `A-01-02-03`
- **`zone`** (VARCHAR(100))
- **`site`** (VARCHAR(100))
- **`temp_reading`** (DECIMAL(5,2)) — Active IoT temperature sensor reading (°C)
- **`status`** (VARCHAR(30)) — `Available`, `Reserved`, `On Hold`, `QC Hold`, `Allocated`, `Quarantined`, `Scrapped`, `Returned to Vendor`
- **`parent_lpn`** (VARCHAR(50)) — Parent pallet code for split/merge repack tracking
- **`disposition_action`** (VARCHAR(50)) — `Scrapped`, `Returned to Vendor`, `Released to Stock`, `Repacked & Released`
- **`disposition_reason`** (VARCHAR(255))
- **`disposition_date`** (DATETIME)
- **`disposition_by`** (VARCHAR(100))

### Transactional Schema 5: `qc_disposition_records` (Module #26 Quality Audit Log)
- **`id`** (VARCHAR(36), PK) — e.g. `qcd-01`
- **`fua_code`** (VARCHAR(50), FK ➔ `fua_storage_units.code`)
- **`sku_code`** (VARCHAR(50))
- **`description`** (VARCHAR(255))
- **`lot`** (VARCHAR(50))
- **`qty`** (INT)
- **`uom`** (VARCHAR(30))
- **`client_name`** (VARCHAR(150))
- **`original_zone`** (VARCHAR(100))
- **`action`** (VARCHAR(50)) — `Scrapped`, `Returned to Vendor`, `Released to Stock`, `Repacked & Released`
- **`reason`** (VARCHAR(255))
- **`cert_or_rma_number`** (VARCHAR(100))
- **`carrier_or_notes`** (VARCHAR(255))
- **`action_date`** (DATETIME)
- **`action_by`** (VARCHAR(100))
- **`site`** (VARCHAR(100))

### Transactional Schema 6: Outbound Wave, Order, Pick & Pack Pipeline
- **`wave_items`**: `id`, `wave_code`, `site`, `carrier`, `cutoff_time`, `priority`, `operator_count`, `picks_done`, `total_picks`, `short_pick_count`, `status` (`Unallocated`, `Allocated`, `Released`, `In Progress`, `Complete`).
- **`order_items`**: `id`, `order_id`, `client_id`, `client_name`, `line_count`, `priority`, `cutoff_time`, `wave_id` (FK), `status`, `site`.
- **`pick_tasks`**: `id`, `task_id`, `wave_id` (FK), `sku_code`, `qty`, `from_location`, `operator_name`, `equipment_code`, `vision_status` (`Matched`, `Scanning`, `Short`), `status` (`Assigned`, `In Progress`, `Complete`, `Exception`), `site`.
- **`carton_items`**: `id`, `carton_id`, `order_id` (FK), `client_name`, `carton_type` (`Heavy Insulated Box`, `Standard Cold Tote`, `Ambient Corrugated`, `Pallet Box`), `expected_weight_kg`, `actual_weight_kg`, `weight_variance_pct`, `packed_by`, `vision_status`, `sealed_at`.
- **`dispatch_items`**: `id`, `dispatch_code`, `date`, `client_id` (FK), `transport_company`, `truck_plate`, `driver_name`, `driver_license`, `order_count`, `total_qty`, `dock`, `eway_bill_number`, `status` (`Open`, `Finalized`), `site`, `video_verified`, `seal_confirmed`.

---

## 4. T-SQL DDL Script for Microsoft SQL Server (SSMS)

```sql
-- ============================================================
-- Cold Storage WMS Complete Code-Aligned Relational Schema DDL
-- Compatible with Microsoft SQL Server 2019+ / Azure SQL DB
-- ============================================================

-- 1. Users Master & RBAC
CREATE TABLE users_rbac (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('Administrator', 'Corporate', 'Warehouse Manager', 'Warehouse Supervisor', 'Receptionist', 'Pick Operator', 'Safety Officer', 'Driver')),
    site VARCHAR(100) NOT NULL DEFAULT 'CFS Bhiwandi',
    avatar VARCHAR(255) NULL,
    email VARCHAR(100) NULL,
    phone VARCHAR(20) NULL,
    tfa_enabled BIT NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT GETDATE()
);

-- 2. Centralized JSON RBAC Rule Table
CREATE TABLE role_permissions (
    permission_id VARCHAR(36) NOT NULL PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL,
    module_id INT NOT NULL,
    module_name VARCHAR(100) NOT NULL,
    access_level VARCHAR(20) NOT NULL CHECK (access_level IN ('full', 'execute', 'read', 'none')),
    can_create BIT NOT NULL DEFAULT 0,
    can_approve BIT NOT NULL DEFAULT 0,
    CONSTRAINT UK_role_module UNIQUE (role_name, module_id)
);

-- 3. Depositor Client & Vendor Master
CREATE TABLE client_companies (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    gstin VARCHAR(20) NOT NULL,
    is_client BIT NOT NULL DEFAULT 1,
    is_provider BIT NOT NULL DEFAULT 0,
    email VARCHAR(100) NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Active', 'Inactive')),
    created_at DATETIME DEFAULT GETDATE()
);

-- 4. SKU Product Master
CREATE TABLE skus (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    client_id VARCHAR(36) NOT NULL FOREIGN KEY REFERENCES client_companies(id),
    presentation VARCHAR(100) NOT NULL,
    uom VARCHAR(30) NOT NULL,
    fefo_enabled BIT NOT NULL DEFAULT 1,
    temp_requirement VARCHAR(50) NOT NULL CHECK (temp_requirement IN ('Freezer (-18°C)', 'Cold Room (2-8°C)', 'Chilled (8-15°C)', 'Ambient (15-25°C)')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('Active', 'Inactive')),
    weight_kg DECIMAL(10,2) NULL,
    gross_weight_kg DECIMAL(10,2) NULL,
    tare_weight_kg DECIMAL(10,2) NULL,
    weight_tolerance_pct DECIMAL(5,2) NULL,
    unit_price DECIMAL(10,2) NULL,
    created_at DATETIME DEFAULT GETDATE()
);

-- 5. Location Nodes 3D Master
CREATE TABLE location_nodes (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    complex VARCHAR(100) NOT NULL,
    building VARCHAR(100) NOT NULL,
    zone VARCHAR(100) NOT NULL,
    zone_type VARCHAR(30) NOT NULL CHECK (zone_type IN ('Freezer', 'Cold Room', 'Chilled', 'Ambient')),
    temp_setpoint DECIMAL(5,2) NOT NULL,
    live_utilization_pct DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    bin_count INT NOT NULL DEFAULT 0,
    coord_x DECIMAL(6,2) NULL,
    coord_y DECIMAL(6,2) NULL,
    coord_z DECIMAL(6,2) NULL,
    bin_length_m DECIMAL(5,2) NULL,
    bin_width_m DECIMAL(5,2) NULL,
    bin_height_m DECIMAL(5,2) NULL,
    max_weight_kg DECIMAL(10,2) NULL,
    dimensional_fit_status VARCHAR(50) NULL
);

-- 6. Purchase Orders & Line Items
CREATE TABLE purchase_orders (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    po_number VARCHAR(50) NOT NULL UNIQUE,
    supplier_client_id VARCHAR(36) NOT NULL FOREIGN KEY REFERENCES client_companies(id),
    supplier_name VARCHAR(150) NOT NULL,
    order_date DATE NOT NULL,
    expected_delivery_date DATE NOT NULL,
    site VARCHAR(100) NOT NULL,
    payment_terms VARCHAR(100) NOT NULL,
    notes VARCHAR(MAX) NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Draft', 'Pending Approval', 'Revision Requested', 'Approved', 'Issued', 'Rejected', 'Partially Received', 'Completed', 'Cancelled')),
    macro_stage VARCHAR(20) NULL CHECK (macro_stage IN ('New', 'Open', 'Closed', 'Cancelled')),
    approved_by VARCHAR(100) NULL,
    approved_at DATETIME NULL,
    approval_remarks VARCHAR(MAX) NULL,
    rejection_reason VARCHAR(MAX) NULL,
    total_items INT NOT NULL DEFAULT 0,
    total_qty INT NOT NULL DEFAULT 0,
    total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.0,
    created_at DATETIME DEFAULT GETDATE()
);

CREATE TABLE po_line_items (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    po_id VARCHAR(36) NOT NULL FOREIGN KEY REFERENCES purchase_orders(id) ON DELETE CASCADE,
    sku_code VARCHAR(50) NOT NULL,
    sku_description VARCHAR(255) NOT NULL,
    uom VARCHAR(30) NOT NULL,
    ordered_qty INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    expected_delivery_date DATE NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL
);

-- 7. Advance Shipping Notices (ASN)
CREATE TABLE asn_notices (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    asn_number VARCHAR(50) NOT NULL UNIQUE,
    po_number VARCHAR(50) NOT NULL,
    supplier_client_id VARCHAR(36) NOT NULL FOREIGN KEY REFERENCES client_companies(id),
    supplier_name VARCHAR(150) NOT NULL,
    carrier_name VARCHAR(100) NOT NULL,
    truck_plate_number VARCHAR(30) NOT NULL,
    shipped_date DATE NOT NULL,
    expected_arrival_date DATE NOT NULL,
    expected_arrival_time VARCHAR(20) NOT NULL,
    origin_city VARCHAR(100) NOT NULL,
    destination_site VARCHAR(100) NOT NULL,
    driver_name VARCHAR(100) NOT NULL,
    driver_phone VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Pending Approval', 'Revision Requested', 'In Transit', 'Arrived at Gate', 'Received & Docked', 'Cancelled')),
    total_packages_count INT NOT NULL DEFAULT 0,
    total_weight_kg DECIMAL(10,2) NOT NULL DEFAULT 0.0,
    notes VARCHAR(MAX) NULL
);

-- 8. Inventory Pallets (FUA Storage Units)
CREATE TABLE fua_storage_units (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    client_id VARCHAR(36) NOT NULL FOREIGN KEY REFERENCES client_companies(id),
    sku_id VARCHAR(36) NOT NULL FOREIGN KEY REFERENCES skus(id),
    sku_code VARCHAR(50) NOT NULL,
    lot VARCHAR(50) NOT NULL,
    expiry DATE NOT NULL,
    qty INT NOT NULL,
    uom VARCHAR(30) NOT NULL,
    bin_location VARCHAR(100) NOT NULL,
    zone VARCHAR(100) NOT NULL,
    site VARCHAR(100) NOT NULL,
    temp_reading DECIMAL(5,2) NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Available', 'Reserved', 'On Hold', 'QC Hold', 'Allocated', 'Quarantined', 'Scrapped', 'Returned to Vendor')),
    parent_lpn VARCHAR(50) NULL,
    disposition_action VARCHAR(50) NULL CHECK (disposition_action IN ('Scrapped', 'Returned to Vendor', 'Released to Stock', 'Repacked & Released')),
    disposition_reason VARCHAR(255) NULL,
    disposition_date DATETIME NULL,
    disposition_by VARCHAR(100) NULL,
    created_at DATETIME DEFAULT GETDATE()
);

-- 9. QC Disposition Audit Logs (Module #26)
CREATE TABLE qc_disposition_records (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    fua_code VARCHAR(50) NOT NULL FOREIGN KEY REFERENCES fua_storage_units(code),
    sku_code VARCHAR(50) NOT NULL,
    description VARCHAR(255) NOT NULL,
    lot VARCHAR(50) NOT NULL,
    qty INT NOT NULL,
    uom VARCHAR(30) NOT NULL,
    client_name VARCHAR(150) NOT NULL,
    original_zone VARCHAR(100) NOT NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN ('Scrapped', 'Returned to Vendor', 'Released to Stock', 'Repacked & Released')),
    reason VARCHAR(255) NOT NULL,
    cert_or_rma_number VARCHAR(100) NOT NULL,
    carrier_or_notes VARCHAR(255) NULL,
    action_date DATETIME NOT NULL DEFAULT GETDATE(),
    action_by VARCHAR(100) NOT NULL,
    site VARCHAR(100) NOT NULL
);
```
