$connStr = "Server=localhost;Database=WmsDb;Integrated Security=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "FETCHING GRN FROM SQL SERVER (dbo.Grns)" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

$cmd = $conn.CreateCommand()
$cmd.CommandText = "SELECT TOP 5 Id, GrnNumber, QcStatus, OverallStatus, ReceivedQty, ExpectedQty, CreatedBy, CreatedAt FROM dbo.Grns ORDER BY CreatedAt DESC"
$reader = $cmd.ExecuteReader()

while ($reader.Read()) {
    Write-Host "GRN ID        : $($reader['Id'])" -ForegroundColor Yellow
    Write-Host "GRN Number    : $($reader['GrnNumber'])" -ForegroundColor Yellow
    Write-Host "QC Status     : $($reader['QcStatus'])" -ForegroundColor Green
    Write-Host "Overall Status: $($reader['OverallStatus'])" -ForegroundColor Green
    Write-Host "Received Qty  : $($reader['ReceivedQty']) / Expected: $($reader['ExpectedQty'])" -ForegroundColor White
    Write-Host "Created By    : $($reader['CreatedBy'])" -ForegroundColor Gray
    Write-Host "Created At    : $($reader['CreatedAt'])" -ForegroundColor Gray
    Write-Host "----------------------------------------------------" -ForegroundColor DarkGray
}
$reader.Close()

Write-Host "`n====================================================" -ForegroundColor Cyan
Write-Host "FETCHING GRN LINE ITEMS FROM SQL SERVER (dbo.GrnLineItems)" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

$cmd.CommandText = "SELECT TOP 5 Id, GrnItemId, SkuCode, Description, ExpectedQty, ReceivedQty, QcStatus, CreatedBy FROM dbo.GrnLineItems ORDER BY CreatedAt DESC"
$reader = $cmd.ExecuteReader()

while ($reader.Read()) {
    Write-Host "Line Item ID  : $($reader['Id'])" -ForegroundColor Yellow
    Write-Host "Parent GRN ID : $($reader['GrnItemId'])" -ForegroundColor Yellow
    Write-Host "SKU Code      : $($reader['SkuCode']) ($($reader['Description']))" -ForegroundColor Green
    Write-Host "Line Received : $($reader['ReceivedQty']) / Expected: $($reader['ExpectedQty'])" -ForegroundColor White
    Write-Host "Line QC Status: $($reader['QcStatus'])" -ForegroundColor Green
    Write-Host "----------------------------------------------------" -ForegroundColor DarkGray
}
$reader.Close()
$conn.Close()
