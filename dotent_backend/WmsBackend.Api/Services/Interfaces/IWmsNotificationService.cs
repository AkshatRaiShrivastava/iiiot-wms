using WmsBackend.Api.Models;
using WmsBackend.Api.Models.Email;

namespace WmsBackend.Api.Services.Interfaces
{
    public interface IWmsNotificationService
    {
        Task<EmailSendResult> SendGrnReceiptEmailAsync(string grnId, string? recipientOverride = null, CancellationToken cancellationToken = default);
        Task<EmailSendResult> SendPoDispatchEmailAsync(string poId, string? recipientOverride = null, CancellationToken cancellationToken = default);
        Task<EmailSendResult> SendAsnNotificationAsync(string asnId, string? recipientOverride = null, string actionType = "ASN_DISPATCH", CancellationToken cancellationToken = default);
        Task<EmailSendResult> SendVarianceAlertEmailAsync(string grnId, CancellationToken cancellationToken = default);
        Task<List<EmailNotificationLog>> GetRecentLogsAsync(int limit = 50, CancellationToken cancellationToken = default);
    }
}
