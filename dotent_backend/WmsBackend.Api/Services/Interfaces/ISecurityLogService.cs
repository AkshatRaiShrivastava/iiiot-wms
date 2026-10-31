using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface ISecurityLogService
{
    Task LogAccessAsync(
        string username, 
        string action, 
        string status, 
        string? failureReason = null, 
        string? ipAddress = null, 
        string? userAgent = null, 
        string? site = null, 
        string? role = null, 
        string? userId = null);

    Task LogSecurityAuditAsync(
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
        string? ipAddress = null);

    Task LogSystemErrorAsync(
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
        string? ipAddress = null);

    Task<List<UserAccessLog>> GetAccessLogsAsync(string? username, string? action, string? status, int page = 1, int pageSize = 50);
    Task<List<SecurityAuditLog>> GetSecurityAuditLogsAsync(string? targetType, string? action, string? changedBy, int page = 1, int pageSize = 50);
    Task<List<SystemErrorLog>> GetSystemErrorLogsAsync(int? statusCode, string? path, int page = 1, int pageSize = 50);
    Task<AuditLogSummaryDto> GetSummaryAsync();
}
