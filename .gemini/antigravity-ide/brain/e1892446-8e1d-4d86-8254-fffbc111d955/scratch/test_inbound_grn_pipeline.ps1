# Test script for 6-Stage Inbound Receiving & GRN Pipeline

$baseUrl = "http://localhost:8082/api/v1"

Write-Host "====================================================" -ForegroundColor Cyan
Write-Host "STAGE 1 & 2: Creating Test PO and ASN for Dock 03" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

# 1. Create Purchase Order
$poId = "po-test-$(Get-Random)"
$poNumber = "PO-2026-$(Get-Random)"
$poPayload = @{
    id = $poId
    poNumber = $poNumber
    site = "CFS Bhiwandi"
    supplierClientId = "cli-01"
    supplierName = "Annapurna Frozen Foods"
    status = "Approved"
    orderDate = "2026-09-19"
    expectedDeliveryDate = "2026-09-20"
    totalItems = 2
    totalQty = 150
    lineItems = @(
        @{
            id = "poli-1"
            skuCode = "SKU-FZ-MEAT-01"
            skuDescription = "Frozen Meat Cut A1"
            uom = "Boxes"
            orderedQty = 100
            unitPrice = 450
        },
        @{
            id = "poli-2"
            skuCode = "SKU-DY-MILK-200M"
            skuDescription = "Pasteurized Milk Pack"
            uom = "Crates"
            orderedQty = 50
            unitPrice = 120
        }
    )
} | ConvertTo-Json -Depth 5

$poResult = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders" -Method Post -Body $poPayload -ContentType "application/json"
Write-Host "PO Created: $($poResult.data.id) - $($poResult.data.poNumber)" -ForegroundColor Green

# 2. Create ASN
$asnId = "asn-test-$(Get-Random)"
$asnNumber = "ASN-2026-$(Get-Random)"
$asnPayload = @{
    id = $asnId
    asnNumber = $asnNumber
    poNumber = $poNumber
    destinationSite = "CFS Bhiwandi"
    supplierClientId = "cli-01"
    supplierName = "Annapurna Frozen Foods"
    carrierName = "Cold Chain Logistics Pvt Ltd"
    truckPlateNumber = "MH-04-AX-8899"
    assignedGateNumber = "Dock 03 (East Cargo Dock)"
    status = "Arrived at Gate"
    shippedQty = 150
    items = @(
        @{
            id = "asni-1"
            skuCode = "SKU-FZ-MEAT-01"
            skuDescription = "Frozen Meat Cut A1"
            uom = "Boxes"
            shippedQty = 100
            lotNumber = "LOT-20260919-01"
            expiryDate = "2026-12-31"
        },
        @{
            id = "asni-2"
            skuCode = "SKU-DY-MILK-200M"
            skuDescription = "Pasteurized Milk Pack"
            uom = "Crates"
            shippedQty = 50
            lotNumber = "LOT-20260919-02"
            expiryDate = "2026-12-31"
        }
    )
} | ConvertTo-Json -Depth 5

$asnResult = Invoke-RestMethod -Uri "$baseUrl/asnNotices" -Method Post -Body $asnPayload -ContentType "application/json"
Write-Host "ASN Created: $($asnResult.data.id) - Status: $($asnResult.data.status)" -ForegroundColor Green

Write-Host "`n====================================================" -ForegroundColor Cyan
Write-Host "STAGE 3 & 4: Submitting GRN Receipt (Variance Detected - Shortage)" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

# 3. Create GRN with Shortage (Received 90 vs Expected 100 on line 1)
$grnId = "grn-test-$(Get-Random)"
$grnNumber = "GRN-2026-$(Get-Random)"
$grnPayload = @{
    id = $grnId
    grnNumber = $grnNumber
    date = "2026-09-19 15:00"
    site = "CFS Bhiwandi"
    supplierClientId = "cli-01"
    supplierName = "Annapurna Frozen Foods"
    transportCompany = "Cold Chain Logistics Pvt Ltd"
    truckPlate = "MH-04-AX-8899"
    cargoType = "Third-Party Carrier"
    dock = "Dock 03 (East Cargo Dock)"
    assignedGateNumber = "Dock 03 (East Cargo Dock)"
    skuCount = 2
    expectedQty = 150
    receivedQty = 140
    qcStatus = "Pending Manager Verification"
    qcRemarks = "Shortage Variance Detected (Received 140 vs Expected 150). Awaiting Manager Verification."
    docStatus = "Complete"
    overallStatus = "In Progress"
    lineItems = @(
        @{
            id = "gli-1-$(Get-Random)"
            skuCode = "SKU-FZ-MEAT-01"
            description = "Frozen Meat Cut A1"
            expectedQty = 100
            receivedQty = 90
            damagedQty = 2
            damageType = "Broken Packaging"
            lot = "LOT-20260919-01"
            expiry = "2026-12-31"
            visionStatus = "Shortage"
            qcStatus = "Pending Manager Verification"
            qcRemarks = "Shortage of 10 boxes detected at dock tally."
        },
        @{
            id = "gli-2-$(Get-Random)"
            skuCode = "SKU-DY-MILK-200M"
            description = "Pasteurized Milk Pack"
            expectedQty = 50
            receivedQty = 50
            damagedQty = 0
            lot = "LOT-20260919-02"
            expiry = "2026-12-31"
            visionStatus = "Matched"
            qcStatus = "Pending Manager Verification"
            qcRemarks = "Quantity intact."
        }
    )
} | ConvertTo-Json -Depth 5

