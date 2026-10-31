$body = @(
    @{
        Username = "service.picker.01"
        Name = "Vikrant Singh"
        Email = "v.singh@iiotinfotech.com"
        Phone = "+91 98000 55001"
        Role = "Pick Operator"
        Designation = "RF Pick Operator"
        Site = "CFS Bhiwandi"
    },
    @{
        Username = "service.picker.02"
        Name = "Sunita Rao"
        Email = "s.rao@iiotinfotech.com"
        Phone = "+91 98000 55002"
        Role = "Pick Operator"
        Designation = "Pack Operator"
        Site = "CFS Bhiwandi"
    }
) | ConvertTo-Json -Depth 3

try {
    $res = Invoke-RestMethod -Uri "http://localhost:8082/api/v1/users/bulk" -Method Post -Body $body -ContentType "application/json"
    Write-Host "Success:" ($res | ConvertTo-Json -Depth 5)
} catch {
    Write-Host "Error:" $_.Exception.Message
    if ($_.Exception.Response) {
        $stream = $_.Exception.Response.GetResponseStream()
        $reader = New-Object System.IO.StreamReader($stream)
        Write-Host "Response Body:" $reader.ReadToEnd()
    }
}
