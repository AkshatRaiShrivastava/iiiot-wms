using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces
{
    public interface IInAppNotificationService
    {
        Task<InAppNotification> PublishAsync(
            string title,
            string message,
            string category = "Inbound",
            string notificationType = "PO_APPROVED",
            string priority = "Normal",
            string? entityId = null,
            string? entityType = null,
            string? actionUrl = null,
            string? targetSite = null,
            string? targetUserId = null,
            string? targetRole = null,
            CancellationToken cancellationToken = default);

        Task<List<InAppNotification>> GetNotificationsAsync(
            string? targetUserId = null,
            string? targetRole = null,
            string? site = null,
            bool unreadOnly = false,
            int limit = 50,
            CancellationToken cancellationToken = default);

        Task<int> GetUnreadCountAsync(string? targetUserId = null, string? targetRole = null, string? site = null, CancellationToken cancellationToken = default);

        Task<bool> MarkAsReadAsync(string notificationId, CancellationToken cancellationToken = default);

        Task<int> MarkAllAsReadAsync(string? targetUserId = null, string? targetRole = null, string? site = null, CancellationToken cancellationToken = default);
    }
}
