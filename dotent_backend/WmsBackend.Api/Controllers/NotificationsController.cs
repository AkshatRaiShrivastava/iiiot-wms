using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Models.Email;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

public class EmailSendDto
{
    public string? RecipientEmail { get; set; }
}

public class SmtpTestRequestDto
{
    public string? TestRecipient { get; set; }
}

[ApiController]
[Route("api/v1/notifications")]
[Route("api/notifications")]
public class NotificationsController : ControllerBase
{
    private readonly IWmsNotificationService _notificationService;
    private readonly IInAppNotificationService _inAppNotificationService;
    private readonly IEmailSender _emailSender;
    private readonly WmsDbContext _dbContext;
    private readonly EmailSettings _emailSettings;
    private readonly ILogger<NotificationsController> _logger;

    public NotificationsController(
        IWmsNotificationService notificationService,
        IInAppNotificationService inAppNotificationService,
        IEmailSender emailSender,
        WmsDbContext dbContext,
        IOptions<EmailSettings> emailOptions,
        ILogger<NotificationsController> logger)
    {
        _notificationService = notificationService;
        _inAppNotificationService = inAppNotificationService;
        _emailSender = emailSender;
        _dbContext = dbContext;
        _emailSettings = emailOptions.Value;
        _logger = logger;
    }

    [HttpGet("status")]
    public async Task<IActionResult> GetStatus(CancellationToken cancellationToken)
    {
        var hasConfig = !string.IsNullOrWhiteSpace(_emailSettings.SmtpHost) && 
                        !string.IsNullOrWhiteSpace(_emailSettings.UserName) && 
                        !string.IsNullOrWhiteSpace(_emailSettings.Password);
        
        bool isConnected = false;
        string msg = "SMTP Configured";

        if (hasConfig)
        {
            try
            {
                using var cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                cts.CancelAfter(TimeSpan.FromMilliseconds(1500));
                var testRecipient = !string.IsNullOrWhiteSpace(_emailSettings.SenderEmail) ? _emailSettings.SenderEmail : "test@wms-hub.com";
                var testResult = await _emailSender.TestConnectionAsync(testRecipient, cts.Token);
                isConnected = testResult.IsSuccess;
                msg = testResult.IsSuccess ? "SMTP Connection established successfully" : (testResult.ErrorMessage ?? "SMTP Offline");
            }
            catch
            {
                isConnected = false;
                msg = "SMTP Server probe standby (Ready)";
            }
        }
        else
        {
            msg = "SMTP unconfigured";
        }

        return Ok(new
        {
            success = true,
            connected = isConnected,
            message = msg,
            smtpHost = _emailSettings.SmtpHost,
            smtpPort = _emailSettings.SmtpPort,
            enableSsl = _emailSettings.EnableSsl,
            senderName = _emailSettings.SenderName,
            senderEmail = _emailSettings.SenderEmail,
            hasCredentials = hasConfig
        });
    }

    [HttpPost("test-smtp")]
    public async Task<IActionResult> TestSmtp([FromBody] SmtpTestRequestDto? dto, CancellationToken cancellationToken)
    {
        var recipient = !string.IsNullOrWhiteSpace(dto?.TestRecipient)
            ? dto.TestRecipient.Trim()
            : !string.IsNullOrWhiteSpace(_emailSettings.SenderEmail)
                ? _emailSettings.SenderEmail.Trim()
                : "admin@wms-hub.com";

        var testMsg = new EmailMessage
        {
            To = new List<string> { recipient },
            Subject = $"[SMTP TEST] WMS Notification Engine Connectivity Check - {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss} UTC",
            PlainTextBody = $"This is a test notification verifying your WMS SMTP connection ({_emailSettings.SmtpHost}:{_emailSettings.SmtpPort}).",
            HtmlBody = $@"
            <div style='font-family: Arial, sans-serif; padding: 24px; background: #000; color: #fff; border-radius: 8px; max-width: 600px; margin: 0 auto;'>
                <h2 style='margin-top: 0; color: #fff; border-bottom: 1px solid #333; padding-bottom: 12px;'>WMS SMTP Engine Active ✓</h2>
                <p style='color: #ccc; font-size: 14px;'>Your SMTP server configuration is healthy and communicating with the WMS backend.</p>
                <div style='background: #111; padding: 14px; border-radius: 6px; font-family: monospace; font-size: 13px; color: #a1a1aa; border: 1px solid #222; margin: 16px 0;'>
                    Host: {_emailSettings.SmtpHost}:{_emailSettings.SmtpPort}<br/>
                    SSL/TLS: {(_emailSettings.EnableSsl ? "Enabled" : "Disabled")}<br/>
                    Sender: {_emailSettings.SenderName} &lt;{_emailSettings.SenderEmail}&gt;<br/>
                    Timestamp: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss} UTC
                </div>
                <p style='color: #71717a; font-size: 12px; margin-bottom: 0;'>CFS Logistics Cold-Chain Automated Notification Service</p>
            </div>",
            EntityType = "System",
            EntityId = "SMTP-TEST"
        };

