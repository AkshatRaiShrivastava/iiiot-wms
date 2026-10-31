namespace WmsBackend.Api.Dtos;

public class BulkUserDto
{
    public string Username { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Role { get; set; }
    public string? Designation { get; set; }
    public string? GroupId { get; set; }
    public string? GroupName { get; set; }
    public string? Site { get; set; }
    public string? Password { get; set; }
}

public class BulkUserResultDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public int Count { get; set; }
    public IEnumerable<object> Data { get; set; } = Enumerable.Empty<object>();
}
