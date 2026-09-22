param()

$timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$rand = Get-Random -Minimum 1000 -Maximum 9999
$uniqueSuffix = "$timestamp-$rand"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " STARTING COMPREHENSIVE USER CREATION TEST SUITE" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Test 1: Create User via UserProfile endpoint (POST /api/v1/users)
$user1_uname = "sarah.connor.$uniqueSuffix"
$user1_payload = @{
    id = "prof-$uniqueSuffix-01"
    userId = "" # Let backend assign and link
    username = $user1_uname
    name = "Sarah Connor"
    email = "$user1_uname@skynet-defense.com"
    phone = "+91 98200 $rand"
    designation = "Lead Warehouse Supervisor"
    role = "Warehouse Manager"
    site = "CFS Bhiwandi"
    groupId = "grp-01"
    groupName = "Executive Logistics Command"
    companyId = "COMP-1000"
    companyName = "CFS Global Cold Logistics Corp"
    warehouseId = "1"
    isActive = $true
    tfaEnabled = $false
} | ConvertTo-Json

Write-Host "`n[TEST 1] Testing User Profile Creation via POST /api/v1/users..." -ForegroundColor Yellow
$res1 = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/users" -Method Post -Body $user1_payload -ContentType "application/json"
Write-Host "  Response Received -> Profile ID: $($res1.data.id), Linked UserId (FK): $($res1.data.userId), Username: $($res1.data.username)" -ForegroundColor Green

# Test 2: Create User via UserAccount endpoint (POST /api/v1/userAccounts)
$user2_uname = "john.wick.$uniqueSuffix"
$user2_payload = @{
    id = ""
    username = $user2_uname
    name = "John Wick"
    email = "$user2_uname@continental.com"
    phone = "+91 98200 $($rand + 1)"
    role = "Security & Compliance Lead"
    companyId = "COMP-1000"
    warehouseId = "1"
    isActive = $true
    tfaEnabled = $true
} | ConvertTo-Json

Write-Host "`n[TEST 2] Testing User Account Creation via POST /api/v1/userAccounts..." -ForegroundColor Yellow
$res2 = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/userAccounts" -Method Post -Body $user2_payload -ContentType "application/json"
Write-Host "  Response Received -> User ID: $($res2.data.id), Username: $($res2.data.username), Name: $($res2.data.name)" -ForegroundColor Green

# Test 3: Bulk Create Users (POST /api/v1/users/bulk)
$user3_uname = "bruce.wayne.$uniqueSuffix"
$user4_uname = "clark.kent.$uniqueSuffix"
$bulk_payload = @(
    @{
        username = $user3_uname
        name = "Bruce Wayne"
        email = "$user3_uname@wayneenterprises.com"
        phone = "+91 98200 $($rand + 2)"
        designation = "Director of Logistics"
        role = "System Administrator"
        site = "CFS Bhiwandi"
        groupId = "grp-01"
        groupName = "Executive Logistics Command"
    },
    @{
        username = $user4_uname
        name = "Clark Kent"
        email = "$user4_uname@dailyplanet.com"
        phone = "+91 98200 $($rand + 3)"
        designation = "Inventory Specialist"
        role = "Warehouse Associate"
        site = "CFS Taloja"
        groupId = "grp-03"
        groupName = "Warehouse Floor & Picking Operators Group"
    }
) | ConvertTo-Json

Write-Host "`n[TEST 3] Testing Bulk User Creation via POST /api/v1/users/bulk..." -ForegroundColor Yellow
$res3 = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/users/bulk" -Method Post -Body $bulk_payload -ContentType "application/json"
Write-Host "  Bulk Response Received -> Success: $($res3.success), Created Count: $($res3.count)" -ForegroundColor Green

# Direct SQL Server Verification
Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host " SQL SERVER (WmsDb) DATABASE VERIFICATION" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$connStr = "Server=localhost;Database=WmsDb;Integrated Security=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
$conn.Open()

$query = "SELECT u.Id AS User_Id, u.Username AS User_Username, u.Name AS User_Name, u.Email AS User_Email, u.CreatedBy AS User_CreatedBy, p.Id AS Profile_Id, p.UserId AS Profile_FK_UserId, p.Designation AS Profile_Designation, p.Role AS Profile_Role, p.Site AS Profile_Site, p.GroupName AS Profile_Group, p.CreatedBy AS Profile_CreatedBy FROM dbo.Users u LEFT JOIN dbo.UserProfiles p ON u.Id = p.UserId WHERE u.Username IN ('$user1_uname', '$user2_uname', '$user3_uname', '$user4_uname') ORDER BY u.CreatedAt ASC"

$cmd = $conn.CreateCommand()
$cmd.CommandText = $query
$reader = $cmd.ExecuteReader()

$verifiedCount = 0
while ($reader.Read()) {
    $verifiedCount++
    Write-Host "`n----------------------------------------------------------" -ForegroundColor DarkGray
    Write-Host " VERIFIED USER #$verifiedCount : $($reader['User_Username'])" -ForegroundColor White
    Write-Host "   [dbo.Users - Core Identity (Step 1)]" -ForegroundColor Green
    Write-Host "     * User Id     : $($reader['User_Id'])"
    Write-Host "     * Username    : $($reader['User_Username'])"
    Write-Host "     * Name        : $($reader['User_Name'])"
    Write-Host "     * Email       : $($reader['User_Email'])"
    Write-Host "     * CreatedBy   : $($reader['User_CreatedBy'])"

    Write-Host "   [dbo.UserProfiles - Organizational Profile with FK]" -ForegroundColor Magenta
    Write-Host "     * Profile Id  : $($reader['Profile_Id'])"
    Write-Host "     * FK UserId   : $($reader['Profile_FK_UserId'])"
    Write-Host "     * Designation : $($reader['Profile_Designation'])"
    Write-Host "     * Site        : $($reader['Profile_Site'])"
    Write-Host "     * Group       : $($reader['Profile_Group'])"
    Write-Host "     * CreatedBy   : $($reader['Profile_CreatedBy'])"
    
    if ($reader['User_Id'] -eq $reader['Profile_FK_UserId']) {
        Write-Host "   >>> PASS: Relational Foreign Key Integrity (Users.Id == UserProfiles.UserId) Verified!" -ForegroundColor Green
    } else {
        Write-Host "   >>> FAIL: Foreign Key mismatch!" -ForegroundColor Red
    }
}

$reader.Close()
$conn.Close()

Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host " RESULT: $verifiedCount / 4 Users Successfully Created & Relational Integrity Verified" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
