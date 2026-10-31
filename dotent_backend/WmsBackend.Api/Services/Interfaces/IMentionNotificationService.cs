using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces
{
    public interface IMentionNotificationService
    {
        Task<List<InAppNotification>> ProcessMentionsAsync(
            string? text,
            string entityId,
            string entityType,
            string actionUrl,
            string? site = null,
            string? actorName = null,
            string? actorUserId = null,
            CancellationToken cancellationToken = default);
    }
}
