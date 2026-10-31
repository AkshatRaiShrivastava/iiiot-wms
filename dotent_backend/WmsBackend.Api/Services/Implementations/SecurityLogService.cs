using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class SecurityLogService : ISecurityLogService
{
    private readonly WmsDbContext _db;

    public SecurityLogService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task LogAccessAsync(
        string username, 
        string action, 
        string status, 
        string? failureReason = null, 
        string? ipAddress = null, 
        string? userAgent = null, 
        string? site = null, 
        string? role = null, 
        string? userId = null)
    {
        try
        {
            var log = new UserAccessLog
            {
                Id = Guid.NewGuid().ToString(),
                UserId = userId,
                Username = username,
                Action = action,
                Status = status,
                FailureReason = failureReason,
                IpAddress = ipAddress,
                UserAgent = userAgent != null && userAgent.Length > 450 ? userAgent[..450] : userAgent,
                Site = site,
                Role = role,
                Timestamp = DateTime.UtcNow.ToString("o"),
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _db.UserAccessLogs.Add(log);
            await _db.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SecurityLogService] Error logging access: {ex.Message}");
        }
    }

    public async Task LogSecurityAuditAsync(
        string action, 
        string targetType, 
        string targetId, 
        string targetName, 
        string? oldValueJson = null, 
        string? newValueJson = null, 
        string? remarks = null, 
        string? userId = null, 
        string userName = "System", 
        string userRole = "Administrator", 
        string? ipAddress = null)
    {
        try
        {
            var log = new SecurityAuditLog
            {
                Id = Guid.NewGuid().ToString(),
                Action = action,
                TargetType = targetType,
                TargetId = targetId,
                TargetName = targetName,
                OldValueJson = oldValueJson,
                NewValueJson = newValueJson,
                Remarks = remarks,
                ChangedByUserId = userId,
                ChangedByUserName = userName,
                ChangedByUserRole = userRole,
                IpAddress = ipAddress,
                Timestamp = DateTime.UtcNow.ToString("o"),
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _db.SecurityAuditLogs.Add(log);
            await _db.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SecurityLogService] Error logging security audit: {ex.Message}");
        }
    }

    public async Task LogSystemErrorAsync(
        string source, 
        string message, 
        string? exceptionType = null, 
        string? stackTrace = null, 
        string? path = null, 
        string? httpMethod = null, 
        int statusCode = 500, 
        string? userId = null, 
        string? userName = null, 
        string? userRole = null, 
        string? ipAddress = null)
    {
        try
        {
            var log = new SystemErrorLog
            {
                Id = Guid.NewGuid().ToString(),
                ErrorTraceId = Guid.NewGuid().ToString("N")[..12],
                Source = source,
                Message = message,
                ExceptionType = exceptionType,
                StackTrace = stackTrace != null && stackTrace.Length > 4000 ? stackTrace[..4000] : stackTrace,
                Path = path,
                HttpMethod = httpMethod,
                StatusCode = statusCode,
                UserId = userId,
                UserName = userName,
                UserRole = userRole,
                IpAddress = ipAddress,
                Timestamp = DateTime.UtcNow.ToString("o"),
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _db.SystemErrorLogs.Add(log);
            await _db.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SecurityLogService] Error logging system error: {ex.Message}");
        }
    }

    public async Task<List<UserAccessLog>> GetAccessLogsAsync(
        string? username, 
        string? action, 
        string? status, 
        int page = 1, 
        int pageSize = 50)
    {
        var query = _db.UserAccessLogs.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(username))
        {
            query = query.Where(l => l.Username.Contains(username));
        }
        if (!string.IsNullOrWhiteSpace(action))
        {
            query = query.Where(l => l.Action == action);
        }
        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(l => l.Status == status);
        }

        return await query
            .OrderByDescending(l => l.Timestamp)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
    }

    public async Task<List<SecurityAuditLog>> GetSecurityAuditLogsAsync(
        string? targetType, 
        string? action, 
        string? changedBy, 
        int page = 1, 
        int pageSize = 50)
    {
        var query = _db.SecurityAuditLogs.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(targetType))
        {
            query = query.Where(l => l.TargetType == targetType);
        }
        if (!string.IsNullOrWhiteSpace(action))
        {
            query = query.Where(l => l.Action == action);
        }
        if (!string.IsNullOrWhiteSpace(changedBy))
        {
            query = query.Where(l => l.ChangedByUserName.Contains(changedBy));
        }

        return await query
            .OrderByDescending(l => l.Timestamp)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
    }

    public async Task<List<SystemErrorLog>> GetSystemErrorLogsAsync(
        int? statusCode, 
        string? path, 
        int page = 1, 
        int pageSize = 50)
    {
        var query = _db.SystemErrorLogs.AsNoTracking().AsQueryable();

        if (statusCode.HasValue)
        {
            query = query.Where(l => l.StatusCode == statusCode.Value);
        }
        if (!string.IsNullOrWhiteSpace(path))
        {
            query = query.Where(l => l.Path != null && l.Path.Contains(path));
        }

        return await query
            .OrderByDescending(l => l.Timestamp)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
    }

    public async Task<AuditLogSummaryDto> GetSummaryAsync()
    {
        var today = DateTime.UtcNow.ToString("yyyy-MM-dd");

        var totalLogins = await _db.UserAccessLogs
            .CountAsync(l => l.Action == "LOGIN_SUCCESS" && l.CreatedAt.StartsWith(today));

        var failedLogins = await _db.UserAccessLogs
            .CountAsync(l => l.Status == "FAILURE" && l.CreatedAt.StartsWith(today));

        var securityEvents = await _db.SecurityAuditLogs
            .CountAsync(l => l.CreatedAt.StartsWith(today));

        var systemErrors = await _db.SystemErrorLogs
            .CountAsync(l => l.CreatedAt.StartsWith(today));

        return new AuditLogSummaryDto
        {
            TotalLoginsToday = totalLogins,
            FailedLoginsToday = failedLogins,
            SecurityEventsToday = securityEvents,
            SystemErrorsToday = systemErrors
        };
    }
}
