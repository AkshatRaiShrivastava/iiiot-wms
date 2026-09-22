$body = @{
    poNumber = 'PO-2026-LIVE-001'
    supplierClientId = 'cli-01'
    supplierName = 'Annapurna Frozen Foods'
    site = 'CFS Bhiwandi'
    status = 'Issued'
    orderDate = '2026-09-22'
    expectedDeliveryDate = '2026-09-25'
    totalItems = 1
    totalQty = 100
    totalAmount = 50000
    paymentTerms = 'Net 30 Days'
    notes = 'Live DB PO created from API'
    lineItems = @(
        @{
            poNumber = 'PO-2026-LIVE-001'
            skuCode = 'SKU-FZ-MEAT-01'
            skuDescription = 'Frozen Meat Cut A1 (20kg Box)'
            orderedQty = 100
            uom = 'Boxes'
            unitPrice = 500
            totalAmount = 50000
        }
    )
} | ConvertTo-Json -Depth 5

$created = Invoke-RestMethod -Uri 'http://localhost:8082/api/v1/purchaseOrders' -Method Post -Body $body -ContentType 'application/json'
Write-Host "Created PO successfully. Id:" $created.data.id "PoNumber:" $created.data.poNumber

$list = Invoke-RestMethod -Uri 'http://localhost:8082/api/v1/purchaseOrders' -Method Get
Write-Host "Total Live POs in DB:" $list.data.Count
foreach ($po in $list.data) {
    Write-Host " - PO:" $po.poNumber "Supplier:" $po.supplierName "Site:" $po.site "Status:" $po.status "Amount: Rs." $po.totalAmount
}
