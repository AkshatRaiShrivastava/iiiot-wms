using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class InventoryTransactionService : IInventoryTransactionService
{
    private readonly WmsDbContext _db;

    public InventoryTransactionService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<WmsInventoryTransactionHistory> LogTransactionAsync(WmsInventoryTransactionHistory txn)
    {
        if (string.IsNullOrEmpty(txn.TransactionNumber))
        {
            txn.TransactionNumber = $"TXN-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(10000, 99999)}";
        }
        if (string.IsNullOrEmpty(txn.TransactionDate))
        {
            txn.TransactionDate = DateTime.UtcNow.ToString("o");
        }
        if (string.IsNullOrEmpty(txn.CreatedAt))
        {
            txn.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        _db.InventoryTransactionHistories.Add(txn);
        await _db.SaveChangesAsync();
        return txn;
    }

    public async Task<WmsInventoryTransactionHistory> RecordDesktopAdjustmentAsync(
        DesktopInventoryAdjustmentDto dto, 
        string userId, 
        string userName, 
        string userRole)
    {
        double beforeQty = 0;
        double afterQty = dto.NewQty;

        if (string.Equals(dto.TargetEntity, "Fua", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrEmpty(dto.EntityId))
        {
            var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Id == dto.EntityId);
            if (fua != null)
            {
                beforeQty = fua.Qty;
                fua.Qty = dto.NewQty;
                if (string.IsNullOrEmpty(dto.SkuCode)) dto.SkuCode = fua.SkuCode;
                if (string.IsNullOrEmpty(dto.BatchNumber)) dto.BatchNumber = fua.Lot;
                if (string.IsNullOrEmpty(dto.Zone)) dto.Zone = fua.Zone;
                if (string.IsNullOrEmpty(dto.Bin)) dto.Bin = fua.BinLocation;
                if (string.IsNullOrEmpty(dto.LpnNumber)) dto.LpnNumber = fua.ParentLpn;
            }
        }
        else if (string.Equals(dto.TargetEntity, "GrnLineItem", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrEmpty(dto.EntityId))
        {
            var line = await _db.GrnLineItems.FirstOrDefaultAsync(l => l.Id == dto.EntityId);
            if (line != null)
            {
                beforeQty = line.ReceivedQty;
                line.ReceivedQty = dto.NewQty;
                if (string.IsNullOrEmpty(dto.SkuCode)) dto.SkuCode = line.SkuCode;
                if (string.IsNullOrEmpty(dto.BatchNumber)) dto.BatchNumber = line.Lot;
            }
        }

        double deltaQty = afterQty - beforeQty;

        var txn = new WmsInventoryTransactionHistory
        {
            Id = Guid.NewGuid().ToString(),
            TransactionNumber = $"TXN-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(10000, 99999)}",
            TransactionDate = DateTime.UtcNow.ToString("o"),
            TransactionType = "MANUAL_CORRECTION",
            WarehouseId = dto.WarehouseId ?? "WH-MAIN",
            WarehouseName = dto.WarehouseName,
            SkuCode = dto.SkuCode,
            BatchNumber = dto.BatchNumber,
            LpnNumber = dto.LpnNumber,
            FromZone = dto.Zone,
            FromBin = dto.Bin,
            ToZone = dto.Zone,
            ToBin = dto.Bin,
            BeforeQty = beforeQty,
            DeltaQty = deltaQty,
            AfterQty = afterQty,
            ReferenceDocType = "DESKTOP_CORRECTION",
            ReferenceDocNumber = dto.ReferenceDocNumber ?? $"ADJ-{DateTime.UtcNow:yyyyMMddHHmm}",
            ReferenceLineId = dto.EntityId,
            ReasonCode = string.IsNullOrEmpty(dto.ReasonCode) ? "CLERICAL_MISTAKE" : dto.ReasonCode,
            ReasonRemarks = dto.ReasonRemarks,
            TransactedByUserId = userId,
            TransactedByUserName = userName,
            TransactedByUserRole = userRole,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        };

        _db.InventoryTransactionHistories.Add(txn);
        await _db.SaveChangesAsync();
        return txn;
    }

    public async Task<List<WmsInventoryTransactionHistory>> GetTransactionsAsync(
        string? skuCode, 
        string? docType, 
        string? docNumber, 
        string? warehouseId, 
        int page = 1, 
        int pageSize = 50)
    {
        var query = _db.InventoryTransactionHistories.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(skuCode))
        {
            query = query.Where(t => t.SkuCode == skuCode);
        }
        if (!string.IsNullOrWhiteSpace(docType))
        {
            query = query.Where(t => t.ReferenceDocType == docType);
        }
        if (!string.IsNullOrWhiteSpace(docNumber))
        {
            query = query.Where(t => t.ReferenceDocNumber == docNumber);
        }
        if (!string.IsNullOrWhiteSpace(warehouseId))
        {
            query = query.Where(t => t.WarehouseId == warehouseId);
        }

        return await query
            .OrderByDescending(t => t.TransactionDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
    }

    public async Task<WmsInventoryTransactionHistory?> ReverseTransactionAsync(
        string transactionId, 
        string reasonRemarks, 
        string userId, 
        string userName, 
        string userRole)
    {
        var original = await _db.InventoryTransactionHistories.FirstOrDefaultAsync(t => t.Id == transactionId);
        if (original == null) return null;

        // Invert delta
        double reversalDelta = -original.DeltaQty;
        double newAfterQty = original.AfterQty + reversalDelta;

        // Restore target entity if it was a Fua or GrnLineItem
        if (original.ReferenceDocType == "DESKTOP_CORRECTION" && !string.IsNullOrEmpty(original.ReferenceLineId))
        {
            var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Id == original.ReferenceLineId);
            if (fua != null)
            {
                fua.Qty += reversalDelta;
            }
            else
            {
                var line = await _db.GrnLineItems.FirstOrDefaultAsync(l => l.Id == original.ReferenceLineId);
                if (line != null)
                {
                    line.ReceivedQty += reversalDelta;
                }
            }
        }

        var reversalTxn = new WmsInventoryTransactionHistory
        {
            Id = Guid.NewGuid().ToString(),
            TransactionNumber = $"TXN-REV-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(10000, 99999)}",
            TransactionDate = DateTime.UtcNow.ToString("o"),
            TransactionType = "REVERSAL",
            WarehouseId = original.WarehouseId,
            WarehouseName = original.WarehouseName,
            SkuCode = original.SkuCode,
            SkuName = original.SkuName,
            BatchNumber = original.BatchNumber,
            LpnNumber = original.LpnNumber,
            FromZone = original.ToZone,
            FromBin = original.ToBin,
            ToZone = original.FromZone,
            ToBin = original.FromBin,
            BeforeQty = original.AfterQty,
            DeltaQty = reversalDelta,
            AfterQty = newAfterQty,
            ReferenceDocType = original.ReferenceDocType,
            ReferenceDocNumber = original.ReferenceDocNumber,
            ReferenceLineId = original.ReferenceLineId,
            ReasonCode = "REVERSAL",
            ReasonRemarks = reasonRemarks,
            TransactedByUserId = userId,
            TransactedByUserName = userName,
            TransactedByUserRole = userRole,
            IsReversal = true,
            ReversedTransactionId = original.Id,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        };

        _db.InventoryTransactionHistories.Add(reversalTxn);
        await _db.SaveChangesAsync();
        return reversalTxn;
    }
}
