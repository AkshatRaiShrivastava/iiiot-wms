$conn = New-Object System.Data.SqlClient.SqlConnection("Server=localhost;Database=WmsDb;Integrated Security=True;TrustServerCertificate=True;")
$conn.Open()

$cmd = $conn.CreateCommand()
$cmd.CommandText = "SELECT Id, Username, CreatedBy, UpdatedBy FROM Users"
$r = $cmd.ExecuteReader()
Write-Host "--- USERS TABLE ---"
while ($r.Read()) {
    Write-Host "Users -> Id: '$($r['Id'])' | Username: '$($r['Username'])' | CreatedBy: '$($r['CreatedBy'])' | UpdatedBy: '$($r['UpdatedBy'])'"
}
$r.Close()

$cmd.CommandText = "SELECT Id, UserId, Username, CreatedBy, UpdatedBy FROM UserProfiles"
$r = $cmd.ExecuteReader()
Write-Host "`n--- USERPROFILES TABLE ---"
while ($r.Read()) {
    Write-Host "Profiles -> Id: '$($r['Id'])' | UserId: '$($r['UserId'])' | Username: '$($r['Username'])' | CreatedBy: '$($r['CreatedBy'])' | UpdatedBy: '$($r['UpdatedBy'])'"
}
$r.Close()

$conn.Close()
