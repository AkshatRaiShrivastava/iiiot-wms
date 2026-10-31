using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class InboundService : IInboundService
{
    private readonly WmsDbContext _db;

    public InboundService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<GrnItem>> GetAllGrnsAsync()
    {
        return await _db.Grns.Include(g => g.LineItems).Include(g => g.Pallets).AsNoTracking().ToListAsync();
    }

    public async Task<GrnItem?> GetGrnByIdAsync(string id)
    {
        return await _db.Grns.Include(g => g.LineItems).Include(g => g.Pallets).FirstOrDefaultAsync(g => g.Id == id);
    }

    public async Task<IEnumerable<PurchaseOrder>> GetAllPurchaseOrdersAsync()
    {
        return await _db.PurchaseOrders.Include(p => p.LineItems).AsNoTracking().ToListAsync();
    }

    public async Task<PurchaseOrder?> GetPurchaseOrderByIdAsync(string id)
    {
        return await _db.PurchaseOrders.Include(p => p.LineItems).FirstOrDefaultAsync(p => p.Id == id);
    }

    public async Task<IEnumerable<AsnNotice>> GetAllAsnNoticesAsync()
    {
        return await _db.AsnNotices.Include(a => a.Items).AsNoTracking().ToListAsync();
    }

    public async Task<AsnNotice?> GetAsnNoticeByIdAsync(string id)
    {
        return await _db.AsnNotices.Include(a => a.Items).FirstOrDefaultAsync(a => a.Id == id);
    }
}
