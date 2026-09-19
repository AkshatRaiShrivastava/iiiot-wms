$root = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/superuser/root-superuser" -Method Get
Write-Host "GET Root Superuser:" ($root | ConvertTo-Json)

$compBody = @{
    code = "COMP-1000"
    name = "CFS Global Cold Logistics Corp"
    legalName = "CFS International Logistics Pvt Ltd"
    taxId = "27AAACC1234H1Z5"
    industry = "Cold Chain Logistics"
    country = "India"
    headquarters = "BKC Financial Hub, Mumbai"
    contactEmail = "corporate@cfslogistics.com"
    contactPhone = "+91 22 6789 0000"
    status = "Active"
} | ConvertTo-Json

$compRes = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/superuser/companies" -Method Post -Body $compBody -ContentType "application/json"
Write-Host "POST Parent Company:" ($compRes | ConvertTo-Json)

$comps = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/superuser/companies" -Method Get
Write-Host "GET Parent Companies count:" $comps.Count

$adminBody = @{
    userId = "usr-03"
    userName = "Amit Patel"
    userEmail = "amit.bhiwandi@cfslogistics.com"
    role = "Facility Warehouse Admin"
    parentCompanyId = "COMP-1000"
    parentCompanyName = "CFS Global Cold Logistics Corp"
    scopeType = "SPECIFIC_WAREHOUSE"
    assignedWarehouseId = "1"
    assignedWarehouseName = "CFS Bhiwandi Cold Hub (CFS-BHIWANDI)"
    status = "Active"
} | ConvertTo-Json

$adminRes = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/superuser/admin-scopes" -Method Post -Body $adminBody -ContentType "application/json"
Write-Host "POST Admin Scope:" ($adminRes | ConvertTo-Json)

$scopes = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/superuser/admin-scopes" -Method Get
Write-Host "GET Admin Scopes count:" $scopes.Count
