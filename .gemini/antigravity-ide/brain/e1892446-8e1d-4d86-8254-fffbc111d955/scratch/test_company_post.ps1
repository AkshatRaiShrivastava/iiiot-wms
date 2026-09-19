$body = @{
    id = "COMP-9999"
    code = "TEST-CORP"
    name = "Test Permanent Corporation"
    legalName = "Test Permanent Corp Ltd"
    taxId = "27ABCDE1234F1Z5"
    industry = "Logistics"
    country = "India"
    status = "Active"
} | ConvertTo-Json

Write-Host "Sending POST request..."
$res = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/superuser/companies" -Method POST -ContentType "application/json" -Body $body
Write-Host "POST Result: $($res | ConvertTo-Json)"

Write-Host "`nFetching GET request to verify..."
$getRes = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/superuser/companies" -Method GET
Write-Host "GET Result: $($getRes | ConvertTo-Json)"

$conn = New-Object System.Data.SqlClient.SqlConnection("Server=localhost;Database=WmsDb;Integrated Security=True;TrustServerCertificate=True;")
$conn.Open()
$cmd = $conn.CreateCommand()
$cmd.CommandText = "SELECT Id, Code, Name FROM ParentCompanies WHERE Id = 'COMP-9999'"
$r = $cmd.ExecuteReader()
Write-Host "`nDirect SQL Database Query:"
while ($r.Read()) {
    Write-Host "ParentCompany in SQL DB -> Id: '$($r['Id'])' | Code: '$($r['Code'])' | Name: '$($r['Name'])'"
}
$conn.Close()
