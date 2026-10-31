using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface ILpnNestingService
{
    Task<WmsLpnNestingHistory> NestLpnAsync(NestLpnRequestDto dto, string userId, string userName, string userRole);
    Task<WmsLpnNestingHistory?> UnnestLpnAsync(UnnestLpnRequestDto dto, string userId, string userName, string userRole);
    Task<LpnNestingNodeDto?> GetLpnHierarchyAsync(string lpn);
    Task<List<WmsLpnNestingHistory>> GetNestingHistoryAsync(string? lpn, string? status, int page = 1, int pageSize = 50);
}
