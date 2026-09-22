param()

$baseUrl = "http://localhost:8082/api/v1"
$timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$poId = "po-lifecycle-$timestamp"
$poNumber = "PO-2026-LIVE-$timestamp"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " COMPREHENSIVE PURCHASE ORDER STATUS TRANSITIONS TEST" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# SQL Connection for direct verification
$connStr = "Server=localhost;Database=WmsDb;Integrated Security=True;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()

# Step 0: Ensure User exists in dbo.Users (satisfies CreatedBy FK)
$userPayload = @{
    id = "usr-01"
    username = "admin.bhiwandi"
    name = "Vikram Sharma"
    email = "admin.bhiwandi@cfslogistics.com"
    phone = "+91 98200 88990"
    role = "Administrator"
    companyId = "COMP-1000"
    warehouseId = "1"
    isActive = $true
} | ConvertTo-Json

try {
    $null = Invoke-RestMethod -Uri "$baseUrl/userAccounts" -Method Post -Body $userPayload -ContentType "application/json"
} catch {}

$headers = @{ "X-User-Id" = "usr-01" }

function Get-DbPoStatus($id) {
    $cmd = $conn.CreateCommand()
    $cmd.CommandText = "SELECT Status, ApprovedBy, ApprovedAt, ApprovalRemarks, RejectionReason FROM dbo.PurchaseOrders WHERE Id = '$id'"
    $r = $cmd.ExecuteReader()
    $res = @{}
    if ($r.Read()) {
        $res['Status'] = $r['Status']
        $res['ApprovedBy'] = $r['ApprovedBy']
        $res['ApprovedAt'] = $r['ApprovedAt']
        $res['ApprovalRemarks'] = $r['ApprovalRemarks']
        $res['RejectionReason'] = $r['RejectionReason']
    }
    $r.Close()
    return $res
}

# 1. CREATE PO (Status: Draft)
$po1 = @{
    id = $poId
    poNumber = $poNumber
    supplierClientId = "cli-01"
    supplierName = "Annapurna Cold Foods"
    orderDate = "2026-09-21"
    expectedDeliveryDate = "2026-09-30"
    site = "CFS Bhiwandi"
    paymentTerms = "Net 30 Days"
    status = "Draft"
    totalItems = 2
    totalQty = 500
    totalAmount = 250000
    lineItems = @(
        @{
            id = "poli-$timestamp-1"
            purchaseOrderId = $poId
            skuCode = "SKU-FZ-MEAT-01"
            skuDescription = "Frozen Meat (20kg)"
            uom = "Boxes"
            orderedQty = 300
            unitPrice = 500
            totalAmount = 150000
        },
        @{
            id = "poli-$timestamp-2"
            purchaseOrderId = $poId
            skuCode = "SKU-FZ-BERRY-500G"
            skuDescription = "Frozen Berries (500g)"
            uom = "Packs"
            orderedQty = 200
            unitPrice = 500
            totalAmount = 100000
        }
    )
} | ConvertTo-Json -Depth 5

Write-Host "`n[TRANSITION 1] Creating PO in 'Draft' Status..." -ForegroundColor Yellow
$res1 = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders" -Method Post -Body $po1 -ContentType "application/json"
$db1 = Get-DbPoStatus $poId
Write-Host "  -> API Result: Status=$($res1.data.status) | DB Record: Status=$($db1['Status'])" -ForegroundColor Green

# 2. UPDATE PO (Status: Issued)
$po1_issued = @{
    id = $poId
    poNumber = $poNumber
    supplierClientId = "cli-01"
    supplierName = "Annapurna Cold Foods"
    orderDate = "2026-09-21"
    expectedDeliveryDate = "2026-09-30"
    site = "CFS Bhiwandi"
    paymentTerms = "Net 30 Days"
    status = "Issued"
    totalItems = 2
    totalQty = 500
    totalAmount = 250000
} | ConvertTo-Json

Write-Host "`n[TRANSITION 2] Changing PO Status: 'Draft' -> 'Issued'..." -ForegroundColor Yellow
$res2 = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders/$poId" -Method Put -Body $po1_issued -ContentType "application/json"
$db2 = Get-DbPoStatus $poId
Write-Host "  -> API Result: Status=$($res2.data.status) | DB Record: Status=$($db2['Status'])" -ForegroundColor Green

# 3. UPDATE PO (Status: Approved by Manager)
$now = [DateTime]::UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
$po1_approved = @{
    id = $poId
    poNumber = $poNumber
    supplierClientId = "cli-01"
    supplierName = "Annapurna Cold Foods"
    orderDate = "2026-09-21"
    expectedDeliveryDate = "2026-09-30"
    site = "CFS Bhiwandi"
    paymentTerms = "Net 30 Days"
    status = "Approved"
    approvedBy = "Rohit Sharma (Warehouse Manager)"
    approvedAt = $now
    approvalRemarks = "PO budget authorized and ready for receiving"
    totalItems = 2
    totalQty = 500
    totalAmount = 250000
} | ConvertTo-Json

