using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations
{
    public class InAppNotificationService : IInAppNotificationService
    {
        private readonly WmsDbContext _dbContext;
        private readonly ILogger<InAppNotificationService> _logger;

        public InAppNotificationService(WmsDbContext dbContext, ILogger<InAppNotificationService> logger)
        {
            _dbContext = dbContext;
            _logger = logger;
        }

        public async Task<InAppNotification> PublishAsync(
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
            CancellationToken cancellationToken = default)
        {
            var now = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            var notification = new InAppNotification
            {
                Id = $"notif-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}",
                Title = title,
                Message = message,
                Category = category,
                NotificationType = notificationType,
                Priority = priority,
                EntityId = entityId,
                EntityType = entityType,
                ActionUrl = actionUrl,
                TargetSite = targetSite,
                TargetUserId = targetUserId,
                TargetRole = targetRole,
                IsRead = false,
                CreatedAt = now,
                CreatedBy = "System",
                UpdatedAt = now,
                UpdatedBy = "System"
            };

            _dbContext.InAppNotifications.Add(notification);
            await _dbContext.SaveChangesAsync(cancellationToken);
            _logger.LogInformation("In-app notification published: [{Category}] {Title} ({Id})", category, title, notification.Id);
            return notification;
        }

        public async Task<List<InAppNotification>> GetNotificationsAsync(
            string? targetUserId = null,
            string? targetRole = null,
            string? site = null,
            bool unreadOnly = false,
            int limit = 50,
            CancellationToken cancellationToken = default)
        {
            var query = _dbContext.InAppNotifications
                .AsNoTracking()
                .Where(n => n.IsDeleted != true);

            if (unreadOnly)
            {
                query = query.Where(n => !n.IsRead);
            }

            if (!string.IsNullOrWhiteSpace(site) && !site.Equals("ALL", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(n => n.TargetSite == null || n.TargetSite == site || n.TargetSite == "ALL");
            }

            if (!string.IsNullOrWhiteSpace(targetUserId))
            {
                query = query.Where(n => n.TargetUserId == null || n.TargetUserId == targetUserId || n.TargetUserId == "ALL");
            }

            return await query
                .OrderByDescending(n => n.CreatedAt)
                .Take(limit)
                .ToListAsync(cancellationToken);
        }

        public async Task<int> GetUnreadCountAsync(string? targetUserId = null, string? targetRole = null, string? site = null, CancellationToken cancellationToken = default)
        {
            var query = _dbContext.InAppNotifications
                .AsNoTracking()
                .Where(n => n.IsDeleted != true && !n.IsRead);

            if (!string.IsNullOrWhiteSpace(site) && !site.Equals("ALL", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(n => n.TargetSite == null || n.TargetSite == site || n.TargetSite == "ALL");
            }

            if (!string.IsNullOrWhiteSpace(targetUserId))
            {
                query = query.Where(n => n.TargetUserId == null || n.TargetUserId == targetUserId || n.TargetUserId == "ALL");
            }

            return await query.CountAsync(cancellationToken);
        }

        public async Task<bool> MarkAsReadAsync(string notificationId, CancellationToken cancellationToken = default)
        {
            var notif = await _dbContext.InAppNotifications.FirstOrDefaultAsync(n => n.Id == notificationId, cancellationToken);
            if (notif == null) return false;

            notif.IsRead = true;
            notif.ReadAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            notif.UpdatedAt = notif.ReadAt;
            await _dbContext.SaveChangesAsync(cancellationToken);
            return true;
        }

        public async Task<int> MarkAllAsReadAsync(string? targetUserId = null, string? targetRole = null, string? site = null, CancellationToken cancellationToken = default)
        {
            var query = _dbContext.InAppNotifications.Where(n => n.IsDeleted != true && !n.IsRead);

            if (!string.IsNullOrWhiteSpace(targetUserId))
            {
                query = query.Where(n => n.TargetUserId == null || n.TargetUserId == targetUserId || n.TargetUserId == "ALL");
            }

            var unreadList = await query.ToListAsync(cancellationToken);
            var now = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            foreach (var n in unreadList)
            {
                n.IsRead = true;
                n.ReadAt = now;
                n.UpdatedAt = now;
            }

            await _dbContext.SaveChangesAsync(cancellationToken);
            return unreadList.Count;
        }
    }
}
