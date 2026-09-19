using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class OutboundService : IOutboundService
{
    private readonly WmsDbContext _db;

    public OutboundService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<WaveItem>> GetAllWavesAsync()
    {
        return await _db.Waves.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<OrderItem>> GetAllOrdersAsync()
    {
        return await _db.Orders.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<PickTask>> GetAllPickTasksAsync()
    {
        return await _db.PickTasks.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<PutawayTask>> GetAllPutawayTasksAsync()
    {
        return await _db.PutawayTasks.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<DispatchItem>> GetAllDispatchesAsync()
    {
        return await _db.Dispatches.AsNoTracking().ToListAsync();
    }
}
