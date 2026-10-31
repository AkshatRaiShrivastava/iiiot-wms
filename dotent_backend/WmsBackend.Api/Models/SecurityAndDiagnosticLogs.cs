using System.ComponentModel.DataAnnotations.Schema;

namespace WmsBackend.Api.Models;

[Table("UserAccessLogs")]
public class UserAccessLog
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string? UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Action { get; set; } = "LOGIN_SUCCESS"; // LOGIN_SUCCESS, LOGIN_FAILED, LOGOUT, TOKEN_REFRESH, PASSWORD_CHANGE
    public string Status { get; set; } = "SUCCESS"; // SUCCESS, FAILURE
    public string? FailureReason { get; set; }
    public string? IpAddress { get; set; }
    public string? UserAgent { get; set; }
    public string? Site { get; set; }
    public string? Role { get; set; }
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
}

[Table("SystemErrorLogs")]
public class SystemErrorLog
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string? ErrorTraceId { get; set; }
    public string Source { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string? ExceptionType { get; set; }
    public string? StackTrace { get; set; }
    public string? Path { get; set; }
    public string? HttpMethod { get; set; }
    public int StatusCode { get; set; } = 500;
    public string? UserId { get; set; }
    public string? UserName { get; set; }
    public string? UserRole { get; set; }
    public string? IpAddress { get; set; }
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
}

[Table("SecurityAuditLogs")]
public class SecurityAuditLog
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Action { get; set; } = string.Empty; // ROLE_CREATED, ROLE_UPDATED, USER_ROLE_ASSIGNED, PERMISSION_MODIFIED, USER_ACTIVATED, USER_DEACTIVATED
    public string TargetType { get; set; } = "User"; // User, Role, UserGroup, Permission
    public string TargetId { get; set; } = string.Empty;
    public string TargetName { get; set; } = string.Empty;
    public string? OldValueJson { get; set; }
    public string? NewValueJson { get; set; }
    public string? Remarks { get; set; }
    public string? ChangedByUserId { get; set; }
    public string ChangedByUserName { get; set; } = string.Empty;
    public string ChangedByUserRole { get; set; } = string.Empty;
    public string? IpAddress { get; set; }
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
}

public class RecordSecurityAuditDto
{
    public string Action { get; set; } = string.Empty;
    public string TargetType { get; set; } = "User";
    public string TargetId { get; set; } = string.Empty;
    public string TargetName { get; set; } = string.Empty;
    public string? OldValueJson { get; set; }
    public string? NewValueJson { get; set; }
    public string? Remarks { get; set; }
}

public class AuditLogSummaryDto
{
    public int TotalLoginsToday { get; set; }
    public int FailedLoginsToday { get; set; }
    public int SecurityEventsToday { get; set; }
    public int SystemErrorsToday { get; set; }
}
