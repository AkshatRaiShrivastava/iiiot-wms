using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class InventoryService : IInventoryService
{
    private readonly WmsDbContext _db;

    public InventoryService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<SkuItem>> GetAllSkusAsync()
    {
        return await _db.Skus.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<FuaItem>> GetAllFuasAsync()
    {
        return await _db.Fuas.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<LocationNode>> GetAllLocationsAsync()
    {
        return await _db.Locations.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<CycleCountVariance>> GetAllCycleVariancesAsync()
    {
        return await _db.CycleVariances.AsNoTracking().ToListAsync();
    }
}
