-- ===============================================================================
-- COLD STORAGE WMS: COMPLETE DATABASE CREATION & SCHEMA DDL SCRIPT FOR SQL SERVER
-- Database Name: ColdStorageWMS
-- Includes: Database Creation, 8 Master Tables, 6 Transactional Tables,
--           Foreign Key Constraints, Indexes, and Initial Seed Data
-- Target RDBMS: Microsoft SQL Server (SSMS)
-- ===============================================================================

USE master;
GO

-- 1. Create Database if it does not exist
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'ColdStorageWMS')
BEGIN
    CREATE DATABASE ColdStorageWMS;
    PRINT 'Database ColdStorageWMS created successfully.';
END
GO

USE ColdStorageWMS;
GO

-- ===============================================================================
-- MASTER TABLES (8 ENTITIES)
-- ===============================================================================

-- 1. Users Master Table (Role-Based Access Control)
IF OBJECT_ID('dbo.users', 'U') IS NOT NULL DROP TABLE dbo.users;
CREATE TABLE dbo.users (
    user_id VARCHAR(36) NOT NULL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('Warehouse Manager', 'QC Safety Officer', 'Receiving Clerk', 'Forklift Operator', 'System Admin')),
    assigned_site VARCHAR(100) NOT NULL DEFAULT 'All Sites',
    is_active BIT NOT NULL DEFAULT 1,
    last_login_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 2. Clients Master Table (3PL Depositor Accounts)
