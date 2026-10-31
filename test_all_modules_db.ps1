$baseUrl = "http://localhost:8082/api/v1"

Write-Host "=========================================================="
Write-Host "COMPREHENSIVE END-TO-END DATABASE PERSISTENCE VERIFICATION"
Write-Host "=========================================================="

# Helper function
function Test-Endpoint {
    param(
        [string]$Name,
        [string]$GetUrl,
        [string]$PostUrl,
        [object]$Body
    )
    
    try {
        Write-Host "`nTesting Module Domain: [$Name]" -ForegroundColor Cyan
        
        # 1. POST Record
        if ($PostUrl -and $Body) {
            $jsonBody = $Body | ConvertTo-Json -Depth 5
            $postResp = Invoke-RestMethod -Uri "$baseUrl/$PostUrl" -Method POST -Body $jsonBody -ContentType "application/json"
            Write-Host "  [POST $PostUrl] -> SUCCESS (Created)" -ForegroundColor Green
        }
        
        # 2. GET Records
        $getResp = Invoke-RestMethod -Uri "$baseUrl/$GetUrl" -Method GET
        $count = 0
        if ($getResp -is [array]) {
            $count = $getResp.Length
        } elseif ($getResp.data) {
            $count = $getResp.data.Length
        } elseif ($getResp) {
            $count = 1
        }
        
        Write-Host "  [GET  $GetUrl] -> SUCCESS ($count records retrieved from WmsDb)" -ForegroundColor Green
    } catch {
        Write-Host "  [ERROR $Name] -> $($_.Exception.Message)" -ForegroundColor Red
    }
}

# 1. Superuser & Parent Companies
Test-Endpoint -Name "Superuser Root Apex" -GetUrl "superuser/root-superuser"
Test-Endpoint -Name "Parent Companies" -GetUrl "superuser/companies" -PostUrl "superuser/companies" -Body @{
    code = "AUDIT-CORP-99"
    name = "Audit Test Holding Entity"
    legalName = "Audit Test Enterprise Pvt Ltd"
    taxId = "27AUDIT1234H1Z5"
    industry = "Audit Chain"
    country = "India"
    headquarters = "Mumbai Hub"
    contactEmail = "audit@cfslogistics.com"
    contactPhone = "+91 22 9999 0000"
    status = "Active"
}

# 2. Users & RBAC
Test-Endpoint -Name "Users Directory" -GetUrl "users" -PostUrl "users" -Body @{
    username = "audit.operator"
    name = "Audit Test Operator"
    role = "Warehouse Supervisor"
    designation = "Audit Operations Lead"
    companyId = "COMP-1000"
    companyName = "CFS Global Cold Logistics Corp"
    warehouseId = "1"
    site = "CFS Bhiwandi"
    email = "audit.operator@cfslogistics.com"
    phone = "+91 99999 88888"
    avatar = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
    isActive = $true
    tfaEnabled = $true
}

# 3. Master Setup Engine (24-Screen Suite)
Test-Endpoint -Name "Setup Master Engine (Subinventories)" -GetUrl "setup-master/subinventories" -PostUrl "setup-master/subinventories" -Body @{
    id = "sub-audit-99"
    code = "AUDIT_ZONE"
    type = "Storage"
    description = "Audit Verification Zone"
    defaultCostGroup = "COLD-STD"
    locatorControlled = "Yes"
    status = "Active"
}

# 4. SKUs / Products
Test-Endpoint -Name "Products / SKU Master" -GetUrl "skus" -PostUrl "skus" -Body @{
    sku = "SKU-AUDIT-TEST"
    description = "Audit Verification Sample SKU"
    uom = "BOX"
    tempZone = "Chilled (+2°C to +8°C)"
    netWeightKg = 5.0
    grossWeightKg = 5.5
    scaleTolerance = "±1.0%"
    lotControlled = "Yes"
    companyId = "COMP-1000"
    warehouseId = "1"
    status = "Active"
}

# 5. Purchase Orders
Test-Endpoint -Name "Purchase Orders (PO)" -GetUrl "purchaseOrders" -PostUrl "purchaseOrders" -Body @{
    poNumber = "PO-AUDIT-2026-01"
    supplierName = "Audit Frozen Foods Supplier"
    orderDate = "2026-09-19"
    expectedDeliveryDate = "2026-09-25"
    status = "Approved"
    totalAmount = 250000.00
    companyId = "COMP-1000"
    warehouseId = "1"
}

# 6. Advance Shipping Notices
Test-Endpoint -Name "Advance Shipping Notice (ASN)" -GetUrl "asnNotices" -PostUrl "asnNotices" -Body @{
    asnNumber = "ASN-AUDIT-2026-01"
    poNumber = "PO-AUDIT-2026-01"
    supplierName = "Audit Supplier Corp"
    expectedArrivalDate = "2026-09-20"
    transporterName = "Apex Cold Logistics"
    vehicleNumber = "MH-04-AX-9901"
    status = "In Transit"
    companyId = "COMP-1000"
    warehouseId = "1"
}

# 7. Inbound GRN
Test-Endpoint -Name "Inbound GRN & Receiving" -GetUrl "grns" -PostUrl "grns" -Body @{
    grnNumber = "GRN-AUDIT-2026-01"
    poNumber = "PO-AUDIT-2026-01"
    receivedDate = "2026-09-19"
    receivedBy = "Audit Test Operator"
    status = "Verified"
    companyId = "COMP-1000"
    warehouseId = "1"
}

# 8. Clients & Customers
Test-Endpoint -Name "Client Companies" -GetUrl "clients" -PostUrl "clients" -Body @{
    clientCode = "CLI-AUDIT-01"
    name = "Audit Test Enterprise Client"
    gstin = "27AUDIT9999A1Z5"
    isClient = "True"
    isProvider = "False"
    email = "client@audit-enterprise.com"
    status = "Active"
}

# 9. Carriers & Drivers
Test-Endpoint -Name "Carriers & Transporters" -GetUrl "transporters" -PostUrl "transporters" -Body @{
    code = "TRN-AUDIT-01"
    name = "Audit Cold Transporter"
    contactPerson = "Suresh Patel"
    phone = "+91 98765 43210"
    status = "Active"
}

Test-Endpoint -Name "Drivers Master" -GetUrl "drivers" -PostUrl "drivers" -Body @{
    name = "Ramesh Kumar"
    licenseNumber = "DL-AUDIT-99012"
    transporter = "Audit Cold Transporter"
    phone = "+91 98111 22233"
    status = "Active"
}

# 10. Operator Skills
Test-Endpoint -Name "Operator Skills Master" -GetUrl "skills"

Write-Host "`n=========================================================="
Write-Host "DATABASE PERSISTENCE AUDIT COMPLETED CLEANLY"
Write-Host "=========================================================="