Write-Host "`n[TRANSITION 3] Changing PO Status: 'Issued' -> 'Approved'..." -ForegroundColor Yellow
$res3 = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders/$poId" -Method Put -Body $po1_approved -ContentType "application/json"
$db3 = Get-DbPoStatus $poId
Write-Host "  -> API Result: Status=$($res3.data.status) | DB Record: Status=$($db3['Status']), ApprovedBy=$($db3['ApprovedBy']), ApprovedAt=$($db3['ApprovedAt'])" -ForegroundColor Green

# 4. UPDATE PO (Status: Revision Requested)
$po1_revision = @{
    id = $poId
    poNumber = $poNumber
    supplierClientId = "cli-01"
    supplierName = "Annapurna Cold Foods"
    orderDate = "2026-09-21"
    expectedDeliveryDate = "2026-09-30"
    site = "CFS Bhiwandi"
    paymentTerms = "Net 30 Days"
    status = "Revision Requested"
    approvalRemarks = "Need to adjust meat quantity from 300 to 250 boxes"
    totalItems = 2
    totalQty = 500
    totalAmount = 250000
} | ConvertTo-Json

Write-Host "`n[TRANSITION 4] Changing PO Status: 'Approved' -> 'Revision Requested'..." -ForegroundColor Yellow
$res4 = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders/$poId" -Method Put -Body $po1_revision -ContentType "application/json"
$db4 = Get-DbPoStatus $poId
Write-Host "  -> API Result: Status=$($res4.data.status) | DB Record: Status=$($db4['Status']), Remarks=$($db4['ApprovalRemarks'])" -ForegroundColor Green

# 5. UPDATE PO (Status: Rejected)
$po1_rejected = @{
    id = $poId
    poNumber = $poNumber
    supplierClientId = "cli-01"
    supplierName = "Annapurna Cold Foods"
    orderDate = "2026-09-21"
    expectedDeliveryDate = "2026-09-30"
    site = "CFS Bhiwandi"
    paymentTerms = "Net 30 Days"
    status = "Rejected"
    rejectionReason = "Supplier unable to meet temperature SLA requirements"
    totalItems = 2
    totalQty = 500
    totalAmount = 250000
} | ConvertTo-Json

Write-Host "`n[TRANSITION 5] Changing PO Status: 'Revision Requested' -> 'Rejected'..." -ForegroundColor Yellow
$res5 = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders/$poId" -Method Put -Body $po1_rejected -ContentType "application/json"
$db5 = Get-DbPoStatus $poId
Write-Host "  -> API Result: Status=$($res5.data.status) | DB Record: Status=$($db5['Status']), RejectionReason=$($db5['RejectionReason'])" -ForegroundColor Green

# 6. Verify Full LineItems and Final DB Record
Write-Host "`n[FINAL VERIFICATION] Querying LineItems in DB for PO $poId..." -ForegroundColor Yellow
$lineCmd = $conn.CreateCommand()
$lineCmd.CommandText = "SELECT Id, PurchaseOrderId, SkuCode, SkuDescription, OrderedQty, UnitPrice, TotalAmount FROM dbo.PoLineItems WHERE PurchaseOrderId = '$poId'"
$lReader = $lineCmd.ExecuteReader()
$totalLineCount = 0
while ($lReader.Read()) {
    $totalLineCount++
    Write-Host "   * LineItem #${totalLineCount}: ID=$($lReader['Id']), SKU=$($lReader['SkuCode']), Qty=$($lReader['OrderedQty']), Amount=$($lReader['TotalAmount'])" -ForegroundColor Magenta
}
$lReader.Close()
$conn.Close()

Write-Host "`n==========================================================" -ForegroundColor Cyan
if ($db1['Status'] -eq 'Draft' -and $db2['Status'] -eq 'Issued' -and $db3['Status'] -eq 'Approved' -and $db4['Status'] -eq 'Revision Requested' -and $db5['Status'] -eq 'Rejected' -and $totalLineCount -eq 2) {
    Write-Host " ALL 5 STATUS TRANSITIONS & LINE ITEM PERSISTENCE FULLY VERIFIED IN SQL SERVER DB!" -ForegroundColor Green
} else {
    Write-Host " SOME TRANSITIONS FAILED!" -ForegroundColor Red
}
Write-Host "==========================================================" -ForegroundColor Cyan
