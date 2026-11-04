# WMS Database Dump & Testing Environment Setup

This directory contains full database backups, SQL seed scripts, automated restore scripts, and JSON data fixtures to quickly spin up an isolated **Testing Environment** (`WmsDb_Test`).

---

## 📁 Package Contents

| File / Folder | Type | Description |
| :--- | :---: | :--- |
| **`WmsDb_backup.bak`** | Binary (.bak) | **Full Native SQL Server Database Backup** (25.09 MB). Contains all 91 tables, indexes, constraints, views, and data. |
| **`restore_wmsdb_test.ps1`** | PowerShell | **Automated 1-Click Restore Script**. Drops old `WmsDb_Test` if present, relocates data/log files to SQL Server defaults, and restores the `.bak`. |
| **`restore_wmsdb_test.sql`** | T-SQL | Standard T-SQL restore script to run inside SQL Server Management Studio (SSMS) or Azure Data Studio. |
| **`WmsDb_seed_data.sql`** | SQL Script | **Portable SQL Insert Script** (600 KB). Inserts all 713 records across 64 populated tables with `IDENTITY_INSERT` handling and constraint checks. |
| **`json_data/`** | Directory | **64 Table JSON Fixtures** (`Orders.json`, `Waves.json`, `PickTasks.json`, `PutawayTasks.json`, etc.) for unit tests or mock APIs. |

---

## ⚡ Option 1: 1-Click PowerShell Restore (Recommended)

Run the automated restore script in PowerShell:

```powershell
cd C:\study\wms-angular\db_dump
.\restore_wmsdb_test.ps1
```

To restore under a custom database name (e.g., `WmsDb_Staging`):

```powershell
.\restore_wmsdb_test.ps1 -TargetDb "WmsDb_Staging"
```

**Result:** A brand new, fully populated database `[WmsDb_Test]` is ready within 5 seconds.

---

## 🛠️ Option 2: Restore via SSMS or Azure Data Studio

Open and execute [`restore_wmsdb_test.sql`](file:///C:/study/wms-angular/db_dump/restore_wmsdb_test.sql):

```sql
USE [master];
GO

RESTORE DATABASE [WmsDb_Test]
FROM DISK = N'C:\study\wms-angular\db_dump\WmsDb_backup.bak'
WITH 
    MOVE N'WmsDb' TO N'C:\Program Files\Microsoft SQL Server\MSSQL17.MSSQLSERVER\MSSQL\DATA\WmsDb_Test.mdf',
    MOVE N'WmsDb_log' TO N'C:\Program Files\Microsoft SQL Server\MSSQL17.MSSQLSERVER\MSSQL\DATA\WmsDb_Test_log.ldf',
    REPLACE,
    RECOVERY,
    STATS = 10;
GO
```

---

## 📜 Option 3: Seed Script (`WmsDb_seed_data.sql`)

If you are using Docker, Linux SQL Server, or want to populate an empty database after running EF Core migrations:

```powershell
# Point to your existing empty database and run:
sqlcmd -S localhost -d WmsDb_Test -E -i C:\study\wms-angular\db_dump\WmsDb_seed_data.sql
```

---

## 🔌 Running the Backend Against `WmsDb_Test`

A test environment profile [`appsettings.Testing.json`](file:///c:/study/wms-angular/dotent_backend/WmsBackend.Api/appsettings.Testing.json) has been configured.

To start the .NET API pointing to the test database:

```powershell
cd C:\study\wms-angular\dotent_backend\WmsBackend.Api
$env:ASPNETCORE_ENVIRONMENT="Testing"
dotnet run --launch-profile "WmsBackend.Api"
```

**Connection String:**
```text
Server=localhost;Database=WmsDb_Test;Integrated Security=True;TrustServerCertificate=True;
```

---

## 📊 Summary of Populated Tables in Dump

* **Outbound Fulfillment**: Orders (12), OrderLines (18), Waves (14), PickTasks (5), WmsDeliveries (12), Dispatches (2).
* **Inbound & Storage**: Grns (16), GrnLineItems (28), GrnPalletLpns (114), PutawayTasks (71), QcDispositions (13), Fuas (21).
* **Master & Configuration**: StockLocators (11), Skus (6), Subinventories (6), WarehouseOrganizations (4), WarehouseGates (4), AisleRacks (5), RackLayers (6).
* **Users & Governance**: Users (9), UserProfiles (20), NavigationMenuItems (59), InAppNotifications (41).

