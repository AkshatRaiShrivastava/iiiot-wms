param()

$baseUrl = "http://localhost:8082/api/v1"
$timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$poId = "po-$timestamp"
$poNumber = "PO-2026-TEST-$timestamp"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " STARTING PURCHASE ORDER (PO) CREATION & STATUS TEST" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Step 0: Ensure User exists in dbo.Users (satisfies CreatedBy FK)
Write-Host "`n[STEP 0] Creating User in dbo.Users via POST $baseUrl/users..." -ForegroundColor Yellow
$userPayload = @{
    id = "prof-admin-01"
    userId = "usr-01"
    username = "admin.bhiwandi"
    name = "Vikram Sharma"
    email = "admin.bhiwandi@cfslogistics.com"
    phone = "+91 98200 88990"
    designation = "Chief Systems Administrator"
    role = "Administrator"
    site = "CFS Bhiwandi"
    companyId = "COMP-1000"
    companyName = "CFS Global Cold Logistics Corp"
    warehouseId = "1"
    isActive = $true
} | ConvertTo-Json

$userRes = Invoke-RestMethod -Uri "$baseUrl/users" -Method Post -Body $userPayload -ContentType "application/json"
Write-Host "  User Created -> ID: $($userRes.data.userId), Username: $($userRes.data.username)" -ForegroundColor Green

# Step 1: POST /api/v1/purchaseOrders (Create Draft PO with Line Items)
$poPayload = @{
    id = $poId
    poNumber = $poNumber
    supplierClientId = "cli-01"
    supplierName = "Annapurna Frozen Foods Corp"
    orderDate = "2026-09-21"
    expectedDeliveryDate = "2026-09-28"
    site = "CFS Bhiwandi"
    paymentTerms = "Net 30 Days"
    notes = "Mandatory -18°C temperature control"
    status = "Draft"
    totalItems = 2
    totalQty = 250
    totalAmount = 185000
    lineItems = @(
        @{
            id = "poli-$timestamp-01"
            purchaseOrderId = $poId
            skuCode = "SKU-FZ-MEAT-01"
            skuDescription = "Frozen Meat Cut A1 (20kg Box)"
            uom = "Boxes"
            orderedQty = 100
            unitPrice = 1250
            expectedDeliveryDate = "2026-09-28"
            totalAmount = 125000
        },
        @{
            id = "poli-$timestamp-02"
            purchaseOrderId = $poId
            skuCode = "SKU-FZ-BERRY-500G"
            skuDescription = "Frozen Wild Berries 500g"
            uom = "Packs"
            orderedQty = 150
            unitPrice = 400
            expectedDeliveryDate = "2026-09-28"
            totalAmount = 60000
        }
    )
} | ConvertTo-Json -Depth 5

Write-Host "`n[STEP 1] Creating Purchase Order via POST $baseUrl/purchaseOrders..." -ForegroundColor Yellow
$createRes = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders" -Method Post -Body $poPayload -ContentType "application/json" -Headers @{ "X-User-Id" = "usr-01" }
Write-Host "  Response Received -> Created PO ID: $($createRes.data.id), PO Number: $($createRes.data.poNumber), Status: $($createRes.data.status)" -ForegroundColor Green

# Step 2: Query SQL Server WmsDb to verify PO & LineItems in DB
Write-Host "`n[STEP 2] Verifying initial DB state in SQL Server (WmsDb)..." -ForegroundColor Yellow
$connStr = "Server=localhost;Database=WmsDb;Integrated Security=True;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()

$checkCmd = $conn.CreateCommand()
$checkCmd.CommandText = "SELECT Id, PoNumber, SupplierName, Status, TotalItems, TotalQty, TotalAmount FROM dbo.PurchaseOrders WHERE Id = '$poId'"
$reader = $checkCmd.ExecuteReader()

$poInDb = $false
while ($reader.Read()) {
    $poInDb = $true
    Write-Host "   [dbo.PurchaseOrders in DB]" -ForegroundColor Green
    Write-Host "     * ID          : $($reader['Id'])"
    Write-Host "     * PO Number   : $($reader['PoNumber'])"
    Write-Host "     * Supplier    : $($reader['SupplierName'])"
    Write-Host "     * Status      : $($reader['Status'])"
    Write-Host "     * Total Qty   : $($reader['TotalQty'])"
    Write-Host "     * Total Amount: $($reader['TotalAmount'])"
}
$reader.Close()

