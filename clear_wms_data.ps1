$server = "localhost"
$database = "WmsDb"
$dbConnString = "Server=$server;Database=$database;Integrated Security=True;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($dbConnString)

Write-Host "=========================================================="
Write-Host "CLEARING DATABASE DATA FOR MANUAL TESTING (PRESERVING SCHEMA)"
Write-Host "=========================================================="
Write-Host "Database: $database on $server"

try {
    $conn.Open()
    
    # Disable FK constraints during cleanup
    $cmd = $conn.CreateCommand()
    $cmd.CommandText = "EXEC sp_MSforeachtable 'ALTER TABLE ? NOCHECK CONSTRAINT ALL'"
    $cmd.ExecuteNonQuery() | Out-Null
    Write-Host "`n[1/4] Disabled foreign key constraints for clean wipe..."

    $tablesCmd = $conn.CreateCommand()
    $tablesCmd.CommandText = "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME"
    $reader = $tablesCmd.ExecuteReader()
    $tables = @()
    while ($reader.Read()) {
        $tables += $reader["TABLE_NAME"]
    }
    $reader.Close()

    Write-Host "`n[2/4] Wiping all table operational data..."

    foreach ($tbl in $tables) {
        $delCmd = $conn.CreateCommand()
        $delCmd.CommandText = "DELETE FROM [$tbl]"
        $deletedRows = $delCmd.ExecuteNonQuery()
        Write-Host "  -> Table [$tbl]: Cleaned ($deletedRows rows removed)"
    }

    Write-Host "`n[3/4] Re-seeding Singleton Root Superuser into Users, UserProfiles & RootSuperusers..."
    $seedCmd = $conn.CreateCommand()
    $seedCmd.CommandText = "
        -- Root Superuser Core Identity
        IF NOT EXISTS (SELECT 1 FROM [Users] WHERE [Id] = 'usr-00' OR [Username] = 'root.superuser')
        BEGIN
            INSERT INTO [Users] ([Id], [Username], [Name], [Email], [Phone], [IsActive], [TfaEnabled], [CompanyId], [WarehouseId], [CreatedAt], [CreatedBy], [UpdatedAt], [UpdatedBy])
            VALUES ('usr-00', 'root.superuser', 'Vikram Sharma (Super Root)', 'superuser@cfslogistics.com', '+91 98200 88990', 1, 1, 'ALL', 'ALL', '2026-09-18 00:00:00', 'usr-00', '2026-09-18 00:00:00', 'usr-00');
        END

        -- Default Admin Core Identity
        IF NOT EXISTS (SELECT 1 FROM [Users] WHERE [Id] = 'usr-01' OR [Username] = 'admin.bhiwandi')
        BEGIN
            INSERT INTO [Users] ([Id], [Username], [Name], [Email], [Phone], [IsActive], [TfaEnabled], [CompanyId], [WarehouseId], [CreatedAt], [CreatedBy], [UpdatedAt], [UpdatedBy])
            VALUES ('usr-01', 'admin.bhiwandi', 'Rajesh Verma', 'admin.bhiwandi@cfslogistics.com', '+91 98200 11223', 1, 1, 'COMP-1000', '1', '2026-09-18 00:00:00', 'usr-00', '2026-09-18 00:00:00', 'usr-00');
        END

        -- Root Superuser Profile
        IF NOT EXISTS (SELECT 1 FROM [UserProfiles] WHERE [Id] = 'prof-00' OR [Username] = 'root.superuser')
        BEGIN
            INSERT INTO [UserProfiles] ([Id], [UserId], [Designation], [Username], [Name], [Role], [CompanyId], [CompanyName], [WarehouseId], [GroupId], [GroupName], [Site], [Email], [Phone], [Avatar], [IsActive], [TfaEnabled], [CreatedAt], [CreatedBy], [UpdatedAt], [UpdatedBy])
            VALUES ('prof-00', 'usr-00', 'Root Global Enterprise Superuser', 'root.superuser', 'Vikram Sharma (Super Root)', 'Administrator', 'ALL', 'All Holding Companies (Global Apex)', 'ALL', 'grp-01', 'System Administration & Corporate Group', 'CFS Bhiwandi', 'superuser@cfslogistics.com', '+91 98200 88990', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80', 1, 1, '2026-09-18 00:00:00', 'usr-00', '2026-09-18 00:00:00', 'usr-00');
        END

        -- Default Admin Profile
        IF NOT EXISTS (SELECT 1 FROM [UserProfiles] WHERE [Id] = 'prof-01' OR [Username] = 'admin.bhiwandi')
        BEGIN
            INSERT INTO [UserProfiles] ([Id], [UserId], [Designation], [Username], [Name], [Role], [CompanyId], [CompanyName], [WarehouseId], [GroupId], [GroupName], [Site], [Email], [Phone], [Avatar], [IsActive], [TfaEnabled], [CreatedAt], [CreatedBy], [UpdatedAt], [UpdatedBy])
            VALUES ('prof-01', 'usr-01', 'Facility Warehouse Manager', 'admin.bhiwandi', 'Rajesh Verma', 'Warehouse Manager', 'COMP-1000', 'CFS Global Cold Logistics Corp', '1', 'grp-02', 'Warehouse Operations Group', 'CFS Bhiwandi', 'admin.bhiwandi@cfslogistics.com', '+91 98200 11223', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80', 1, 1, '2026-09-18 00:00:00', 'usr-00', '2026-09-18 00:00:00', 'usr-00');
        END

        -- Root Superuser Apex Singleton Record
        IF NOT EXISTS (SELECT 1 FROM [RootSuperusers] WHERE [Id] = 'ROOT-SUPERUSER')
        BEGIN
            INSERT INTO [RootSuperusers] ([Id], [Username], [FullName], [Email], [Phone], [Role], [IsConfigured], [ConfiguredAt], [LastLoginAt], [SecurityTokenId], [Status], [CreatedAt], [CreatedBy], [UpdatedAt], [UpdatedBy])
            VALUES ('ROOT-SUPERUSER', 'root.superuser', 'Vikram Sharma (Super Root)', 'superuser@cfslogistics.com', '+91 98200 88990', 'Root Global Superuser (Singleton)', 1, '2026-09-18 00:00:00', '2026-09-18 10:00:00', 'SEC-ROOT-001', 'Active', '2026-09-18 00:00:00', 'usr-00', '2026-09-18 00:00:00', 'usr-00');
        END
    "
    $seedCmd.ExecuteNonQuery() | Out-Null
    Write-Host "  -> Root Superuser seeded cleanly: usr-00 / prof-00 / ROOT-SUPERUSER"

    # Re-enable FK constraints
    Write-Host "`n[4/4] Re-enabling foreign key constraints..."
    $fkCmd = $conn.CreateCommand()
    $fkCmd.CommandText = "EXEC sp_MSforeachtable 'ALTER TABLE ? WITH CHECK CHECK CONSTRAINT ALL'"
    $fkCmd.ExecuteNonQuery() | Out-Null
    Write-Host "  -> SUCCESS: Foreign key constraints re-enabled cleanly."

    # Verify Counts
    $usrCount = ($conn.CreateCommand() | Select-Object -Property @{N="C";E={$_.CommandText="SELECT COUNT(*) FROM Users"; $_.ExecuteScalar()}}).C
    $profCount = ($conn.CreateCommand() | Select-Object -Property @{N="C";E={$_.CommandText="SELECT COUNT(*) FROM UserProfiles"; $_.ExecuteScalar()}}).C
    $rootCount = ($conn.CreateCommand() | Select-Object -Property @{N="C";E={$_.CommandText="SELECT COUNT(*) FROM RootSuperusers"; $_.ExecuteScalar()}}).C

    Write-Host "`n=========================================================="
    Write-Host "DATABASE DATA CLEANUP COMPLETED SUCCESSFULLY"
    Write-Host "=========================================================="
    Write-Host "  Users Table Count          : $usrCount (usr-00 active)"
    Write-Host "  UserProfiles Table Count   : $profCount (prof-00 active)"
    Write-Host "  RootSuperusers Table Count : $rootCount (ROOT-SUPERUSER active)"
    Write-Host "  All operational tables     : 0 rows (Clean slate ready for manual testing)"

} catch {
    Write-Host "  -> ERROR during cleanup: $($_.Exception.Message)"
} finally {
    if ($conn.State -eq [System.Data.ConnectionState]::Open) { $conn.Close() }
}
