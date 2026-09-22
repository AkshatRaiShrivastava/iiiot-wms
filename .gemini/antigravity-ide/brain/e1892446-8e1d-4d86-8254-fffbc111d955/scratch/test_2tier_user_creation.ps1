# Test 2-Tier User & UserProfile atomic persistence

$baseUrl = "http://localhost:8082/api/v1"

$rand = Get-Random
$username = "operator.test.$rand"
$fullName = "Kavita Rao"

$profilePayload = @{
    username = $username
    name = $fullName
    designation = "Lead QC Chemist"
    email = "$username@cfslogistics.com"
    phone = "+91 98200 $rand"
    role = "Quality Inspector"
    groupId = "grp-04"
    groupName = "Cold Chain QC & Inspection Team"
    site = "CFS Bhiwandi"
    companyId = "COMP-1000"
    companyName = "CFS Global Cold Logistics Corp"
    warehouseId = "1"
    isActive = $true
    tfaEnabled = $false
} | ConvertTo-Json

Write-Host "Creating UserProfile via POST /api/v1/users..." -ForegroundColor Cyan
$result = Invoke-RestMethod -Uri "$baseUrl/users" -Method Post -Body $profilePayload -ContentType "application/json"

Write-Host "`nAPI Result:" -ForegroundColor Green
Write-Host "  UserProfile ID : $($result.data.id)" -ForegroundColor Yellow
Write-Host "  Linked User ID : $($result.data.userId)" -ForegroundColor Yellow
Write-Host "  Username       : $($result.data.username)" -ForegroundColor Yellow
Write-Host "  Designation    : $($result.data.designation)" -ForegroundColor Yellow

# Query SQL Server database directly to prove BOTH tables were populated with FK link!
$connStr = "Server=localhost;Database=WmsDb;Integrated Security=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()

Write-Host "`n====================================================" -ForegroundColor Cyan
Write-Host "SQL SERVER: dbo.Users TABLE VERIFICATION" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

$cmd = $conn.CreateCommand()
$cmd.CommandText = "SELECT Id, Username, Name, Email, Phone, IsActive, CreatedBy, CreatedAt FROM dbo.Users WHERE Username = '$username'"
$reader = $cmd.ExecuteReader()

while ($reader.Read()) {
    Write-Host "  [User Table]" -ForegroundColor Green
    Write-Host "  Id        : $($reader['Id'])" -ForegroundColor White
    Write-Host "  Username  : $($reader['Username'])" -ForegroundColor White
    Write-Host "  Name      : $($reader['Name'])" -ForegroundColor White
    Write-Host "  Email     : $($reader['Email'])" -ForegroundColor White
    Write-Host "  CreatedBy : $($reader['CreatedBy'])" -ForegroundColor Gray
}
$reader.Close()

Write-Host "`n====================================================" -ForegroundColor Cyan
Write-Host "SQL SERVER: dbo.UserProfiles TABLE VERIFICATION" -ForegroundColor Cyan
Write-Host "====================================================" -ForegroundColor Cyan

$cmd.CommandText = "SELECT Id, UserId, Username, Name, Designation, Role, Site, GroupName, CreatedBy FROM dbo.UserProfiles WHERE Username = '$username'"
$reader = $cmd.ExecuteReader()

while ($reader.Read()) {
    Write-Host "  [UserProfile Table]" -ForegroundColor Green
    Write-Host "  Id          : $($reader['Id'])" -ForegroundColor White
    Write-Host "  UserId (FK) : $($reader['UserId'])" -ForegroundColor Yellow
    Write-Host "  Username    : $($reader['Username'])" -ForegroundColor White
    Write-Host "  Designation : $($reader['Designation'])" -ForegroundColor White
    Write-Host "  Role        : $($reader['Role'])" -ForegroundColor White
    Write-Host "  Site        : $($reader['Site'])" -ForegroundColor White
    Write-Host "  GroupName   : $($reader['GroupName'])" -ForegroundColor White
}
$reader.Close()
$conn.Close()
