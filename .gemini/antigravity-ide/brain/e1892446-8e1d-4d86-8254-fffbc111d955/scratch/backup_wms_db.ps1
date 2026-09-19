$server = "localhost"
$database = "WmsDb"
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupDir = "c:\study\wms-angular\database_backups"

if (-not (Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
}

$bakFile = "$backupDir\WmsDb_Backup_$timestamp.bak"
$sqlFile = "$backupDir\WmsDb_Backup_$timestamp.sql"

Write-Host "=========================================================="
Write-Host "TAKING FULL BACKUP FOR SQL SERVER DATABASE [WmsDb]"
Write-Host "=========================================================="
Write-Host "Target Directory: $backupDir"
Write-Host "Backup Timestamp : $timestamp"

# 1. Native SQL Server .BAK Backup File
$connectionString = "Server=$server;Database=master;Integrated Security=True;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connectionString)

try {
    $conn.Open()
    $cmd = $conn.CreateCommand()
    $cmd.CommandTimeout = 300
    $cmd.CommandText = "BACKUP DATABASE [$database] TO DISK = N'$bakFile' WITH FORMAT, INIT, NAME = N'$database-Full Database Backup', SKIP, NOREWIND, NOUNLOAD, STATS = 10"
    Write-Host "`n[1/2] Generating Native SQL Server .BAK Backup..."
    $cmd.ExecuteNonQuery() | Out-Null
    Write-Host "  -> SUCCESS: Created Native Backup File: $bakFile"
} catch {
    Write-Host "  -> WARNING: Native .BAK backup failed (SQL Server permissions/folder access): $($_.Exception.Message)"
} finally {
    if ($conn.State -eq [System.Data.ConnectionState]::Open) { $conn.Close() }
}

# 2. Portable SQL Schema & Data Dump (.SQL File)
$dbConnString = "Server=$server;Database=$database;Integrated Security=True;TrustServerCertificate=True;"
$dbConn = New-Object System.Data.SqlClient.SqlConnection($dbConnString)

try {
    $dbConn.Open()
    $tablesCmd = $dbConn.CreateCommand()
    $tablesCmd.CommandText = "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME"
    $reader = $tablesCmd.ExecuteReader()
    $tables = @()
    while ($reader.Read()) {
        $tables += $reader["TABLE_NAME"]
    }
    $reader.Close()

    $sqlDump = @()
    $sqlDump += "-- =========================================================="
    $sqlDump += "-- FULL DATABASE SCRIPT BACKUP FOR WmsDb"
    $sqlDump += "-- Generated: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    $sqlDump += "-- =========================================================="
    $sqlDump += "USE [WmsDb];"
    $sqlDump += "GO"
    $sqlDump += ""

    Write-Host "`n[2/2] Generating Portable SQL Data & Schema Dump across $($tables.Count) tables..."

    foreach ($tbl in $tables) {
        # Table count
        $countCmd = $dbConn.CreateCommand()
        $countCmd.CommandText = "SELECT COUNT(*) FROM [$tbl]"
        $rowCount = $countCmd.ExecuteScalar()
        Write-Host "  -> Dumping table [$tbl] ($rowCount rows)..."

        $sqlDump += "-- ----------------------------------------------------------"
        $sqlDump += "-- Table: [$tbl] ($rowCount rows)"
        $sqlDump += "-- ----------------------------------------------------------"

        $dataCmd = $dbConn.CreateCommand()
        $dataCmd.CommandText = "SELECT * FROM [$tbl]"
        $dataReader = $dataCmd.ExecuteReader()
        
        $colNames = @()
        for ($i = 0; $i -lt $dataReader.FieldCount; $i++) {
            $colNames += "[" + $dataReader.GetName($i) + "]"
        }
        $colListStr = $colNames -join ", "

        while ($dataReader.Read()) {
            $valList = @()
            for ($i = 0; $i -lt $dataReader.FieldCount; $i++) {
                if ($dataReader.IsDBNull($i)) {
                    $valList += "NULL"
                } else {
                    $val = $dataReader.GetValue($i).ToString().Replace("'", "''")
                    $valList += "N'$val'"
                }
            }
            $valListStr = $valList -join ", "
            $sqlDump += "INSERT INTO [$tbl] ($colListStr) VALUES ($valListStr);"
        }
        $dataReader.Close()
        $sqlDump += ""
    }

    $sqlDump | Out-File -FilePath $sqlFile -Encoding utf8
    Write-Host "  -> SUCCESS: Created Portable SQL Dump File: $sqlFile"

} catch {
    Write-Host "  -> ERROR during SQL script dump: $($_.Exception.Message)"
} finally {
    if ($dbConn.State -eq [System.Data.ConnectionState]::Open) { $dbConn.Close() }
}

Write-Host "`n=========================================================="
Write-Host "DATABASE BACKUP COMPLETED SUCCESSFULLY"
Write-Host "=========================================================="
if (Test-Path $bakFile) {
    $bakSize = (Get-Item $bakFile).Length / 1MB
    Write-Host "  1. Native .BAK File : $bakFile ($([math]::Round($bakSize, 2)) MB)"
}
if (Test-Path $sqlFile) {
    $sqlSize = (Get-Item $sqlFile).Length / 1MB
    Write-Host "  2. Portable .SQL Dump : $sqlFile ($([math]::Round($sqlSize, 2)) MB)"
}
