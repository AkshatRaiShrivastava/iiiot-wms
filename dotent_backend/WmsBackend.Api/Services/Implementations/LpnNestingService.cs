using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class LpnNestingService : ILpnNestingService
{
    private readonly WmsDbContext _db;
    private readonly IInventoryTransactionService _txnService;

    public LpnNestingService(WmsDbContext db, IInventoryTransactionService txnService)
    {
        _db = db;
        _txnService = txnService;
    }

    public async Task<WmsLpnNestingHistory> NestLpnAsync(NestLpnRequestDto dto, string userId, string userName, string userRole)
    {
        // 1. De-activate any previous active nesting for this child container
        var existingActive = await _db.LpnNestingHistories
            .FirstOrDefaultAsync(h => h.ChildLpn == dto.ChildLpn && h.Status == "ACTIVE");
        if (existingActive != null)
        {
            existingActive.Status = "DISSOLVED";
            existingActive.Remarks = $"De-nested automatically to re-pack into parent {dto.ParentLpn}";
        }

        // 2. Create new active nesting record
        var nesting = new WmsLpnNestingHistory
        {
            Id = Guid.NewGuid().ToString(),
            ParentLpn = dto.ParentLpn,
            ChildLpn = dto.ChildLpn,
            Operation = "NEST_PACK",
            ParentContainerType = dto.ParentContainerType,
            ChildContainerType = dto.ChildContainerType,
            NestingLevel = dto.NestingLevel,
            SkuCode = dto.SkuCode,
            QtyContained = dto.QtyContained,
            Uom = dto.Uom,
            GrossWeightKg = dto.GrossWeightKg,
            WarehouseId = dto.WarehouseId,
            CurrentZone = dto.Zone,
            CurrentBin = dto.Bin,
            Status = "ACTIVE",
            PerformedByUserId = userId,
            PerformedByUserName = userName,
            PerformedByUserRole = userRole,
            Remarks = dto.Remarks ?? $"Nested {dto.ChildLpn} ({dto.ChildContainerType}) into {dto.ParentLpn} ({dto.ParentContainerType})",
            Timestamp = DateTime.UtcNow.ToString("o"),
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        };

        _db.LpnNestingHistories.Add(nesting);

        // 3. Update active inventory in Fuas to point to parent LPN
        var fuas = await _db.Fuas
            .Where(f => f.Code == dto.ChildLpn || f.ParentLpn == dto.ChildLpn)
            .ToListAsync();

        foreach (var fua in fuas)
        {
            fua.ParentLpn = dto.ParentLpn;
            if (!string.IsNullOrEmpty(dto.Zone)) fua.Zone = dto.Zone;
            if (!string.IsNullOrEmpty(dto.Bin)) fua.BinLocation = dto.Bin;
        }

        await _db.SaveChangesAsync();

        // 4. Log to inventory transaction history
        await _txnService.LogTransactionAsync(new WmsInventoryTransactionHistory
        {
            Id = Guid.NewGuid().ToString(),
            TransactionNumber = $"TXN-NEST-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}",
            TransactionDate = DateTime.UtcNow.ToString("o"),
            TransactionType = "CONTAINER_NEST",
            WarehouseId = dto.WarehouseId,
            SkuCode = dto.SkuCode ?? "MULTI-SKU",
            LpnNumber = dto.ParentLpn,
            FromZone = dto.Zone,
            FromBin = dto.Bin,
            ToZone = dto.Zone,
            ToBin = dto.Bin,
            BeforeQty = dto.QtyContained,
            DeltaQty = 0,
            AfterQty = dto.QtyContained,
            Uom = dto.Uom,
            ReferenceDocType = "CONTAINER_OPERATION",
            ReferenceDocNumber = dto.ParentLpn,
            ReasonCode = "LPN_PACKING",
            ReasonRemarks = $"Nested child container {dto.ChildLpn} into master container {dto.ParentLpn}",
            TransactedByUserId = userId,
            TransactedByUserName = userName,
            TransactedByUserRole = userRole,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        });

        return nesting;
    }

    public async Task<WmsLpnNestingHistory?> UnnestLpnAsync(UnnestLpnRequestDto dto, string userId, string userName, string userRole)
    {
        var active = await _db.LpnNestingHistories
            .FirstOrDefaultAsync(h => h.ParentLpn == dto.ParentLpn && h.ChildLpn == dto.ChildLpn && h.Status == "ACTIVE");

        if (active == null) return null;

        active.Status = "DISSOLVED";
        active.Remarks = dto.Remarks ?? $"Unnested / dissolved from parent {dto.ParentLpn} by {userName}";

        // Clear parent LPN on Fuas for the child
        var fuas = await _db.Fuas
            .Where(f => f.Code == dto.ChildLpn || f.ParentLpn == dto.ParentLpn)
            .ToListAsync();

        foreach (var fua in fuas)
        {
            if (fua.ParentLpn == dto.ParentLpn)
            {
                fua.ParentLpn = null;
            }
        }

        await _db.SaveChangesAsync();

        // Log unnest to transaction ledger
        await _txnService.LogTransactionAsync(new WmsInventoryTransactionHistory
        {
            Id = Guid.NewGuid().ToString(),
            TransactionNumber = $"TXN-UNNEST-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}",
            TransactionDate = DateTime.UtcNow.ToString("o"),
            TransactionType = "CONTAINER_UNNEST",
            WarehouseId = active.WarehouseId,
            SkuCode = active.SkuCode ?? "MULTI-SKU",
            LpnNumber = dto.ChildLpn,
            FromZone = active.CurrentZone,
            FromBin = active.CurrentBin,
            ToZone = active.CurrentZone,
            ToBin = active.CurrentBin,
            BeforeQty = active.QtyContained,
            DeltaQty = 0,
            AfterQty = active.QtyContained,
            Uom = active.Uom,
            ReferenceDocType = "CONTAINER_OPERATION",
            ReferenceDocNumber = dto.ParentLpn,
            ReasonCode = "LPN_UNPACKING",
            ReasonRemarks = $"Unpacked child container {dto.ChildLpn} from master container {dto.ParentLpn}",
            TransactedByUserId = userId,
            TransactedByUserName = userName,
            TransactedByUserRole = userRole,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        });

        return active;
    }

    public async Task<LpnNestingNodeDto?> GetLpnHierarchyAsync(string lpn)
    {
        var rootNestings = await _db.LpnNestingHistories
            .AsNoTracking()
            .Where(h => h.ParentLpn == lpn && h.Status == "ACTIVE")
            .ToListAsync();

        var rootFua = await _db.Fuas.AsNoTracking().FirstOrDefaultAsync(f => f.Code == lpn || f.ParentLpn == lpn);

        var rootNode = new LpnNestingNodeDto
        {
            Lpn = lpn,
            ContainerType = rootNestings.FirstOrDefault()?.ParentContainerType ?? "PLT",
            Level = 0,
            Status = "ACTIVE",
            SkuCode = rootFua?.SkuCode,
            Qty = rootNestings.Sum(n => n.QtyContained),
            Uom = rootNestings.FirstOrDefault()?.Uom ?? "Units",
            Zone = rootNestings.FirstOrDefault()?.CurrentZone ?? rootFua?.Zone,
            Bin = rootNestings.FirstOrDefault()?.CurrentBin ?? rootFua?.BinLocation
        };

        foreach (var nest in rootNestings)
        {
            var childNode = new LpnNestingNodeDto
            {
                Lpn = nest.ChildLpn,
                ContainerType = nest.ChildContainerType,
                Level = nest.NestingLevel,
                Status = nest.Status,
                SkuCode = nest.SkuCode,
                Qty = nest.QtyContained,
                Uom = nest.Uom,
                Zone = nest.CurrentZone,
                Bin = nest.CurrentBin
            };

            // Recursively search for sub-children
            var subChildren = await _db.LpnNestingHistories
                .AsNoTracking()
                .Where(h => h.ParentLpn == nest.ChildLpn && h.Status == "ACTIVE")
                .ToListAsync();

            foreach (var sub in subChildren)
            {
                childNode.Children.Add(new LpnNestingNodeDto
                {
                    Lpn = sub.ChildLpn,
                    ContainerType = sub.ChildContainerType,
                    Level = sub.NestingLevel,
                    Status = sub.Status,
                    SkuCode = sub.SkuCode,
                    Qty = sub.QtyContained,
                    Uom = sub.Uom,
                    Zone = sub.CurrentZone,
                    Bin = sub.CurrentBin
                });
            }

            rootNode.Children.Add(childNode);
        }

        return rootNode;
    }

    public async Task<List<WmsLpnNestingHistory>> GetNestingHistoryAsync(string? lpn, string? status, int page = 1, int pageSize = 50)
    {
        var query = _db.LpnNestingHistories.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(lpn))
        {
            query = query.Where(h => h.ParentLpn.Contains(lpn) || h.ChildLpn.Contains(lpn));
        }
        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(h => h.Status == status);
        }

        return await query
            .OrderByDescending(h => h.Timestamp)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
    }
}
