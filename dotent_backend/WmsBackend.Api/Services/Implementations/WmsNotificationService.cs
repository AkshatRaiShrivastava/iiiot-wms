using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Models.Email;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations
{
    public class WmsNotificationService : IWmsNotificationService
    {
        private readonly WmsDbContext _dbContext;
        private readonly IEmailSender _emailSender;
        private readonly IEmailTemplateEngine _templateEngine;
        private readonly IInAppNotificationService _inAppNotificationService;
        private readonly ILogger<WmsNotificationService> _logger;

        public WmsNotificationService(
            WmsDbContext dbContext,
            IEmailSender emailSender,
            IEmailTemplateEngine templateEngine,
            IInAppNotificationService inAppNotificationService,
            ILogger<WmsNotificationService> logger)
        {
            _dbContext = dbContext;
            _emailSender = emailSender;
            _templateEngine = templateEngine;
            _inAppNotificationService = inAppNotificationService;
            _logger = logger;
        }

        public async Task<EmailSendResult> SendGrnReceiptEmailAsync(string grnId, string? recipientOverride = null, CancellationToken cancellationToken = default)
        {
            var grn = await _dbContext.Grns
                .Include(g => g.LineItems)
                .Include(g => g.Pallets)
                .FirstOrDefaultAsync(g => g.Id == grnId || g.GrnNumber == grnId, cancellationToken);

            if (grn == null)
            {
                return EmailSendResult.Failure($"GRN with ID/Number '{grnId}' was not found.");
            }

            var client = await _dbContext.Clients
                .FirstOrDefaultAsync(c => c.Id == grn.SupplierClientId || c.Name == grn.SupplierName, cancellationToken);

            var recipient = !string.IsNullOrWhiteSpace(recipientOverride)
                ? recipientOverride.Trim()
                : !string.IsNullOrWhiteSpace(grn.SupplierEmail)
                    ? grn.SupplierEmail.Trim()
                    : !string.IsNullOrWhiteSpace(client?.Email)
                        ? client.Email.Trim()
                        : "orders@annapurna-foods.com";

            var subject = $"[GRN RECEIPT] {grn.GrnNumber} - Verified Inbound Intake ({grn.Site})";
            var htmlBody = _templateEngine.RenderGrnReceiptHtml(grn, client);

            var message = new EmailMessage
            {
                To = new List<string> { recipient },
                Subject = subject,
                HtmlBody = htmlBody,
                PlainTextBody = $"GRN {grn.GrnNumber} received at {grn.Site}. Total Received: {grn.ReceivedQty} units across {grn.SkuCount} SKUs.",
                EntityType = "Grn",
                EntityId = grn.Id
            };

            var sendResult = await _emailSender.SendAsync(message, cancellationToken);

            // Update GRN metadata
            if (sendResult.IsSuccess)
            {
                grn.SupplierEmail = recipient;
                grn.EmailSent = true;
                grn.EmailSentAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            }

            // Log Audit History
            var log = new EmailNotificationLog
            {
                Id = $"eml-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}",
                RecipientEmail = recipient,
                Subject = subject,
                NotificationType = "GRN_RECEIPT",
                Status = sendResult.IsSuccess ? "Sent" : "Failed",
                ErrorMessage = sendResult.ErrorMessage,
                EntityId = grn.Id,
                EntityType = "Grn",
                SentAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                DurationMs = sendResult.DurationMs,
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _dbContext.EmailNotificationLogs.Add(log);
            await _dbContext.SaveChangesAsync(cancellationToken);

            // Also publish In-App Notification for real-time bell icon
            try
            {
                await _inAppNotificationService.PublishAsync(
                    title: $"GRN Receipt: {grn.GrnNumber}",
                    message: $"Inbound intake verified: {grn.ReceivedQty} units from {grn.SupplierName} at {grn.Dock}.",
                    category: "Inbound",
                    notificationType: "GRN_VERIFIED",
                    priority: "Normal",
                    entityId: grn.Id,
                    entityType: "GrnItem",
                    actionUrl: "/inbound-grn",
                    targetSite: grn.Site,
                    cancellationToken: cancellationToken
                );
            }
            catch { }

            return sendResult;
        }

        public async Task<EmailSendResult> SendPoDispatchEmailAsync(string poId, string? recipientOverride = null, CancellationToken cancellationToken = default)
        {
            var po = await _dbContext.PurchaseOrders
                .Include(p => p.LineItems)
                .FirstOrDefaultAsync(p => p.Id == poId || p.PoNumber == poId, cancellationToken);

            if (po == null)
            {
                return EmailSendResult.Failure($"Purchase Order with ID/Number '{poId}' was not found.");
            }

            var client = await _dbContext.Clients
                .FirstOrDefaultAsync(c => c.Id == po.SupplierClientId || c.Name == po.SupplierName, cancellationToken);

            var recipient = !string.IsNullOrWhiteSpace(recipientOverride)
                ? recipientOverride.Trim()
                : !string.IsNullOrWhiteSpace(po.SupplierEmail)
                    ? po.SupplierEmail.Trim()
                    : !string.IsNullOrWhiteSpace(client?.Email)
                        ? client.Email.Trim()
                        : "orders@annapurna-foods.com";

            var subject = $"[PURCHASE ORDER] {po.PoNumber} Issued - CFS Logistics ({po.Site})";
            var htmlBody = _templateEngine.RenderPoDispatchHtml(po, client);

            var message = new EmailMessage
            {
                To = new List<string> { recipient },
                Subject = subject,
                HtmlBody = htmlBody,
                PlainTextBody = $"Purchase Order {po.PoNumber} issued to {po.SupplierName}. Total: INR {po.TotalAmount:N2}.",
                EntityType = "PurchaseOrder",
                EntityId = po.Id
            };

            var sendResult = await _emailSender.SendAsync(message, cancellationToken);

            if (sendResult.IsSuccess)
            {
                po.SupplierEmail = recipient;
                po.EmailSent = true;
                po.EmailSentAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            }

            var log = new EmailNotificationLog
            {
                Id = $"eml-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}",
                RecipientEmail = recipient,
                Subject = subject,
                NotificationType = "PO_DISPATCH",
                Status = sendResult.IsSuccess ? "Sent" : "Failed",
                ErrorMessage = sendResult.ErrorMessage,
                EntityId = po.Id,
                EntityType = "PurchaseOrder",
                SentAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                DurationMs = sendResult.DurationMs,
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _dbContext.EmailNotificationLogs.Add(log);
            await _dbContext.SaveChangesAsync(cancellationToken);

            // Also publish In-App Notification for real-time bell icon
            try
            {
                await _inAppNotificationService.PublishAsync(
                    title: $"PO Authorized: {po.PoNumber}",
                    message: $"Purchase Order approved for {po.SupplierName} ({po.TotalQty} units, INR {po.TotalAmount:N0}).",
                    category: "Inbound",
                    notificationType: "PO_APPROVED",
                    priority: "Normal",
                    entityId: po.Id,
                    entityType: "PurchaseOrder",
                    actionUrl: "/po-creation",
                    targetSite: po.Site,
                    cancellationToken: cancellationToken
                );
            }
            catch { }

            return sendResult;
        }

        public async Task<EmailSendResult> SendAsnNotificationAsync(string asnId, string? recipientOverride = null, string actionType = "ASN_DISPATCH", CancellationToken cancellationToken = default)
        {
            var asn = await _dbContext.AsnNotices
                .Include(a => a.Items)
                .FirstOrDefaultAsync(a => a.Id == asnId || a.AsnNumber == asnId, cancellationToken);

            if (asn == null)
            {
                return EmailSendResult.Failure($"ASN Notice with ID/Number '{asnId}' not found.");
            }

            var client = await _dbContext.Clients
                .FirstOrDefaultAsync(c => c.Id == asn.SupplierClientId || c.Name == asn.SupplierName, cancellationToken);

            var recipient = !string.IsNullOrWhiteSpace(recipientOverride)
                ? recipientOverride.Trim()
                : !string.IsNullOrWhiteSpace(client?.Email)
                    ? client.Email.Trim()
                    : "orders@annapurna-foods.com";

            var isApproval = actionType.Equals("ASN_APPROVAL", StringComparison.OrdinalIgnoreCase);
            var subject = isApproval
                ? $"[ASN APPROVED] {asn.AsnNumber} Gate Arrival Authorized - {asn.DestinationSite}"
                : $"[ASN NOTICE] {asn.AsnNumber} Inbound Advance Manifest - {asn.DestinationSite}";

            var htmlBody = _templateEngine.RenderAsnNoticeHtml(asn, client, actionType);

            var message = new EmailMessage
            {
                To = new List<string> { recipient },
                Subject = subject,
                HtmlBody = htmlBody,
                PlainTextBody = $"ASN {asn.AsnNumber} ({asn.SupplierName}) - Status: {asn.Status}. Expected arrival: {asn.ExpectedArrivalDate} {asn.ExpectedArrivalTime}.",
                EntityType = "AsnNotice",
                EntityId = asn.Id
            };

            var sendResult = await _emailSender.SendAsync(message, cancellationToken);

            var log = new EmailNotificationLog
            {
                Id = $"eml-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}",
                RecipientEmail = recipient,
                Subject = subject,
                NotificationType = isApproval ? "ASN_APPROVAL" : "ASN_DISPATCH",
                Status = sendResult.IsSuccess ? "Sent" : "Failed",
                ErrorMessage = sendResult.ErrorMessage,
                EntityId = asn.Id,
                EntityType = "AsnNotice",
                SentAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                DurationMs = sendResult.DurationMs,
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _dbContext.EmailNotificationLogs.Add(log);
            await _dbContext.SaveChangesAsync(cancellationToken);

            // Also publish In-App Notification for real-time bell icon
            try
            {
                await _inAppNotificationService.PublishAsync(
                    title: $"ASN {(isApproval ? "Approved" : "Logged")}: {asn.AsnNumber}",
                    message: $"Carrier {asn.CarrierName} ({asn.TruckPlateNumber}) scheduled for {asn.DestinationSite} ({asn.TotalPackagesCount} pkgs).",
                    category: "Inbound",
                    notificationType: isApproval ? "ASN_APPROVED" : "ASN_SUBMITTED",
                    priority: "Normal",
                    entityId: asn.Id,
                    entityType: "AsnNotice",
                    actionUrl: "/asn-management",
                    targetSite: asn.DestinationSite,
                    cancellationToken: cancellationToken
                );
            }
            catch { }

            return sendResult;
        }

        public async Task<EmailSendResult> SendVarianceAlertEmailAsync(string grnId, CancellationToken cancellationToken = default)
        {
            var grn = await _dbContext.Grns
                .Include(g => g.LineItems)
                .FirstOrDefaultAsync(g => g.Id == grnId || g.GrnNumber == grnId, cancellationToken);

            if (grn == null)
            {
                return EmailSendResult.Failure($"GRN '{grnId}' was not found.");
            }

            var client = await _dbContext.Clients
                .FirstOrDefaultAsync(c => c.Id == grn.SupplierClientId || c.Name == grn.SupplierName, cancellationToken);

            var varianceDiff = grn.ReceivedQty - grn.ExpectedQty;
            var summary = varianceDiff < 0 
                ? $"Shortage of {Math.Abs(varianceDiff)} units recorded during dock intake."
                : $"Excess / Overage of +{varianceDiff} units recorded during dock intake.";

            var subject = $"⚠ [VARIANCE ALERT] {grn.GrnNumber} - Discrepancy at {grn.Dock}";
            var htmlBody = _templateEngine.RenderVarianceAlertHtml(grn, client, summary);

            // Notify manager & operations desk
            var recipient = "operations.manager@wms-hub.com";

            var message = new EmailMessage
            {
                To = new List<string> { recipient },
                Subject = subject,
                HtmlBody = htmlBody,
                PlainTextBody = $"Variance Alert: GRN {grn.GrnNumber}. {summary}",
                EntityType = "Grn",
                EntityId = grn.Id
            };

            var sendResult = await _emailSender.SendAsync(message, cancellationToken);

            var log = new EmailNotificationLog
            {
                Id = $"eml-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}",
                RecipientEmail = recipient,
                Subject = subject,
                NotificationType = "VARIANCE_ALERT",
                Status = sendResult.IsSuccess ? "Sent" : "Failed",
                ErrorMessage = sendResult.ErrorMessage,
                EntityId = grn.Id,
                EntityType = "Grn",
                SentAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                DurationMs = sendResult.DurationMs,
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _dbContext.EmailNotificationLogs.Add(log);
            await _dbContext.SaveChangesAsync(cancellationToken);

            // Also publish High-Priority In-App Notification
            try
            {
                await _inAppNotificationService.PublishAsync(
                    title: $"⚠️ Variance Alert: {grn.GrnNumber}",
                    message: $"{summary} (Dock: {grn.Dock}, Supplier: {grn.SupplierName}).",
                    category: "Inbound",
                    notificationType: "GRN_VARIANCE_ALERT",
                    priority: "High",
                    entityId: grn.Id,
                    entityType: "GrnItem",
                    actionUrl: "/inbound-grn",
                    targetSite: grn.Site,
                    cancellationToken: cancellationToken
                );
            }
            catch { }

            return sendResult;
        }

        public async Task<List<EmailNotificationLog>> GetRecentLogsAsync(int limit = 50, CancellationToken cancellationToken = default)
        {
            return await _dbContext.EmailNotificationLogs
                .OrderByDescending(l => l.SentAt)
                .Take(limit)
                .ToListAsync(cancellationToken);
        }
    }
}
