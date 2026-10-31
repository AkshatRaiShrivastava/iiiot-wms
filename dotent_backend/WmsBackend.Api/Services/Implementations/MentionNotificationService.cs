using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations
{
    public class MentionNotificationService : IMentionNotificationService
    {
        private readonly WmsDbContext _dbContext;
        private readonly IInAppNotificationService _notificationService;
        private readonly ILogger<MentionNotificationService> _logger;
        private static readonly Regex MentionRegex = new(@"(?:^|\s)@([a-zA-Z0-9._-]+)", RegexOptions.Compiled);

        public MentionNotificationService(
            WmsDbContext dbContext,
            IInAppNotificationService notificationService,
            ILogger<MentionNotificationService> logger)
        {
            _dbContext = dbContext;
            _notificationService = notificationService;
            _logger = logger;
        }

        public async Task<List<InAppNotification>> ProcessMentionsAsync(
            string? text,
            string entityId,
            string entityType,
            string actionUrl,
            string? site = null,
            string? actorName = null,
            string? actorUserId = null,
            CancellationToken cancellationToken = default)
        {
            var createdNotifications = new List<InAppNotification>();
            if (string.IsNullOrWhiteSpace(text))
            {
                return createdNotifications;
            }

            var matches = MentionRegex.Matches(text);
            if (matches.Count == 0)
            {
                return createdNotifications;
            }

            var handles = matches
                .Select(m => m.Groups[1].Value.Trim())
                .Where(h => !string.IsNullOrWhiteSpace(h))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (handles.Count == 0)
            {
                return createdNotifications;
            }

            _logger.LogInformation("Found {Count} mention handle(s) in remarks for {EntityType} {EntityId}: {Handles}",
                handles.Count, entityType, entityId, string.Join(", ", handles));

            // Query active users and profiles matching any handle
            var allUsers = await _dbContext.Users
                .AsNoTracking()
                .Where(u => u.IsDeleted != true && (u.IsActive == null || u.IsActive == true))
                .ToListAsync(cancellationToken);

            var allProfiles = await _dbContext.UserProfiles
                .AsNoTracking()
                .Where(p => p.IsDeleted != true && (p.IsActive == null || p.IsActive == true))
                .ToListAsync(cancellationToken);

            var matchedUsers = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            foreach (var handle in handles)
            {
                // Match by Username, Id, Name, or Email prefix
                var userMatch = allUsers.FirstOrDefault(u =>
                    u.Username.Equals(handle, StringComparison.OrdinalIgnoreCase) ||
                    u.Id.Equals(handle, StringComparison.OrdinalIgnoreCase) ||
                    u.Name.Replace(" ", "").Equals(handle.Replace(" ", ""), StringComparison.OrdinalIgnoreCase) ||
                    (u.Email != null && u.Email.Split('@')[0].Equals(handle, StringComparison.OrdinalIgnoreCase)));

                if (userMatch != null)
                {
                    matchedUsers.Add(userMatch.Id);
                    continue;
                }

                var profileMatch = allProfiles.FirstOrDefault(p =>
                    p.Username.Equals(handle, StringComparison.OrdinalIgnoreCase) ||
                    p.Id.Equals(handle, StringComparison.OrdinalIgnoreCase) ||
                    (!string.IsNullOrEmpty(p.UserId) && p.UserId.Equals(handle, StringComparison.OrdinalIgnoreCase)) ||
                    p.Name.Replace(" ", "").Equals(handle.Replace(" ", ""), StringComparison.OrdinalIgnoreCase) ||
                    (p.Email != null && p.Email.Split('@')[0].Equals(handle, StringComparison.OrdinalIgnoreCase)));

                if (profileMatch != null)
                {
                    matchedUsers.Add(profileMatch.UserId ?? profileMatch.Id);
                }
            }

            var actorDisplay = !string.IsNullOrWhiteSpace(actorName) ? actorName : "A team member";
            var cleanText = text.Length > 200 ? text.Substring(0, 197) + "..." : text;

            foreach (var targetUserId in matchedUsers)
            {
                // Don't notify oneself if the actor is known
                if (!string.IsNullOrWhiteSpace(actorUserId) && targetUserId.Equals(actorUserId, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                var notif = await _notificationService.PublishAsync(
                    title: $"{actorDisplay} mentioned you in {entityType} #{entityId}",
                    message: $"\"{cleanText}\"",
                    category: "Mentions",
                    notificationType: "USER_MENTION",
                    priority: "High",
                    entityId: entityId,
                    entityType: entityType,
                    actionUrl: actionUrl,
                    targetSite: site ?? "ALL",
                    targetUserId: targetUserId,
                    targetRole: null,
                    cancellationToken: cancellationToken);

                createdNotifications.Add(notif);
                _logger.LogInformation("Sent USER_MENTION notification to {TargetUserId} for {EntityType} #{EntityId}", targetUserId, entityType, entityId);
            }

            return createdNotifications;
        }
    }
}
