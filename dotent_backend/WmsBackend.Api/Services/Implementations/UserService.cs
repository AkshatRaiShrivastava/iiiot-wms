using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class UserService : IUserService
{
    private readonly WmsDbContext _db;

    public UserService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<UserProfile>> GetAllProfilesAsync()
    {
        return await _db.UserProfiles
            .Include(p => p.User)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<UserProfile?> GetProfileByIdAsync(string id)
    {
        return await _db.UserProfiles
            .Include(p => p.User)
            .FirstOrDefaultAsync(p => p.Id == id);
    }

    public async Task<BulkUserResultDto> BulkCreateUsersAsync(List<BulkUserDto> dtos)
    {
        if (dtos == null || !dtos.Any())
        {
            return new BulkUserResultDto
            {
                Success = false,
                Message = "Payload must contain at least one user record.",
                Count = 0
            };
        }

        var createdProfiles = new List<UserProfile>();
        var createdAccounts = new List<User>();

        using var transaction = await _db.Database.BeginTransactionAsync();
        try
        {
            foreach (var dto in dtos)
            {
                if (string.IsNullOrWhiteSpace(dto.Username) || string.IsNullOrWhiteSpace(dto.Name))
                {
                    continue;
                }

                var cleanUsername = dto.Username.Trim();
                var cleanName = dto.Name.Trim();

                // Check existing username to prevent duplication
                var existing = await _db.UserProfiles.AnyAsync(u => u.Username.ToLower() == cleanUsername.ToLower());
                if (existing) continue;

                var randomSuffix = Random.Shared.Next(100, 999);
                var userId = $"usr-{DateTime.UtcNow.Ticks.ToString()[^5..]}-{randomSuffix}";
                var profileId = $"prof-{DateTime.UtcNow.Ticks.ToString()[^5..]}-{randomSuffix}";

                var user = new User
                {
                    Id = userId,
                    Username = cleanUsername,
                    Name = cleanName,
                    Email = dto.Email?.Trim(),
                    Phone = dto.Phone?.Trim(),
                    PasswordHash = string.IsNullOrWhiteSpace(dto.Password) ? "Pass@123" : dto.Password,
                    IsActive = true,
                    CreatedBy = "usr-01",
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                    UpdatedBy = "usr-01",
                    UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
                };
                _db.Users.Add(user);
                createdAccounts.Add(user);

                var profile = new UserProfile
                {
                    Id = profileId,
                    UserId = userId,
                    Username = cleanUsername,
                    Name = cleanName,
                    Email = dto.Email?.Trim(),
                    Phone = dto.Phone?.Trim(),
                    Role = string.IsNullOrWhiteSpace(dto.Role) ? "Pick Operator" : dto.Role.Trim(),
                    Designation = string.IsNullOrWhiteSpace(dto.Designation) ? "Warehouse Operations" : dto.Designation.Trim(),
                    GroupId = dto.GroupId ?? "grp-03",
                    GroupName = dto.GroupName ?? "Warehouse Floor & Picking Operators Group",
                    Site = string.IsNullOrWhiteSpace(dto.Site) ? "CFS Bhiwandi" : dto.Site.Trim(),
                    Avatar = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
                    IsActive = true,
                    CreatedBy = "usr-01",
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                    UpdatedBy = "usr-01",
                    UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
                };
                _db.UserProfiles.Add(profile);
                createdProfiles.Add(profile);
            }

            if (!createdProfiles.Any())
            {
                return new BulkUserResultDto
                {
                    Success = false,
                    Message = "No valid new users were created (all usernames may already exist or contain invalid data).",
                    Count = 0
                };
            }

            await _db.SaveChangesAsync();
            await transaction.CommitAsync();

            return new BulkUserResultDto
            {
                Success = true,
                Message = $"Successfully created {createdProfiles.Count} user accounts and profiles.",
                Count = createdProfiles.Count,
                Data = createdProfiles
            };
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync();
            return new BulkUserResultDto
            {
                Success = false,
                Message = $"Bulk creation transaction failed: {ex.Message}",
                Count = 0
            };
        }
    }

    public async Task<bool> SoftDeleteProfileAsync(string id)
    {
        var profile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.Id == id);
        if (profile == null) return false;

        profile.IsActive = false;
        profile.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        if (!string.IsNullOrEmpty(profile.UserId))
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == profile.UserId);
            if (user != null)
            {
                user.IsActive = false;
                user.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            }
        }

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> SoftDeleteAccountAsync(string id)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user == null) return false;

        user.IsActive = false;
        user.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        var profile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == id);
        if (profile != null)
        {
            profile.IsActive = false;
            profile.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        await _db.SaveChangesAsync();
        return true;
    }
}