$itemCmd = $conn.CreateCommand()
$itemCmd.CommandText = "SELECT Id, PurchaseOrderId, SkuCode, SkuDescription, OrderedQty, UnitPrice, TotalAmount FROM dbo.PoLineItems WHERE PurchaseOrderId = '$poId'"
$itemReader = $itemCmd.ExecuteReader()
$itemCount = 0
while ($itemReader.Read()) {
    $itemCount++
    Write-Host "   [dbo.PoLineItems in DB #$itemCount]" -ForegroundColor Magenta
    Write-Host "     * Item ID    : $($itemReader['Id'])"
    Write-Host "     * FK PO ID   : $($itemReader['PurchaseOrderId'])"
    Write-Host "     * SKU Code   : $($itemReader['SkuCode'])"
    Write-Host "     * Description: $($itemReader['SkuDescription'])"
    Write-Host "     * Ordered Qty: $($itemReader['OrderedQty'])"
    Write-Host "     * Total      : $($itemReader['TotalAmount'])"
}
$itemReader.Close()

# Step 3: PUT /api/v1/purchaseOrders/$poId (Update Status from 'Draft' to 'Approved')
Write-Host "`n[STEP 3] Updating PO Status to 'Approved' via PUT $baseUrl/purchaseOrders/$poId..." -ForegroundColor Yellow
$now = [DateTime]::UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
$updatePayload = @{
    id = $poId
    poNumber = $poNumber
    supplierClientId = "cli-01"
    supplierName = "Annapurna Frozen Foods Corp"
    orderDate = "2026-09-21"
    expectedDeliveryDate = "2026-09-28"
    site = "CFS Bhiwandi"
    paymentTerms = "Net 30 Days"
    notes = "Mandatory -18°C temperature control"
    status = "Approved"
    approvedBy = "Rohit Sharma (Warehouse Manager)"
    approvedAt = $now
    approvalRemarks = "Quality verified & approved for dock inbound intake"
    totalItems = 2
    totalQty = 250
    totalAmount = 185000
} | ConvertTo-Json

$updateRes = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders/$poId" -Method Put -Body $updatePayload -ContentType "application/json" -Headers @{ "X-User-Id" = "usr-01" }
Write-Host "  Update Response Received -> PO ID: $($updateRes.data.id), New Status: $($updateRes.data.status)" -ForegroundColor Green

# Step 4: Verify Updated Status in SQL Server WmsDb
Write-Host "`n[STEP 4] Verifying updated Status in SQL Server DB..." -ForegroundColor Yellow
$verifyStatusCmd = $conn.CreateCommand()
$verifyStatusCmd.CommandText = "SELECT Id, PoNumber, Status, ApprovedBy, ApprovedAt, ApprovalRemarks FROM dbo.PurchaseOrders WHERE Id = '$poId'"
$statusReader = $verifyStatusCmd.ExecuteReader()
$dbStatus = ""
while ($statusReader.Read()) {
    $dbStatus = $statusReader['Status']
    Write-Host "   [dbo.PurchaseOrders in DB after Update]" -ForegroundColor Green
    Write-Host "     * ID             : $($statusReader['Id'])"
    Write-Host "     * PO Number      : $($statusReader['PoNumber'])"
    Write-Host "     * Status in DB   : $($statusReader['Status'])"
    Write-Host "     * Approved By    : $($statusReader['ApprovedBy'])"
    Write-Host "     * Approved At    : $($statusReader['ApprovedAt'])"
    Write-Host "     * Remarks        : $($statusReader['ApprovalRemarks'])"
}
$statusReader.Close()

# Step 5: GET /api/v1/purchaseOrders/$poId (Verify API retrieves full updated PO and line items)
Write-Host "`n[STEP 5] Calling GET $baseUrl/purchaseOrders/$poId to verify API output..." -ForegroundColor Yellow
$getRes = Invoke-RestMethod -Uri "$baseUrl/purchaseOrders/$poId" -Method Get
Write-Host "  GET Response: PO Number: $($getRes.data.poNumber), Status: $($getRes.data.status), LineItems Count: $($getRes.data.lineItems.Count)" -ForegroundColor Green

$conn.Close()

Write-Host "`n==========================================================" -ForegroundColor Cyan
if ($poInDb -and $dbStatus -eq "Approved" -and $itemCount -eq 2) {
    Write-Host " TEST PASSED: PO Creation, LineItems DB persistence, and Status change ('Draft' -> 'Approved') 100% verified!" -ForegroundColor Green
} else {
    Write-Host " TEST FAILED: DB persistence or Status change check failed." -ForegroundColor Red
}
Write-Host "==========================================================" -ForegroundColor Cyan
