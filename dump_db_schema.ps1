$connectionString = "Server=localhost;Database=ColdStorageWMS;Integrated Security=True;Encrypt=False;"
$connection = New-Object System.Data.SqlClient.SqlConnection($connectionString)

try {
    $connection.Open()
    
    $cmd = $connection.CreateCommand()
    $cmd.CommandText = @"
        SELECT 
            t.name AS TableName,
            c.name AS ColumnName,
            ty.name AS DataType,
            c.max_length AS MaxLength,
            c.is_nullable AS IsNullable,
            ISNULL(pk.is_primary_key, 0) AS IsPrimaryKey
        FROM sys.tables t
        INNER JOIN sys.columns c ON t.object_id = c.object_id
        INNER JOIN sys.types ty ON c.user_type_id = ty.user_type_id
        LEFT JOIN (
            SELECT ic.object_id, ic.column_id, i.is_primary_key
            FROM sys.index_columns ic
            INNER JOIN sys.indexes i ON ic.object_id = i.object_id AND ic.index_id = i.index_id
            WHERE i.is_primary_key = 1
        ) pk ON c.object_id = pk.object_id AND c.column_id = pk.column_id
        ORDER BY t.name, c.column_id
"@

    $reader = $cmd.ExecuteReader()
    
    $dbSchema = @{}
    while ($reader.Read()) {
        $tbl = $reader['TableName']
        $col = $reader['ColumnName']
        $type = $reader['DataType']
        $nullable = $reader['IsNullable']
        $pk = $reader['IsPrimaryKey']
        
        if (-not $dbSchema.ContainsKey($tbl)) {
            $dbSchema[$tbl] = @()
        }
        $dbSchema[$tbl] += [PSCustomObject]@{
            ColumnName = $col
            DataType = $type
            IsNullable = $nullable
            IsPrimaryKey = $pk
        }
    }
    $reader.Close()
    
    $dbSchema | ConvertTo-Json -Depth 4 | Out-File -FilePath "C:\Users\poiuj\.gemini\antigravity-ide\brain\f8d983fd-04b3-4077-82f9-6f47346ddafa\scratch\db_schema_dump.json"
    Write-Host "Successfully dumped schema of $($dbSchema.Count) tables to db_schema_dump.json" -ForegroundColor Green
}
catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
}
finally {
    if ($connection.State -eq 'Open') {
        $connection.Close()
    }
}
