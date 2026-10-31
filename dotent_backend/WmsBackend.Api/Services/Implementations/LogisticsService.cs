using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class LogisticsService : ILogisticsService
{
    private readonly WmsDbContext _db;

    public LogisticsService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<TransportCompany>> GetAllTransportersAsync()
    {
        return await _db.Transporters.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<DriverItem>> GetAllDriversAsync()
    {
        return await _db.Drivers.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<WarehouseGate>> GetAllWarehouseGatesAsync()
    {
        return await _db.WarehouseGates.AsNoTracking().ToListAsync();
    }
}