try {
    $grnResult = Invoke-RestMethod -Uri "$baseUrl/grns" -Method Post -Body $grnPayload -ContentType "application/json"
    Write-Host "GRN Created & Persisted to DB:" -ForegroundColor Green
    Write-Host "  GRN ID       : $($grnResult.data.id)" -ForegroundColor Yellow
    Write-Host "  GRN Number   : $($grnResult.data.grnNumber)" -ForegroundColor Yellow
    Write-Host "  QC Status    : $($grnResult.data.qcStatus)" -ForegroundColor Yellow
    Write-Host "  Received Qty : $($grnResult.data.receivedQty) / Expected: $($grnResult.data.expectedQty)" -ForegroundColor Yellow
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    Write-Host "POST /grns ERROR: $($reader.ReadToEnd())" -ForegroundColor Red
    exit
}

# Update PO & ASN Status as frontend does
$poPayloadUpdate = @{
    id = $poId
    poNumber = $poNumber
    site = "CFS Bhiwandi"
    supplierClientId = "cli-01"
    supplierName = "Annapurna Frozen Foods"
    status = "Partially Received"
    orderDate = "2026-09-19"
    expectedDeliveryDate = "2026-09-20"
    totalItems = 2
    totalQty = 150
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Uri "$baseUrl/purchaseOrders/$poId" -Method Put -Body $poPayloadUpdate -ContentType "application/json" | Out-Null
Write-Host "Updated PO Status to: Partially Received" -ForegroundColor Green

$asnPayloadUpdate = @{
    id = $asnId
    asnNumber = $asnNumber
    poNumber = $poNumber
    destinationSite = "CFS Bhiwandi"
    supplierClientId = "cli-01"
    supplierName = "Annapurna Frozen Foods"
    carrierName = "Cold Chain Logistics Pvt Ltd"
    truckPlateNumber = "MH-04-AX-8899"
    assignedGateNumber = "Dock 03 (East Cargo Dock)"
    status = "Received & Docked"
    shippedQty = 150
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Uri "$baseUrl/asnNotices/$asnId" -Method Put -Body $asnPayloadUpdate -ContentType "application/json" | Out-Null
Write-Host "Updated ASN Status to: Received & Docked" -ForegroundColor Green

Write-Host "`n====================================================" -ForegroundColor Cyan
Write-Host "STAGE 5: Manager Variance Verification Gate (Approval)" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

# 4. Manager approves variance -> transitions QC status to 'Pending QC'
$grnApprovedPayload = $grnResult.data
$grnApprovedPayload.qcStatus = "Pending QC"
$grnApprovedPayload.qcRemarks = "Variance verified against physical tally & delivery invoice. Approved by Shift Manager for QC inspection."

$grnApproveJson = $grnApprovedPayload | ConvertTo-Json -Depth 5
$grnApprovedResult = Invoke-RestMethod -Uri "$baseUrl/grns/$grnId" -Method Put -Body $grnApproveJson -ContentType "application/json"
Write-Host "Manager Variance Approval Success!" -ForegroundColor Green
Write-Host "  Updated QC Status : $($grnApprovedResult.data.qcStatus)" -ForegroundColor Yellow
Write-Host "  Updated Remarks   : $($grnApprovedResult.data.qcRemarks)" -ForegroundColor Yellow

Write-Host "`n====================================================" -ForegroundColor Cyan
Write-Host "STAGE 6: Quality Control (QC) Inspection Gating" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

# 5. Quality Control Inspection -> Line 1 Passed with Hold, Line 2 Passed
$grnQcPayload = $grnApprovedResult.data
$grnQcPayload.qcStatus = "Passed"
$grnQcPayload.overallStatus = "Passed"
$grnQcPayload.qcRemarks = "Quality Control Inspection Complete. Items gated to Storage Rack & QC Hold Bin."

$line1 = $grnQcPayload.lineItems[0]
$line1.qcStatus = "Passed"
$line1.qcRemarks = "Packaging intact, 90 units approved."

$line2 = $grnQcPayload.lineItems[1]
$line2.qcStatus = "Passed"
$line2.qcRemarks = "Cold chain verified at 2C, 50 units approved."

$grnQcJson = $grnQcPayload | ConvertTo-Json -Depth 5
$grnQcResult = Invoke-RestMethod -Uri "$baseUrl/grns/$grnId" -Method Put -Body $grnQcJson -ContentType "application/json"
Write-Host "QC Inspection Complete!" -ForegroundColor Green
Write-Host "  Final QC Status      : $($grnQcResult.data.qcStatus)" -ForegroundColor Yellow
Write-Host "  Final Overall Status : $($grnQcResult.data.overallStatus)" -ForegroundColor Yellow
