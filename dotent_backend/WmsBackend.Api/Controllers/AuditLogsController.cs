using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/auditLogs")]
public class AuditLogsController : ControllerBase
{
    private readonly ISecurityLogService _logService;

    public AuditLogsController(ISecurityLogService logService)
    {
        _logService = logService;
    }

    [HttpGet("access")]
    public async Task<IActionResult> GetAccessLogs(
        [FromQuery] string? username, 
        [FromQuery] string? action, 
        [FromQuery] string? status, 
        [FromQuery] int page = 1, 
        [FromQuery] int pageSize = 50)
    {
        var logs = await _logService.GetAccessLogsAsync(username, action, status, page, pageSize);
        return Ok(logs);
    }

    [HttpGet("security")]
    public async Task<IActionResult> GetSecurityAuditLogs(
        [FromQuery] string? targetType, 
        [FromQuery] string? action, 
        [FromQuery] string? changedBy, 
        [FromQuery] int page = 1, 
        [FromQuery] int pageSize = 50)
    {
        var logs = await _logService.GetSecurityAuditLogsAsync(targetType, action, changedBy, page, pageSize);
        return Ok(logs);
    }

    [HttpGet("errors")]
    public async Task<IActionResult> GetSystemErrorLogs(
        [FromQuery] int? statusCode, 
        [FromQuery] string? path, 
        [FromQuery] int page = 1, 
        [FromQuery] int pageSize = 50)
    {
        var logs = await _logService.GetSystemErrorLogsAsync(statusCode, path, page, pageSize);
        return Ok(logs);
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var summary = await _logService.GetSummaryAsync();
        return Ok(summary);
    }

    [HttpPost("security")]
    public async Task<IActionResult> RecordSecurityAudit([FromBody] RecordSecurityAuditDto dto)
    {
        string? userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Administrator";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Superuser";
        string? ip = HttpContext.Connection.RemoteIpAddress?.ToString();

        await _logService.LogSecurityAuditAsync(
            action: dto.Action,
            targetType: dto.TargetType,
            targetId: dto.TargetId,
            targetName: dto.TargetName,
            oldValueJson: dto.OldValueJson,
            newValueJson: dto.NewValueJson,
            remarks: dto.Remarks,
            userId: userId,
            userName: userName,
            userRole: userRole,
            ipAddress: ip
        );

        return Ok(new { message = "Security audit event recorded successfully." });
    }

    // Diagnostic test endpoint to simulate an unhandled exception for testing error logging
    [HttpGet("test-error")]
    public IActionResult TestErrorLogging()
    {
        throw new InvalidOperationException("Test exception triggered to verify SystemErrorLogs capture.");
    }
}
