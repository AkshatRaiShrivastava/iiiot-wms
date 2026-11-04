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

    public async Task<UserProfile> CreateUserWithProfileAsync(UserProfile profile)
    {
        if (string.IsNullOrWhiteSpace(profile.Username) || string.IsNullOrWhiteSpace(profile.Name))
        {
            throw new ArgumentException("Username and Name are required.");
        }

        if (!string.IsNullOrWhiteSpace(profile.Email))
        {
            var emailRegex = new System.Text.RegularExpressions.Regex(@"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$");
            if (!emailRegex.IsMatch(profile.Email.Trim()))
            {
                throw new ArgumentException($"Invalid Email address format: '{profile.Email}'.");
            }
        }

        if (!string.IsNullOrWhiteSpace(profile.Phone))
        {
            var cleanPhone = System.Text.RegularExpressions.Regex.Replace(profile.Phone, @"[\s\-\(\)\.]", "");
            var phoneRegex = new System.Text.RegularExpressions.Regex(@"^(?:\+91|0)?[6-9]\d{9}$|^\+?[1-9]\d{7,14}$");
            if (!phoneRegex.IsMatch(cleanPhone))
            {
                throw new ArgumentException($"Invalid Phone number format: '{profile.Phone}'. Must be a valid 10-digit mobile number.");
            }
        }

        var cleanUsername = profile.Username.Trim();
        var cleanName = profile.Name.Trim();

        // 1. Check if core User already exists in dbo.Users by Username or UserId
        var existingUser = await _db.Users.FirstOrDefaultAsync(u => 
            (!string.IsNullOrEmpty(profile.UserId) && u.Id == profile.UserId) ||
            u.Username.ToLower() == cleanUsername.ToLower());

        string resolvedUserId;

        if (existingUser != null)
        {
            resolvedUserId = existingUser.Id;
            // Synchronize details
            existingUser.Name = cleanName;
            if (!string.IsNullOrEmpty(profile.Email)) existingUser.Email = profile.Email.Trim();
            if (!string.IsNullOrEmpty(profile.Phone)) existingUser.Phone = profile.Phone.Trim();
            if (profile.CompanyId != null) existingUser.CompanyId = profile.CompanyId;
            if (profile.WarehouseId != null) existingUser.WarehouseId = profile.WarehouseId;
        }
        else
        {
            // 2. Insert into dbo.Users FIRST (Core Identity & Authentication)
            resolvedUserId = !string.IsNullOrWhiteSpace(profile.UserId) 
                ? profile.UserId 
                : $"usr-{DateTime.UtcNow.Ticks.ToString()[^5..]}-{Random.Shared.Next(100, 999)}";

            var newUser = new User
            {
                Id = resolvedUserId,
                Username = cleanUsername,
                Name = cleanName,
                Email = profile.Email?.Trim(),
                Phone = profile.Phone?.Trim(),
                PasswordHash = !string.IsNullOrWhiteSpace(profile.PasswordHash) ? profile.PasswordHash : "Pass@123",
                IsActive = profile.IsActive,
                TfaEnabled = profile.TfaEnabled,
                CompanyId = profile.CompanyId ?? "COMP-1000",
                WarehouseId = profile.WarehouseId ?? "1"
            };

            _db.Users.Add(newUser);
            await _db.SaveChangesAsync();
        }

        // 3. Link UserProfile.UserId -> Users.Id (Foreign Key strictly maintained!)
        profile.UserId = resolvedUserId;
        profile.Username = cleanUsername;
        profile.Name = cleanName;
        if (string.IsNullOrWhiteSpace(profile.Id))
        {
            profile.Id = $"prof-{DateTime.UtcNow.Ticks.ToString()[^5..]}-{Random.Shared.Next(100, 999)}";
        }

        var existingProfile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.Id == profile.Id || p.UserId == resolvedUserId);
        if (existingProfile != null)
        {
            existingProfile.Name = cleanName;
            existingProfile.Designation = profile.Designation;
            existingProfile.Role = profile.Role;
            existingProfile.GroupId = profile.GroupId;
            existingProfile.GroupName = profile.GroupName;
            existingProfile.Site = profile.Site;
            existingProfile.CompanyId = profile.CompanyId;
            existingProfile.CompanyName = profile.CompanyName;
            existingProfile.WarehouseId = profile.WarehouseId;
            existingProfile.Avatar = profile.Avatar ?? existingProfile.Avatar;
            existingProfile.IsActive = profile.IsActive;
        }
        else
        {
            _db.UserProfiles.Add(profile);
        }

        await _db.SaveChangesAsync();
        return profile;
    }

    public async Task<User> CreateUserAccountAsync(User user)
    {
        if (string.IsNullOrWhiteSpace(user.Username) || string.IsNullOrWhiteSpace(user.Name))
        {
            throw new ArgumentException("Username and Name are required.");
        }

        var cleanUsername = user.Username.Trim();
        var cleanName = user.Name.Trim();

        var existingUser = await _db.Users.FirstOrDefaultAsync(u => u.Id == user.Id || u.Username.ToLower() == cleanUsername.ToLower());
        if (existingUser != null)
        {
            existingUser.Name = cleanName;
            existingUser.Email = user.Email;
            existingUser.Phone = user.Phone;
            existingUser.IsActive = user.IsActive;
            existingUser.TfaEnabled = user.TfaEnabled;
            existingUser.CompanyId = user.CompanyId;
            existingUser.WarehouseId = user.WarehouseId;
            await _db.SaveChangesAsync();
            return existingUser;
        }

        if (string.IsNullOrWhiteSpace(user.Id))
        {
            user.Id = $"usr-{DateTime.UtcNow.Ticks.ToString()[^5..]}-{Random.Shared.Next(100, 999)}";
        }

        // 1. Save user to dbo.Users FIRST
        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        // 2. Ensure matching UserProfile exists in dbo.UserProfiles with FK link!
        var existingProfile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == user.Id || p.Username.ToLower() == cleanUsername.ToLower());
        if (existingProfile == null)
        {
            var profile = new UserProfile
            {
                Id = $"prof-{DateTime.UtcNow.Ticks.ToString()[^5..]}-{Random.Shared.Next(100, 999)}",
                UserId = user.Id,
                Username = cleanUsername,
                Name = cleanName,
                Email = user.Email,
                Phone = user.Phone,
                Designation = "Warehouse Operations",
                Role = "Pick Operator",
                GroupId = "grp-03",
                GroupName = "Warehouse Floor & Picking Operators Group",
                Site = "CFS Bhiwandi",
                CompanyId = user.CompanyId ?? "COMP-1000",
                CompanyName = "CFS Global Cold Logistics Corp",
                WarehouseId = user.WarehouseId ?? "1",
                IsActive = user.IsActive,
                TfaEnabled = user.TfaEnabled
            };
            _db.UserProfiles.Add(profile);
            await _db.SaveChangesAsync();
        }

        return user;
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
                    IsActive = true
                };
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
                    IsActive = true
                };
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

            // Step 1: Save Users in dbo.Users FIRST
            _db.Users.AddRange(createdAccounts);
            await _db.SaveChangesAsync();

            // Step 2: Save UserProfiles in dbo.UserProfiles SECOND with valid FK
            _db.UserProfiles.AddRange(createdProfiles);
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
