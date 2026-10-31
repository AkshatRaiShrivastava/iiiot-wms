using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IInventoryService
{
    Task<IEnumerable<SkuItem>> GetAllSkusAsync();
    Task<IEnumerable<FuaItem>> GetAllFuasAsync();
    Task<IEnumerable<LocationNode>> GetAllLocationsAsync();
    Task<IEnumerable<CycleCountVariance>> GetAllCycleVariancesAsync();
    Task<IEnumerable<ItemWiseInventoryDto>> GetItemWiseInventoryAsync(string? site = null);
}
