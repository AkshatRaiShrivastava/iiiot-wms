using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class LotGenealogyService : ILotGenealogyService
{
    private readonly WmsDbContext _db;
    private readonly IInventoryTransactionService _txnService;

    public LotGenealogyService(WmsDbContext db, IInventoryTransactionService txnService)
    {
        _db = db;
        _txnService = txnService;
    }

    public async Task<List<WmsLotGenealogy>> SplitLotAsync(LotSplitRequestDto dto, string userId, string userName, string userRole)
    {
        var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Id == dto.SourceFuaId || f.Lot == dto.ParentLotNumber);
        if (fua == null)
        {
            throw new ArgumentException($"Source inventory lot '{dto.ParentLotNumber}' not found in warehouse.");
        }

        double totalSplitRequested = dto.Splits.Sum(s => s.Qty);
        if (fua.Qty < totalSplitRequested)
        {
            throw new InvalidOperationException($"Insufficient lot balance. Available: {fua.Qty}, Requested Split: {totalSplitRequested}");
        }

        double parentBefore = fua.Qty;
        fua.Qty -= totalSplitRequested;
        double parentAfter = fua.Qty;

        string txnNum = $"LOT-SPLIT-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}";
        var records = new List<WmsLotGenealogy>();

        foreach (var split in dto.Splits)
        {
            // 1. Create genealogy record
            var genealogy = new WmsLotGenealogy
            {
                Id = Guid.NewGuid().ToString(),
                TransactionNumber = txnNum,
                TransactionType = "SPLIT",
                ParentLotNumber = dto.ParentLotNumber,
                ChildLotNumber = split.ChildLotNumber,
                SkuCode = dto.SkuCode,
                SkuName = fua.SkuDescription,
                ParentQtyBefore = parentBefore,
                ParentQtyDeducted = split.Qty,
                ParentQtyAfter = parentAfter,
                ChildQtyCreated = split.Qty,
                YieldLossQty = 0,
                Uom = fua.Uom,
                ParentExpiryDate = fua.Expiry,
                ChildExpiryDate = split.ExpiryDate ?? fua.Expiry,
                ParentTempReading = fua.TempReading,
                ChildTempReading = split.TempReading ?? fua.TempReading,
                ParentQualityStatus = fua.Status,
                ChildQualityStatus = fua.Status,
                ReasonCode = dto.ReasonCode,
                Remarks = dto.Remarks ?? $"Split {split.Qty} {fua.Uom} from parent lot {dto.ParentLotNumber} into {split.ChildLotNumber}",
                WarehouseId = dto.WarehouseId,
                PerformedByUserId = userId,
                PerformedByUserName = userName,
                PerformedByUserRole = userRole,
                Timestamp = DateTime.UtcNow.ToString("o"),
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _db.LotGenealogies.Add(genealogy);
            records.Add(genealogy);

            // 2. Create sub-lot Fua item
            var childFua = new FuaItem
            {
                Id = $"fua-{DateTime.UtcNow.Ticks}-{Random.Shared.Next(100, 999)}",
                Code = split.TargetLpn ?? $"{fua.Code}-S{split.ChildLotNumber[^3..]}",
                ClientId = fua.ClientId,
                ClientName = fua.ClientName,
                SkuId = fua.SkuId,
                SkuCode = fua.SkuCode,
                SkuDescription = fua.SkuDescription,
                Lot = split.ChildLotNumber,
                ParentLot = dto.ParentLotNumber,
                Expiry = split.ExpiryDate ?? fua.Expiry,
                Qty = split.Qty,
                Uom = fua.Uom,
                BinLocation = split.TargetBin ?? fua.BinLocation,
                Zone = split.TargetZone ?? fua.Zone,
                Site = fua.Site,
                TempReading = split.TempReading ?? fua.TempReading,
                Status = fua.Status,
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                CreatedBy = userId,
                PoNumber = fua.PoNumber,
                ParentLpn = split.TargetLpn ?? fua.ParentLpn
            };

            _db.Fuas.Add(childFua);

            // 3. Log to inventory transaction ledger
            await _txnService.LogTransactionAsync(new WmsInventoryTransactionHistory
            {
                Id = Guid.NewGuid().ToString(),
                TransactionNumber = $"TXN-SPLIT-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}",
                TransactionDate = DateTime.UtcNow.ToString("o"),
                TransactionType = "LOT_SPLIT",
                WarehouseId = dto.WarehouseId,
                SkuCode = dto.SkuCode,
                SkuName = fua.SkuDescription,
                BatchNumber = split.ChildLotNumber,
                FromZone = fua.Zone,
                FromBin = fua.BinLocation,
                ToZone = split.TargetZone ?? fua.Zone,
                ToBin = split.TargetBin ?? fua.BinLocation,
                BeforeQty = parentBefore,
                DeltaQty = split.Qty,
                AfterQty = split.Qty,
                Uom = fua.Uom,
                ReferenceDocType = "LOT_TRANSFORMATION",
                ReferenceDocNumber = txnNum,
                ReasonCode = dto.ReasonCode,
                ReasonRemarks = $"Sub-lot {split.ChildLotNumber} split from {dto.ParentLotNumber}",
                TransactedByUserId = userId,
                TransactedByUserName = userName,
                TransactedByUserRole = userRole,
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            });
        }

        await _db.SaveChangesAsync();
        return records;
    }

    public async Task<WmsLotGenealogy> MergeLotsAsync(LotMergeRequestDto dto, string userId, string userName, string userRole)
    {
        if (dto.Sources == null || dto.Sources.Count < 2)
        {
            throw new ArgumentException("Lot merge requires at least 2 source lots.");
        }

        string txnNum = $"LOT-MERGE-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}";
        double totalMergedQty = 0;
        string? strictestExpiry = null;
        FuaItem? sampleFua = null;

        var sourceFuas = new List<(FuaItem fua, double qty)>();

        foreach (var src in dto.Sources)
        {
            var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Id == src.FuaId || f.Lot == src.LotNumber);
            if (fua == null)
            {
                throw new ArgumentException($"Source lot '{src.LotNumber}' not found.");
            }
            if (fua.Qty < src.QtyToMerge)
            {
                throw new InvalidOperationException($"Insufficient balance in lot '{src.LotNumber}'. Available: {fua.Qty}, Requested: {src.QtyToMerge}");
            }
            if (fua.Status == "QUARANTINE" || fua.Status == "REJECTED")
            {
                throw new InvalidOperationException($"Cannot merge lot '{src.LotNumber}' because quality status is '{fua.Status}'.");
            }

            fua.Qty -= src.QtyToMerge;
            totalMergedQty += src.QtyToMerge;
            sampleFua = fua;

            // FIFO strict rule: adopt earliest expiry date
            if (strictestExpiry == null || string.Compare(fua.Expiry, strictestExpiry) < 0)
            {
                strictestExpiry = fua.Expiry;
            }

            sourceFuas.Add((fua, src.QtyToMerge));
        }

        WmsLotGenealogy? lastRecord = null;

        foreach (var (fua, qty) in sourceFuas)
        {
            var record = new WmsLotGenealogy
            {
                Id = Guid.NewGuid().ToString(),
                TransactionNumber = txnNum,
                TransactionType = "MERGE",
                ParentLotNumber = fua.Lot,
                ChildLotNumber = dto.ResultantLotNumber,
                SkuCode = dto.SkuCode,
                SkuName = sampleFua?.SkuDescription,
                ParentQtyBefore = fua.Qty + qty,
                ParentQtyDeducted = qty,
                ParentQtyAfter = fua.Qty,
                ChildQtyCreated = totalMergedQty,
                YieldLossQty = 0,
                Uom = fua.Uom,
                ParentExpiryDate = fua.Expiry,
                ChildExpiryDate = strictestExpiry,
                ParentQualityStatus = fua.Status,
                ChildQualityStatus = "APPROVED",
                ReasonCode = dto.ReasonCode,
                Remarks = dto.Remarks ?? $"Merged {qty} {fua.Uom} from lot {fua.Lot} into consolidated lot {dto.ResultantLotNumber}",
                WarehouseId = dto.WarehouseId,
                PerformedByUserId = userId,
                PerformedByUserName = userName,
                PerformedByUserRole = userRole,
                Timestamp = DateTime.UtcNow.ToString("o"),
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };

            _db.LotGenealogies.Add(record);
            lastRecord = record;
        }

        // Create the consolidated target FUA
        var mergedFua = new FuaItem
        {
            Id = $"fua-{DateTime.UtcNow.Ticks}-{Random.Shared.Next(100, 999)}",
            Code = dto.TargetLpn ?? $"LPN-MERGED-{dto.ResultantLotNumber}",
            ClientId = sampleFua?.ClientId ?? "cli-01",
            ClientName = sampleFua?.ClientName ?? "Standard Client",
            SkuId = sampleFua?.SkuId ?? "sku-01",
            SkuCode = dto.SkuCode,
            SkuDescription = sampleFua?.SkuDescription ?? "Consolidated SKU",
            Lot = dto.ResultantLotNumber,
            ParentLot = string.Join(",", dto.Sources.Select(s => s.LotNumber)),
            Expiry = strictestExpiry ?? sampleFua?.Expiry ?? "2027-12-31",
            Qty = totalMergedQty,
            Uom = sampleFua?.Uom ?? "Units",
            BinLocation = dto.TargetBin ?? sampleFua?.BinLocation ?? "BIN-MERGE-01",
            Zone = dto.TargetZone ?? sampleFua?.Zone ?? "CONSOLIDATION-ZONE",
            Site = sampleFua?.Site ?? "CFS Bhiwandi",
            Status = "Available",
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            CreatedBy = userId,
            ParentLpn = dto.TargetLpn
        };

        _db.Fuas.Add(mergedFua);
        await _db.SaveChangesAsync();

        // Log merge to inventory transaction history
        await _txnService.LogTransactionAsync(new WmsInventoryTransactionHistory
        {
            Id = Guid.NewGuid().ToString(),
            TransactionNumber = $"TXN-MERGE-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}",
            TransactionDate = DateTime.UtcNow.ToString("o"),
            TransactionType = "LOT_MERGE",
            WarehouseId = dto.WarehouseId,
            SkuCode = dto.SkuCode,
            SkuName = sampleFua?.SkuDescription,
            BatchNumber = dto.ResultantLotNumber,
            ToZone = mergedFua.Zone,
            ToBin = mergedFua.BinLocation,
            BeforeQty = 0,
            DeltaQty = totalMergedQty,
            AfterQty = totalMergedQty,
            Uom = mergedFua.Uom,
            ReferenceDocType = "LOT_TRANSFORMATION",
            ReferenceDocNumber = txnNum,
            ReasonCode = dto.ReasonCode,
            ReasonRemarks = $"Consolidated {sourceFuas.Count} source lots into new lot {dto.ResultantLotNumber}",
            TransactedByUserId = userId,
            TransactedByUserName = userName,
            TransactedByUserRole = userRole,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        });

        return lastRecord!;
    }

    public async Task<LotGenealogyTraceResultDto> TraceLotAsync(string lotNumber)
    {
        // 1. Upstream ancestors (Where did this lot come from?)
        var upstream = await _db.LotGenealogies
            .AsNoTracking()
            .Where(g => g.ChildLotNumber == lotNumber)
            .OrderBy(g => g.Timestamp)
            .ToListAsync();

        // 2. Downstream descendants (Where did this lot go?)
        var downstream = await _db.LotGenealogies
            .AsNoTracking()
            .Where(g => g.ParentLotNumber == lotNumber)
            .OrderBy(g => g.Timestamp)
            .ToListAsync();

        // 3. Active inventory locations for this lot and any descendants
        var allRelatedLots = new HashSet<string> { lotNumber };
        foreach (var u in upstream) allRelatedLots.Add(u.ParentLotNumber);
        foreach (var d in downstream) allRelatedLots.Add(d.ChildLotNumber);

        var activeFuas = await _db.Fuas
            .AsNoTracking()
            .Where(f => allRelatedLots.Contains(f.Lot) && f.Qty > 0)
            .ToListAsync();

        return new LotGenealogyTraceResultDto
        {
            TargetLotNumber = lotNumber,
            SkuCode = upstream.FirstOrDefault()?.SkuCode ?? downstream.FirstOrDefault()?.SkuCode ?? "UNKNOWN",
            UpstreamAncestors = upstream,
            DownstreamDescendants = downstream,
            ActiveInventoryLocations = activeFuas
        };
    }

    public async Task<List<WmsLotGenealogy>> GetGenealogyHistoryAsync(string? lotNumber, string? skuCode, string? type, int page = 1, int pageSize = 50)
    {
        var query = _db.LotGenealogies.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(lotNumber))
        {
            query = query.Where(g => g.ParentLotNumber.Contains(lotNumber) || g.ChildLotNumber.Contains(lotNumber));
        }
        if (!string.IsNullOrWhiteSpace(skuCode))
        {
            query = query.Where(g => g.SkuCode == skuCode);
        }
        if (!string.IsNullOrWhiteSpace(type))
        {
            query = query.Where(g => g.TransactionType == type);
        }

        return await query
            .OrderByDescending(g => g.Timestamp)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();
    }
}
