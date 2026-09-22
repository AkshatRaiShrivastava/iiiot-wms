param()

$connStr = "Server=localhost;Database=WmsDb;Integrated Security=True;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()

$cmd = $conn.CreateCommand()
$cmd.CommandText = "SELECT t.name AS TableName, p.rows AS [RowCount] FROM sys.tables t JOIN sys.partitions p ON t.object_id = p.object_id WHERE p.index_id IN (0,1) AND t.name NOT IN ('__EFMigrationsHistory', 'sysdiagrams') ORDER BY p.rows DESC, t.name ASC"
$reader = $cmd.ExecuteReader()

$total = 0
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " CURRENT ROW COUNTS IN WMSDB TABLES" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

while ($reader.Read()) {
    $tName = $reader["TableName"]
    $cnt = $reader["RowCount"]
    $total += $cnt
    if ($cnt -gt 0) {
        Write-Host "  $tName : $cnt rows" -ForegroundColor Yellow
    }
}
$reader.Close()
$conn.Close()

Write-Host "------------------------------------------" -ForegroundColor Cyan
Write-Host " TOTAL ROWS ACROSS ALL TABLES: $total" -ForegroundColor ($total -eq 0 ? "Green" : "Yellow")
Write-Host "==========================================" -ForegroundColor Cyan