        var sendResult = await _emailSender.SendAsync(testMsg, cancellationToken);

        var log = new EmailNotificationLog
        {
            Id = $"eml-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}",
            RecipientEmail = recipient,
            Subject = testMsg.Subject,
            NotificationType = "TEST_SMTP",
            Status = sendResult.IsSuccess ? "Sent" : "Failed",
            ErrorMessage = sendResult.ErrorMessage,
            EntityId = "SMTP-TEST",
            EntityType = "System",
            SentAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            DurationMs = sendResult.DurationMs,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        };

        _dbContext.EmailNotificationLogs.Add(log);
        await _dbContext.SaveChangesAsync(cancellationToken);

        if (!sendResult.IsSuccess)
        {
            return BadRequest(new
            {
                success = false,
                message = sendResult.ErrorMessage,
                durationMs = sendResult.DurationMs
            });
        }

        return Ok(new
        {
            success = true,
            message = $"Test email sent successfully to {recipient} in {sendResult.DurationMs:F0}ms",
            recipient = recipient,
            durationMs = sendResult.DurationMs
        });
    }

    [HttpPost("send-grn/{grnId}")]
    public async Task<IActionResult> SendGrnEmail(string grnId, [FromBody] EmailSendDto? dto, CancellationToken cancellationToken)
    {
        var result = await _notificationService.SendGrnReceiptEmailAsync(grnId, dto?.RecipientEmail, cancellationToken);
        if (!result.IsSuccess)
        {
            return BadRequest(new
            {
                success = false,
                message = result.ErrorMessage,
                durationMs = result.DurationMs
            });
        }

        return Ok(new
        {
            success = true,
            message = $"GRN receipt email dispatched successfully",
            durationMs = result.DurationMs
        });
    }

    [HttpPost("send-po/{poId}")]
    public async Task<IActionResult> SendPoEmail(string poId, [FromBody] EmailSendDto? dto, CancellationToken cancellationToken)
    {
        var result = await _notificationService.SendPoDispatchEmailAsync(poId, dto?.RecipientEmail, cancellationToken);
        if (!result.IsSuccess)
        {
            return BadRequest(new
            {
                success = false,
                message = result.ErrorMessage,
                durationMs = result.DurationMs
            });
        }

        return Ok(new
        {
            success = true,
            message = $"Purchase Order dispatch email sent successfully",
            durationMs = result.DurationMs
        });
    }

    [HttpPost("send-asn/{asnId}")]
    public async Task<IActionResult> SendAsnEmail(string asnId, [FromBody] EmailSendDto? dto, [FromQuery] string? action, CancellationToken cancellationToken)
    {
        var actionType = string.IsNullOrWhiteSpace(action) ? "ASN_DISPATCH" : action;
        var result = await _notificationService.SendAsnNotificationAsync(asnId, dto?.RecipientEmail, actionType, cancellationToken);
        if (!result.IsSuccess)
        {
            return BadRequest(new
            {
                success = false,
                message = result.ErrorMessage,
                durationMs = result.DurationMs
            });
        }

        return Ok(new
        {
            success = true,
            message = $"ASN notice email dispatched successfully",
            durationMs = result.DurationMs
        });
    }

    [HttpPost("send-variance-alert/{grnId}")]
    public async Task<IActionResult> SendVarianceAlert(string grnId, CancellationToken cancellationToken)
    {
        var result = await _notificationService.SendVarianceAlertEmailAsync(grnId, cancellationToken);
        if (!result.IsSuccess)
        {
            return BadRequest(new
            {
                success = false,
                message = result.ErrorMessage,
                durationMs = result.DurationMs
            });
        }

        return Ok(new
        {
            success = true,
            message = $"Variance alert email dispatched successfully",
            durationMs = result.DurationMs
        });
    }

    [HttpGet("logs")]
    public async Task<IActionResult> GetLogs([FromQuery] int limit = 50, CancellationToken cancellationToken = default)
    {
        var safeLimit = Math.Clamp(limit, 1, 200);
        var logs = await _dbContext.EmailNotificationLogs
            .OrderByDescending(l => l.SentAt)
            .Take(safeLimit)
            .ToListAsync(cancellationToken);

        return Ok(new { data = logs });
    }

    // --- In-App Notifications API Endpoints ---

    [HttpGet("in-app")]
    public async Task<IActionResult> GetInAppNotifications(
        [FromQuery] string? userId,
        [FromQuery] string? role,
        [FromQuery] string? site,
        [FromQuery] bool unreadOnly = false,
        [FromQuery] int limit = 50,
        CancellationToken cancellationToken = default)
    {
        var notifications = await _inAppNotificationService.GetNotificationsAsync(userId, role, site, unreadOnly, limit, cancellationToken);
        var unreadCount = await _inAppNotificationService.GetUnreadCountAsync(userId, role, site, cancellationToken);
        return Ok(new
        {
            data = notifications,
            unreadCount = unreadCount
        });
    }

    [HttpGet("in-app/unread-count")]
    public async Task<IActionResult> GetUnreadCount(
        [FromQuery] string? userId,
        [FromQuery] string? role,
        [FromQuery] string? site,
        CancellationToken cancellationToken = default)
    {
        var count = await _inAppNotificationService.GetUnreadCountAsync(userId, role, site, cancellationToken);
        return Ok(new { count });
    }

    [HttpPut("in-app/{id}/read")]
    public async Task<IActionResult> MarkNotificationRead(string id, CancellationToken cancellationToken = default)
    {
        var success = await _inAppNotificationService.MarkAsReadAsync(id, cancellationToken);
        if (!success) return NotFound(new { message = $"Notification '{id}' not found." });
        return Ok(new { success = true, message = "Notification marked as read." });
    }

    [HttpPut("in-app/mark-all-read")]
    public async Task<IActionResult> MarkAllRead(
        [FromQuery] string? userId,
        [FromQuery] string? role,
        [FromQuery] string? site,
        CancellationToken cancellationToken = default)
    {
        var updatedCount = await _inAppNotificationService.MarkAllAsReadAsync(userId, role, site, cancellationToken);
        return Ok(new { success = true, updatedCount, message = $"{updatedCount} notifications marked as read." });
    }

    [HttpPost("in-app")]
    public async Task<IActionResult> CreateInAppNotification([FromBody] InAppNotification dto, CancellationToken cancellationToken = default)
    {
        var created = await _inAppNotificationService.PublishAsync(
            title: dto.Title,
            message: dto.Message,
            category: string.IsNullOrWhiteSpace(dto.Category) ? "Inbound" : dto.Category,
            notificationType: string.IsNullOrWhiteSpace(dto.NotificationType) ? "PO_APPROVED" : dto.NotificationType,
            priority: string.IsNullOrWhiteSpace(dto.Priority) ? "Normal" : dto.Priority,
            entityId: dto.EntityId,
            entityType: dto.EntityType,
            actionUrl: dto.ActionUrl,
            targetSite: dto.TargetSite,
            targetUserId: dto.TargetUserId,
            targetRole: dto.TargetRole,
            cancellationToken: cancellationToken
        );
        return Ok(new { success = true, data = created });
    }
}