IF OBJECT_ID('dbo.clients', 'U') IS NOT NULL DROP TABLE dbo.clients;
CREATE TABLE dbo.clients (
    client_id VARCHAR(36) NOT NULL PRIMARY KEY,
    client_code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    contact_email VARCHAR(100) NULL,
    contact_phone VARCHAR(20) NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 3. Suppliers Master Table (Vendors)
IF OBJECT_ID('dbo.suppliers', 'U') IS NOT NULL DROP TABLE dbo.suppliers;
CREATE TABLE dbo.suppliers (
    supplier_id VARCHAR(36) NOT NULL PRIMARY KEY,
    supplier_code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    contact_email VARCHAR(100) NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 4. Carriers Master Table (Transporters & Reefer Fleet)
IF OBJECT_ID('dbo.carriers', 'U') IS NOT NULL DROP TABLE dbo.carriers;
CREATE TABLE dbo.carriers (
    carrier_id VARCHAR(36) NOT NULL PRIMARY KEY,
    carrier_code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    fleet_type VARCHAR(50) NOT NULL,
    contact_phone VARCHAR(20) NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 5. Equipments Master Table (Material Handling Equipment - MHE)
IF OBJECT_ID('dbo.equipments', 'U') IS NOT NULL DROP TABLE dbo.equipments;
CREATE TABLE dbo.equipments (
    equipment_id VARCHAR(36) NOT NULL PRIMARY KEY,
    equipment_code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    equipment_type VARCHAR(50) NOT NULL,
    operating_temp_min DECIMAL(5,2) NOT NULL DEFAULT -25.00,
    operating_temp_max DECIMAL(5,2) NOT NULL DEFAULT 45.00,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Available', 'In Use', 'Charging', 'Maintenance')),
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 6. Dock Doors Master Table (Loading & Unloading Bays)
IF OBJECT_ID('dbo.dock_doors', 'U') IS NOT NULL DROP TABLE dbo.dock_doors;
CREATE TABLE dbo.dock_doors (
    dock_id VARCHAR(36) NOT NULL PRIMARY KEY,
    dock_number VARCHAR(30) NOT NULL UNIQUE,
    site_complex VARCHAR(100) NOT NULL,
    dock_type VARCHAR(30) NOT NULL CHECK (dock_type IN ('Inbound Reefer', 'Outbound Express', 'Cross-Dock')),
    temperature_seal BIT NOT NULL DEFAULT 1,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Available', 'Occupied', 'Reserved', 'Maintenance')),
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 7. SKUs Master Table (Item Catalog & Temp Rules)
IF OBJECT_ID('dbo.skus', 'U') IS NOT NULL DROP TABLE dbo.skus;
CREATE TABLE dbo.skus (
    sku_id VARCHAR(36) NOT NULL PRIMARY KEY,
    sku_code VARCHAR(30) NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    uom VARCHAR(20) NOT NULL,
    target_temp_setpoint DECIMAL(5,2) NOT NULL,
    temp_class VARCHAR(30) NOT NULL CHECK (temp_class IN ('Freezer', 'Cold Room', 'Chilled', 'Ambient')),
    fefo_enabled BIT NOT NULL DEFAULT 1,
    length_m DECIMAL(5,2) NULL,
    width_m DECIMAL(5,2) NULL,
    height_m DECIMAL(5,2) NULL,
    weight_kg DECIMAL(7,2) NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 8. Location Nodes Master Table (3-Tier Spatial & 3D Bins)
IF OBJECT_ID('dbo.location_nodes', 'U') IS NOT NULL DROP TABLE dbo.location_nodes;
CREATE TABLE dbo.location_nodes (
    location_id VARCHAR(36) NOT NULL PRIMARY KEY,
    complex VARCHAR(100) NOT NULL,
    building VARCHAR(100) NOT NULL,
    zone_name VARCHAR(100) NOT NULL,
    zone_type VARCHAR(30) NOT NULL CHECK (zone_type IN ('Freezer', 'Cold Room', 'Chilled', 'Ambient')),
    target_temp_setpoint DECIMAL(5,2) NOT NULL,
    bin_count INT NOT NULL DEFAULT 0,
    coord_x DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    coord_y DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    coord_z DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    bin_length_m DECIMAL(5,2) NOT NULL DEFAULT 1.2,
    bin_width_m DECIMAL(5,2) NOT NULL DEFAULT 1.2,
    bin_height_m DECIMAL(5,2) NOT NULL DEFAULT 1.8,
    max_weight_kg DECIMAL(8,2) NOT NULL DEFAULT 1500.0,
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- ===============================================================================
-- TRANSACTIONAL TABLES (6 ENTITIES)
-- ===============================================================================

-- 9. Purchase Orders Header Table
IF OBJECT_ID('dbo.purchase_orders', 'U') IS NOT NULL DROP TABLE dbo.purchase_orders;
CREATE TABLE dbo.purchase_orders (
    po_id VARCHAR(36) NOT NULL PRIMARY KEY,
    po_number VARCHAR(50) NOT NULL UNIQUE,
    supplier_id VARCHAR(36) NOT NULL CONSTRAINT FK_po_supplier REFERENCES dbo.suppliers(supplier_id),
    client_id VARCHAR(36) NOT NULL CONSTRAINT FK_po_client REFERENCES dbo.clients(client_id),
    order_date DATETIME NOT NULL,
    expected_delivery_date DATETIME NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Draft', 'Approved', 'In Transit', 'Received', 'Closed')),
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 10. Purchase Order Line Items Table
IF OBJECT_ID('dbo.po_line_items', 'U') IS NOT NULL DROP TABLE dbo.po_line_items;
CREATE TABLE dbo.po_line_items (
    po_line_id VARCHAR(36) NOT NULL PRIMARY KEY,
    po_id VARCHAR(36) NOT NULL CONSTRAINT FK_poitem_po REFERENCES dbo.purchase_orders(po_id) ON DELETE CASCADE,
    sku_id VARCHAR(36) NOT NULL CONSTRAINT FK_poitem_sku REFERENCES dbo.skus(sku_id),
    ordered_qty INT NOT NULL,
    received_qty INT NOT NULL DEFAULT 0,
    unit_price DECIMAL(10,2) NULL
);
GO

-- 11. Goods Receipts (GRN) Header Table
IF OBJECT_ID('dbo.goods_receipts', 'U') IS NOT NULL DROP TABLE dbo.goods_receipts;
CREATE TABLE dbo.goods_receipts (
    grn_id VARCHAR(36) NOT NULL PRIMARY KEY,
    grn_number VARCHAR(50) NOT NULL UNIQUE,
    po_id VARCHAR(36) NULL CONSTRAINT FK_grn_po REFERENCES dbo.purchase_orders(po_id),
    carrier_id VARCHAR(36) NULL CONSTRAINT FK_grn_carrier REFERENCES dbo.carriers(carrier_id),
    dock_id VARCHAR(36) NULL CONSTRAINT FK_grn_dock REFERENCES dbo.dock_doors(dock_id),
    receiving_dock VARCHAR(50) NOT NULL,
    reefer_truck_number VARCHAR(30) NOT NULL,
    truck_temp_reading DECIMAL(5,2) NOT NULL,
    received_date DATETIME NOT NULL DEFAULT GETDATE(),
    received_by_user_id VARCHAR(36) NOT NULL CONSTRAINT FK_grn_user REFERENCES dbo.users(user_id),
    overall_status VARCHAR(30) NOT NULL CHECK (overall_status IN ('Pending QC', 'Inspected', 'Completed'))
);
GO

-- 12. GRN Line Items Table
IF OBJECT_ID('dbo.grn_line_items', 'U') IS NOT NULL DROP TABLE dbo.grn_line_items;
CREATE TABLE dbo.grn_line_items (
    grn_line_id VARCHAR(36) NOT NULL PRIMARY KEY,
    grn_id VARCHAR(36) NOT NULL CONSTRAINT FK_grnitem_grn REFERENCES dbo.goods_receipts(grn_id) ON DELETE CASCADE,
    sku_id VARCHAR(36) NOT NULL CONSTRAINT FK_grnitem_sku REFERENCES dbo.skus(sku_id),
    lot_number VARCHAR(50) NOT NULL,
    expiry_date DATE NOT NULL,
    received_qty INT NOT NULL,
    passed_qty INT NOT NULL DEFAULT 0,
    hold_qty INT NOT NULL DEFAULT 0,
    failed_qty INT NOT NULL DEFAULT 0,
    qc_status VARCHAR(30) NOT NULL CHECK (qc_status IN ('Pending', 'Passed', 'Hold', 'Failed')),
    qc_inspected_by_user_id VARCHAR(36) NULL CONSTRAINT FK_grnitem_user REFERENCES dbo.users(user_id),
    qc_inspected_at DATETIME NULL
);
GO

-- 13. FUA Storage Units Table (Pallet LPNs)
IF OBJECT_ID('dbo.fua_storage_units', 'U') IS NOT NULL DROP TABLE dbo.fua_storage_units;
CREATE TABLE dbo.fua_storage_units (
    fua_id VARCHAR(36) NOT NULL PRIMARY KEY,
    pallet_lpn_code VARCHAR(50) NOT NULL UNIQUE,
    grn_line_id VARCHAR(36) NULL CONSTRAINT FK_fua_grnitem REFERENCES dbo.grn_line_items(grn_line_id),
    client_id VARCHAR(36) NOT NULL CONSTRAINT FK_fua_client REFERENCES dbo.clients(client_id),
    sku_id VARCHAR(36) NOT NULL CONSTRAINT FK_fua_sku REFERENCES dbo.skus(sku_id),
    location_id VARCHAR(36) NOT NULL CONSTRAINT FK_fua_location REFERENCES dbo.location_nodes(location_id),
    assigned_equipment_id VARCHAR(36) NULL CONSTRAINT FK_fua_equipment REFERENCES dbo.equipments(equipment_id),
    bin_address VARCHAR(100) NOT NULL,
    lot_number VARCHAR(50) NOT NULL,
    expiry_date DATE NOT NULL,
    qty_stored INT NOT NULL,
    temp_reading DECIMAL(5,2) NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Available', 'Reserved', 'On Hold', 'QC Hold', 'Allocated', 'Quarantined', 'Scrapped', 'Returned to Vendor')),
    created_at DATETIME NOT NULL DEFAULT GETDATE()
);
GO

-- 14. QC Disposition Records Table (Module 26 Audit Log)
IF OBJECT_ID('dbo.qc_disposition_records', 'U') IS NOT NULL DROP TABLE dbo.qc_disposition_records;
CREATE TABLE dbo.qc_disposition_records (
    disposition_id VARCHAR(36) NOT NULL PRIMARY KEY,
    fua_id VARCHAR(36) NOT NULL CONSTRAINT FK_disp_fua REFERENCES dbo.fua_storage_units(fua_id),
    disposition_action VARCHAR(30) NOT NULL CHECK (disposition_action IN ('Scrapped', 'Returned to Vendor', 'Released to Stock')),
    reason VARCHAR(255) NOT NULL,
    cert_or_rma_number VARCHAR(100) NULL,
    carrier_transporter VARCHAR(100) NULL,
    disposition_date DATETIME NOT NULL DEFAULT GETDATE(),
    disposition_by_user_id VARCHAR(36) NOT NULL CONSTRAINT FK_disp_user REFERENCES dbo.users(user_id)
);
GO

-- ===============================================================================
-- INDEXES FOR HIGH-PERFORMANCE QUERYING
-- ===============================================================================
CREATE INDEX IX_users_username ON dbo.users(username);
CREATE INDEX IX_po_supplier ON dbo.purchase_orders(supplier_id);
CREATE INDEX IX_po_client ON dbo.purchase_orders(client_id);
CREATE INDEX IX_grn_po ON dbo.goods_receipts(po_id);
CREATE INDEX IX_fua_location ON dbo.fua_storage_units(location_id);
CREATE INDEX IX_fua_sku_expiry ON dbo.fua_storage_units(sku_id, expiry_date);
CREATE INDEX IX_fua_status ON dbo.fua_storage_units(status);
GO

-- ===============================================================================
-- SEED SAMPLE DATA (BASED ON SYSTEM INITIAL SEED DATA)
-- ===============================================================================

-- Insert Default Admin & Operator Users
INSERT INTO dbo.users (user_id, username, full_name, email, password_hash, role, assigned_site) VALUES
('usr-01', 'admin.mgr', 'Rohit Sharma (Warehouse Mgr)', 'rohit@coldstorage.com', '$2a$12$eImiTXuWVxfM37uY4JANjO...hash', 'Warehouse Manager', 'All Sites'),
('usr-02', 'qc.officer1', 'Dr. Alok Verma (QC Lead)', 'alok@coldstorage.com', '$2a$12$eImiTXuWVxfM37uY4JANjO...hash', 'QC Safety Officer', 'CFS Bhiwandi'),
('usr-03', 'dock.clerk1', 'Suresh Kumar (Dock Clerk)', 'suresh@coldstorage.com', '$2a$12$eImiTXuWVxfM37uY4JANjO...hash', 'Receiving Clerk', 'CFS Bhiwandi');

-- Insert Clients
INSERT INTO dbo.clients (client_id, client_code, name, contact_email, contact_phone) VALUES
('cli-01', 'CLI-ANNAPURNA', 'Annapurna Frozen Foods', 'supply@annapurnafoods.com', '+91 98200 11223'),
('cli-02', 'CLI-CARGO', 'Cargo Industries Ltd', 'ops@cargoind.com', '+91 98211 44556'),
('cli-04', 'CLI-FRESHFARM', 'FreshFarm Organics', 'info@freshfarm.org', '+91 98333 77889');

-- Insert Suppliers
INSERT INTO dbo.suppliers (supplier_id, supplier_code, name, contact_email) VALUES
('sup-01', 'SUPP-AMUL', 'Amul Dairy India Pvt Ltd', 'orders@amul.coop'),
('sup-02', 'SUPP-MOTHERDAIRY', 'Mother Dairy Fruit & Vegetable', 'sales@motherdairy.com');

-- Insert Carriers
INSERT INTO dbo.carriers (carrier_id, carrier_code, name, fleet_type, contact_phone) VALUES
('car-01', 'CARRIER-BLUEDART', 'BlueDart Cold Chain Logistics', 'Reefer Truck 32ft', '+91 22 6600 1122'),
('car-02', 'CARRIER-SNOWMAN', 'Snowman Logistics Freight', 'Insulated Reefer Van', '+91 22 4433 9900');

-- Insert Equipments (MHE)
INSERT INTO dbo.equipments (equipment_id, equipment_code, name, equipment_type, operating_temp_min, operating_temp_max, status) VALUES
('mhe-01', 'MHE-FORKLIFT-01', 'Crown Cold Store Heavy Forklift #1', 'Forklift', -25.0, 45.0, 'Available'),
('mhe-02', 'MHE-REACHTRUCK-02', 'Toyota High Reach Truck #2', 'Reach Truck', -20.0, 40.0, 'Available');

-- Insert Dock Doors
INSERT INTO dbo.dock_doors (dock_id, dock_number, site_complex, dock_type, temperature_seal, status) VALUES
('dock-01', 'Dock Bay 01', 'CFS Bhiwandi', 'Inbound Reefer', 1, 'Available'),
('dock-02', 'Dock Bay 02', 'CFS Bhiwandi', 'Inbound Reefer', 1, 'Occupied');

-- Insert SKUs
INSERT INTO dbo.skus (sku_id, sku_code, description, category, uom, target_temp_setpoint, temp_class, fefo_enabled, length_m, width_m, height_m, weight_kg) VALUES
('sku-01', 'SKU-FZ-MEAT-01', 'Frozen Pork & Meat Cut A1', 'Frozen Meat', 'Boxes', -22.0, 'Freezer', 1, 1.2, 1.2, 1.8, 1500.0),
('sku-02', 'SKU-IC-VAN-5L', 'Vanilla Ice Cream Tub 5L', 'Dairy & Ice Cream', 'Cartons', -20.0, 'Freezer', 1, 1.2, 1.2, 1.8, 1500.0),
('sku-03', 'SKU-DY-MILK-200M', 'Pastuerized Milk Pack 200ml', 'Dairy Fresh', 'Crates', 4.0, 'Cold Room', 1, 1.2, 1.2, 1.6, 1200.0),
('sku-04', 'SKU-AM-BEANS-1K', 'Canned Beans 1kg Preserved', 'Ambient Processed', 'Cases', 22.0, 'Ambient', 0, 1.0, 1.0, 1.2, 800.0);

-- Insert Location Nodes (3-Tier & 3D Volumetric Bins)
INSERT INTO dbo.location_nodes (location_id, complex, building, zone_name, zone_type, target_temp_setpoint, bin_count, coord_x, coord_y, coord_z, bin_length_m, bin_width_m, bin_height_m, max_weight_kg) VALUES
('loc-01', 'CFS Bhiwandi', 'Pegasus Building Block A', 'Blast A1', 'Freezer', -22.0, 48, 12.5, 5.0, 2.1, 1.2, 1.2, 1.8, 1500.0),
('loc-02', 'CFS Bhiwandi', 'Pegasus Building Block A', 'Cold A2', 'Cold Room', 4.0, 60, 25.0, 10.0, 1.5, 1.2, 1.2, 1.6, 1200.0),
('loc-03', 'CFS Bhiwandi', 'Pegasus Building Block B', 'Chill B1', 'Chilled', 10.0, 36, 38.2, 14.5, 3.0, 1.5, 1.5, 2.2, 2000.0),
('loc-04', 'CFS Bhiwandi', 'Pegasus Building Block B', 'Ambient C', 'Ambient', 22.0, 120, 50.0, 20.0, 1.0, 1.0, 1.0, 1.2, 800.0),
('loc-07', 'CFS Bhiwandi', 'Pegasus Building Isolation Wing', 'QC Hold Zone H-01', 'Cold Room', 4.0, 15, 5.0, 2.0, 1.0, 1.2, 1.2, 1.8, 1500.0),
('loc-08', 'CFS Bhiwandi', 'Pegasus Building Isolation Wing', 'Quarantine QZ-01-A', 'Freezer', -18.0, 10, 2.0, 2.0, 1.0, 1.2, 1.2, 1.8, 1500.0);

PRINT 'ColdStorageWMS Database & Schema Creation Script Completed Successfully!';
GO
