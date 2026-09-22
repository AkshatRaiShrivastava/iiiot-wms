param()

$connStr = "Server=localhost;Database=WmsDb;Integrated Security=True;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " CLEANING ALL DATA FROM WMSDB (PRESERVING SCHEMA & TABLES)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Disable all foreign key constraints across the entire database
$disableFkCmd = $conn.CreateCommand()
$disableFkCmd.CommandText = "EXEC sp_MSforeachtable 'ALTER TABLE ? NOCHECK CONSTRAINT ALL'"
$disableFkCmd.ExecuteNonQuery()
Write-Host "1. Disabled all foreign key constraints." -ForegroundColor Yellow

# 2. Get list of all user tables
$getTablesCmd = $conn.CreateCommand()
$getTablesCmd.CommandText = "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME NOT IN ('__EFMigrationsHistory', 'sysdiagrams')"
$reader = $getTablesCmd.ExecuteReader()
$tables = @()
while ($reader.Read()) {
    $tables += $reader["TABLE_NAME"]
}
$reader.Close()

# 3. Delete data from each table
Write-Host "`n2. Deleting data from all user tables..." -ForegroundColor Yellow
$deletedCount = 0
foreach ($table in $tables) {
    $delCmd = $conn.CreateCommand()
    $delCmd.CommandText = "DELETE FROM [$table]"
    $rows = $delCmd.ExecuteNonQuery()
    Write-Host "   - Wiped table: $table ($rows rows removed)" -ForegroundColor Gray
    $deletedCount++
}

# 4. Re-enable all foreign key constraints
$enableFkCmd = $conn.CreateCommand()
$enableFkCmd.CommandText = "EXEC sp_MSforeachtable 'ALTER TABLE ? WITH CHECK CHECK CONSTRAINT ALL'"
$enableFkCmd.ExecuteNonQuery()
Write-Host "`n3. Re-enabled all foreign key constraints." -ForegroundColor Yellow

# 5. Verify row counts across all tables
Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host " VERIFICATION: TABLE ROW COUNTS" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$verifyCmd = $conn.CreateCommand()
$verifyCmd.CommandText = @"
SELECT 
    t.name AS TableName,
    p.rows AS [RowCount]
FROM sys.tables t
INNER JOIN sys.partitions p ON t.object_id = p.object_id
WHERE p.index_id IN (0, 1) AND t.name NOT IN ('__EFMigrationsHistory', 'sysdiagrams')
ORDER BY t.name
"@

$vReader = $verifyCmd.ExecuteReader()
$allZero = $true
while ($vReader.Read()) {
    $tName = $vReader["TableName"]
    $rCount = $vReader["RowCount"]
    if ($rCount -ne 0) {
        $allZero = $false
        Write-Host "   $tName : $rCount rows (NOT EMPTY)" -ForegroundColor Red
    } else {
        Write-Host "   $tName : 0 rows" -ForegroundColor Green
    }
}
$vReader.Close()
$conn.Close()

Write-Host "`n==========================================================" -ForegroundColor Cyan
if ($allZero) {
    Write-Host " SUCCESS: All $deletedCount tables are completely empty. Ready for fresh start!" -ForegroundColor Green
} else {
    Write-Host " WARNING: Some tables still contain rows." -ForegroundColor Yellow
}
Write-Host "==========================================================" -ForegroundColor Cyan
