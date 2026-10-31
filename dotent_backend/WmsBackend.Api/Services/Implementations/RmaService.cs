using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class RmaService : IRmaService
{
    private readonly WmsDbContext _db;

    public RmaService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<List<WmsRmaHeader>> GetRmasAsync(string? status, string? clientId, string? warehouseId)
    {
        var query = _db.RmaHeaders
            .Include(r => r.Lines)
            .AsNoTracking()
            .Where(r => r.IsDeleted != true)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(r => r.Status == status);
        }
        if (!string.IsNullOrWhiteSpace(clientId))
        {
            query = query.Where(r => r.ClientId == clientId);
        }
        if (!string.IsNullOrWhiteSpace(warehouseId))
        {
            query = query.Where(r => r.WarehouseId == warehouseId);
        }

        return await query.OrderByDescending(r => r.CreatedAt).ToListAsync();
    }

    public async Task<WmsRmaHeader?> GetRmaByIdAsync(string id)
    {
        return await _db.RmaHeaders
            .Include(r => r.Lines)
            .FirstOrDefaultAsync(r => r.Id == id && r.IsDeleted != true);
    }

    public async Task<WmsRmaHeader> CreateRmaAsync(WmsRmaHeader header)
    {
        if (string.IsNullOrEmpty(header.Id))
        {
            header.Id = Guid.NewGuid().ToString();
        }
        if (string.IsNullOrEmpty(header.RmaNumber))
        {
            header.RmaNumber = $"RMA-{DateTime.UtcNow.Year}-{new Random().Next(1000, 9999)}";
        }
        if (string.IsNullOrEmpty(header.Status))
        {
            header.Status = "REQUESTED";
        }

        int lineNum = 1;
        foreach (var line in header.Lines)
        {
            if (string.IsNullOrEmpty(line.Id)) line.Id = Guid.NewGuid().ToString();
            line.RmaHeaderId = header.Id;
            line.LineNumber = lineNum++;
            if (string.IsNullOrEmpty(line.MaterialStatus)) line.MaterialStatus = "RETURNS_HOLD";
            if (string.IsNullOrEmpty(line.AssignedZone)) line.AssignedZone = "RETURN-ZONE";
        }

        header.TotalExpectedQty = header.Lines.Sum(l => l.ExpectedQty);
        header.TotalReceivedQty = 0;

        _db.RmaHeaders.Add(header);
        await _db.SaveChangesAsync();
        return header;
    }

    public async Task<WmsRmaHeader?> ApproveRmaAsync(string id, string authorizedBy)
    {
        var header = await _db.RmaHeaders.Include(r => r.Lines).FirstOrDefaultAsync(r => r.Id == id);
        if (header == null) return null;

        header.Status = "APPROVED";
        header.AuthorizedBy = authorizedBy;
        header.AuthorizedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        await _db.SaveChangesAsync();
        return header;
    }

    public async Task<WmsRmaHeader?> ReceiveRmaAsync(
        string id, 
        RmaReceiveRequestDto dto, 
        string userId, 
        string userName, 
        string userRole)
    {
        var header = await _db.RmaHeaders.Include(r => r.Lines).FirstOrDefaultAsync(r => r.Id == id);
        if (header == null) return null;

        if (!string.IsNullOrEmpty(dto.CarrierName)) header.CarrierName = dto.CarrierName;
        if (!string.IsNullOrEmpty(dto.TrackingNumber)) header.TrackingNumber = dto.TrackingNumber;

        foreach (var lineDto in dto.Lines)
        {
            var line = header.Lines.FirstOrDefault(l => l.Id == lineDto.LineId);
            if (line == null) continue;

            double prevReceived = line.ReceivedQty;
            line.ReceivedQty += lineDto.ReceivedQty;
            line.AcceptedQty += lineDto.AcceptedQty;
            line.RejectedQty += lineDto.RejectedQty;
            if (!string.IsNullOrEmpty(lineDto.BatchNumber)) line.BatchNumber = lineDto.BatchNumber;
            if (!string.IsNullOrEmpty(lineDto.AssignedZone)) line.AssignedZone = lineDto.AssignedZone;
            if (!string.IsNullOrEmpty(lineDto.AssignedBin)) line.AssignedBin = lineDto.AssignedBin;
            if (!string.IsNullOrEmpty(lineDto.Notes)) line.Notes = lineDto.Notes;
            line.MaterialStatus = "RETURNS_HOLD";

            // Automatically log an immutable audit transaction row into [Wms_Inventory_Transaction_History]
            var txn = new WmsInventoryTransactionHistory
            {
                Id = Guid.NewGuid().ToString(),
                TransactionNumber = $"TXN-RMA-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(10000, 99999)}",
                TransactionDate = DateTime.UtcNow.ToString("o"),
                TransactionType = "RMA_RECEIPT",
                WarehouseId = header.WarehouseId,
                WarehouseName = header.WarehouseName,
                SkuCode = line.SkuCode,
                SkuName = line.SkuName,
                BatchNumber = line.BatchNumber,
                ToZone = line.AssignedZone,
                ToBin = line.AssignedBin,
                FromStatus = null,
                ToStatus = "RETURNS_HOLD",
                BeforeQty = prevReceived,
                DeltaQty = lineDto.ReceivedQty,
                AfterQty = line.ReceivedQty,
                Uom = line.Uom,
                ReferenceDocType = "RMA",
                ReferenceDocNumber = header.RmaNumber,
                ReferenceLineId = line.Id,
                ReasonCode = "CUSTOMER_RETURN",
                ReasonRemarks = $"RMA Customer Return receipt for customer [{header.CustomerName}]. Original Order: [{header.OriginalOrderNumber}]",
                TransactedByUserId = userId,
                TransactedByUserName = userName,
                TransactedByUserRole = userRole,
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _db.InventoryTransactionHistories.Add(txn);
        }

        header.TotalReceivedQty = header.Lines.Sum(l => l.ReceivedQty);
        header.Status = header.TotalReceivedQty >= header.TotalExpectedQty ? "RECEIVED" : "PARTIALLY_RECEIVED";

        await _db.SaveChangesAsync();
        return header;
    }

    public async Task<WmsRmaLine?> DispositionRmaLineAsync(string lineId, string dispositionAction, string? notes)
    {
        var line = await _db.RmaLines.FirstOrDefaultAsync(l => l.Id == lineId);
        if (line == null) return null;

        line.DispositionAction = dispositionAction;
        if (!string.IsNullOrEmpty(notes)) line.Notes = notes;

        line.MaterialStatus = dispositionAction switch
        {
            "RESTOCK" => "AVAILABLE",
            "SCRAP" => "SCRAP",
            "REWORK" => "QUARANTINE",
            "RTV_VENDOR" => "RETURN_TO_VENDOR",
            _ => line.MaterialStatus
        };

        await _db.SaveChangesAsync();
        return line;
    }
}
