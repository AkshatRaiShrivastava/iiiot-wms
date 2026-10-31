using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IUserService
{
    Task<IEnumerable<UserProfile>> GetAllProfilesAsync();
    Task<UserProfile?> GetProfileByIdAsync(string id);
    Task<UserProfile> CreateUserWithProfileAsync(UserProfile profile);
    Task<User> CreateUserAccountAsync(User user);
    Task<BulkUserResultDto> BulkCreateUsersAsync(List<BulkUserDto> dtos);
    Task<bool> SoftDeleteProfileAsync(string id);
    Task<bool> SoftDeleteAccountAsync(string id);
}
