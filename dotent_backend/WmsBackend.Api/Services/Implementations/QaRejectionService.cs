using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class QaRejectionService : IQaRejectionService
{
    private readonly WmsDbContext _db;

    public QaRejectionService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<List<WmsQaRejectionDetail>> GetRejectionsAsync(string? grnId, string? skuCode, string? status)
    {
        var query = _db.QaRejectionDetails.AsNoTracking().Where(r => r.IsDeleted != true).AsQueryable();

        if (!string.IsNullOrWhiteSpace(grnId))
        {
            query = query.Where(r => r.GrnId == grnId);
        }
        if (!string.IsNullOrWhiteSpace(skuCode))
        {
            query = query.Where(r => r.SkuCode == skuCode);
        }
        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(r => r.Status == status);
        }

        return await query.OrderByDescending(r => r.InspectionDate).ToListAsync();
    }

    public async Task<WmsQaRejectionDetail?> GetByIdAsync(string id)
    {
        return await _db.QaRejectionDetails.FirstOrDefaultAsync(r => r.Id == id && r.IsDeleted != true);
    }

    public async Task<WmsQaRejectionDetail> CreateRejectionAsync(WmsQaRejectionDetail entity)
    {
        if (string.IsNullOrEmpty(entity.Id))
        {
            entity.Id = Guid.NewGuid().ToString();
        }
        if (string.IsNullOrEmpty(entity.InspectionDate))
        {
            entity.InspectionDate = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        _db.QaRejectionDetails.Add(entity);
        await _db.SaveChangesAsync();
        return entity;
    }

    public async Task<WmsQaRejectionDetail?> UpdateStatusAsync(string id, string newStatus, string? remarks)
    {
        var item = await _db.QaRejectionDetails.FirstOrDefaultAsync(r => r.Id == id);
        if (item == null) return null;

        item.Status = newStatus;
        if (!string.IsNullOrEmpty(remarks))
        {
            item.Remarks = string.IsNullOrEmpty(item.Remarks) 
                ? remarks 
                : $"{item.Remarks} | {remarks}";
        }

        await _db.SaveChangesAsync();
        return item;
    }

    public async Task<QcDispositionRecord?> RouteToDispositionAsync(
        string rejectionId, 
        string action, 
        string reason, 
        string site, 
        string userId, 
        string userName)
    {
        var rej = await _db.QaRejectionDetails.FirstOrDefaultAsync(r => r.Id == rejectionId);
        if (rej == null) return null;

        var disposition = new QcDispositionRecord
        {
            Id = Guid.NewGuid().ToString(),
            FuaId = rej.FuaId,
            FuaCode = rej.FuaId ?? rej.GrnId,
            SkuCode = rej.SkuCode,
            Description = rej.SkuName ?? $"QA Rejected: {rej.DefectCode}",
            Lot = rej.LotNumber ?? rej.BatchNumber ?? "N/A",
            Qty = rej.RejectedQty,
            Uom = rej.Uom,
            ClientName = "Standard Client",
            OriginalZone = "QC-INSPECTION",
            Action = action, // "RTV (Return to Vendor)", "Scrap / Dispose", "Quarantine / Re-inspect", "Re-pack / Re-label"
            Reason = string.IsNullOrEmpty(reason) ? $"[{rej.DefectCode}] {rej.Remarks}" : reason,
            CertOrRmaNumber = $"QA-DISP-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(1000, 9999)}",
            CarrierOrNotes = $"Routed from QA Rejection Detail [{rej.Id}]. Severity: {rej.DefectSeverity}",
            ActionDate = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            ActionBy = userName,
            Site = site,
            DispositionByUserId = userId
        };

        _db.QcDispositions.Add(disposition);

        rej.Status = "DISPOSITIONED";
        rej.DispositionRecordId = disposition.Id;

        await _db.SaveChangesAsync();
        return disposition;
    }
}
