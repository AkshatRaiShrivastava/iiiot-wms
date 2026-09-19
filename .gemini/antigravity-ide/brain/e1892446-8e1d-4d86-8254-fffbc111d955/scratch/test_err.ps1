$body = @{
    id = "test-grn-with-items"
    grnNumber = "GRN-WITH-ITEMS-1"
    date = "2026-09-19"
    supplierClientId = "cli-01"
    supplierName = "Annapurna"
    transportCompany = "Cold"
    truckPlate = "MH-01"
    cargoType = "Own"
    skuCount = 1
    expectedQty = 10
    receivedQty = 10
    site = "CFS"
    dock = "Dock 1"
    lineItems = @(
        @{
            id = "gli-test-101"
            skuCode = "SKU-FZ-MEAT-01"
            description = "Frozen Meat Cut A1"
            expectedQty = 10
            receivedQty = 10
            lot = "LOT-01"
            expiry = "2026-12-31"
        }
    )
} | ConvertTo-Json -Depth 5

try {
    $res = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/grns" -Method Post -Body $body -ContentType "application/json"
    Write-Host "Success: $($res | ConvertTo-Json -Depth 5)" -ForegroundColor Green
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    Write-Host "ERROR RESPONSE BODY:" -ForegroundColor Red
    Write-Host $reader.ReadToEnd()
}
