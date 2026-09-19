# Test dynamic user context resolution in WmsDbContext using valid seeded user usr-01

$baseUrl = "http://localhost:8082/api/v1"

$poId = "po-context-test-$(Get-Random)"
$poNumber = "PO-CTX-2026-$(Get-Random)"

$poPayload = @{
    id = $poId
    poNumber = $poNumber
    site = "CFS Bhiwandi"
    supplierClientId = "cli-01"
    supplierName = "Annapurna Frozen Foods"
    status = "Approved"
    orderDate = "2026-09-19"
    expectedDeliveryDate = "2026-09-20"
    totalItems = 1
    totalQty = 50
} | ConvertTo-Json

# Send request with HTTP Header X-User-Id: usr-01 (representing active logged-in Warehouse Admin)
$headers = @{
    "X-User-Id" = "usr-01"
}

$poResult = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders" -Method Post -Body $poPayload -Headers $headers -ContentType "application/json"

Write-Host "PO Created with Logged-In User Context:" -ForegroundColor Green
Write-Host "  PO ID      : $($poResult.data.id)" -ForegroundColor Yellow
Write-Host "  CreatedBy  : $($poResult.data.createdBy)" -ForegroundColor Yellow
Write-Host "  UpdatedBy  : $($poResult.data.updatedBy)" -ForegroundColor Yellow
