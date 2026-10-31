using System.ComponentModel.DataAnnotations.Schema;

namespace WmsBackend.Api.Models;

[Table("WmsLpnNestingHistory")]
public class WmsLpnNestingHistory
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string ParentLpn { get; set; } = string.Empty;
    public string ChildLpn { get; set; } = string.Empty;
    public string Operation { get; set; } = "NEST_PACK"; // NEST_PACK, UNNEST_UNPACK, CONSOLIDATE, DISSOLVE
    public string ParentContainerType { get; set; } = "PLT"; // PLT, CNT, TOT, DRM
    public string ChildContainerType { get; set; } = "TOT";  // TOT, CTN, BAG, DRM
    public int NestingLevel { get; set; } = 1;
    public string? SkuCode { get; set; }
    public double QtyContained { get; set; }
    public string Uom { get; set; } = "Units";
    public double? GrossWeightKg { get; set; }
    public double? TareWeightKg { get; set; }
    public string WarehouseId { get; set; } = string.Empty;
    public string? CurrentZone { get; set; }
    public string? CurrentBin { get; set; }
    public string Status { get; set; } = "ACTIVE"; // ACTIVE, DISSOLVED
    public string? PerformedByUserId { get; set; }
    public string PerformedByUserName { get; set; } = string.Empty;
    public string PerformedByUserRole { get; set; } = string.Empty;
    public string? Remarks { get; set; }
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
}

[Table("WmsLotGenealogy")]
public class WmsLotGenealogy
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string TransactionNumber { get; set; } = string.Empty;
    public string TransactionType { get; set; } = "SPLIT"; // SPLIT, MERGE, DILUTION, REGRADE
    public string ParentLotNumber { get; set; } = string.Empty;
    public string ChildLotNumber { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuName { get; set; }
    public double ParentQtyBefore { get; set; }
    public double ParentQtyDeducted { get; set; }
    public double ParentQtyAfter { get; set; }
    public double ChildQtyCreated { get; set; }
    public double YieldLossQty { get; set; }
    public string Uom { get; set; } = "Units";
    public string? ParentExpiryDate { get; set; }
    public string? ChildExpiryDate { get; set; }
    public double? ParentTempReading { get; set; }
    public double? ChildTempReading { get; set; }
    public string? ParentQualityStatus { get; set; } = "APPROVED";
    public string? ChildQualityStatus { get; set; } = "APPROVED";
    public string ReasonCode { get; set; } = "COLD_CHAIN_SUB_BATCHING";
    public string? Remarks { get; set; }
    public string WarehouseId { get; set; } = string.Empty;
    public string? PerformedByUserId { get; set; }
    public string PerformedByUserName { get; set; } = string.Empty;
    public string PerformedByUserRole { get; set; } = string.Empty;
    public string Timestamp { get; set; } = DateTime.UtcNow.ToString("o");
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
}

// DTOs for LPN Nesting
public class NestLpnRequestDto
{
    public string ParentLpn { get; set; } = string.Empty;
    public string ChildLpn { get; set; } = string.Empty;
    public string ParentContainerType { get; set; } = "PLT";
    public string ChildContainerType { get; set; } = "TOT";
    public int NestingLevel { get; set; } = 1;
    public string? SkuCode { get; set; }
    public double QtyContained { get; set; }
    public string Uom { get; set; } = "Units";
    public double? GrossWeightKg { get; set; }
    public string WarehouseId { get; set; } = string.Empty;
    public string? Zone { get; set; }
    public string? Bin { get; set; }
    public string? Remarks { get; set; }
}

public class UnnestLpnRequestDto
{
    public string ParentLpn { get; set; } = string.Empty;
    public string ChildLpn { get; set; } = string.Empty;
    public string? Remarks { get; set; }
}

public class LpnNestingNodeDto
{
    public string Lpn { get; set; } = string.Empty;
    public string ContainerType { get; set; } = string.Empty;
    public int Level { get; set; }
    public string Status { get; set; } = "ACTIVE";
    public string? SkuCode { get; set; }
    public double Qty { get; set; }
    public string Uom { get; set; } = "Units";
    public string? Zone { get; set; }
    public string? Bin { get; set; }
    public List<LpnNestingNodeDto> Children { get; set; } = new();
}

// DTOs for Lot Genealogy
public class LotSplitRequestDto
{
    public string SourceFuaId { get; set; } = string.Empty;
    public string ParentLotNumber { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string WarehouseId { get; set; } = string.Empty;
    public string ReasonCode { get; set; } = "COLD_CHAIN_SUB_BATCHING";
    public string? Remarks { get; set; }
    public List<LotSplitItemDto> Splits { get; set; } = new();
}

public class LotSplitItemDto
{
    public string ChildLotNumber { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string? TargetLpn { get; set; }
    public string? TargetZone { get; set; }
    public string? TargetBin { get; set; }
    public string? ExpiryDate { get; set; }
    public double? TempReading { get; set; }
}

public class LotMergeRequestDto
{
    public string ResultantLotNumber { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string WarehouseId { get; set; } = string.Empty;
    public string? TargetLpn { get; set; }
    public string? TargetZone { get; set; }
    public string? TargetBin { get; set; }
    public string ReasonCode { get; set; } = "EXCESS_CONSOLIDATION";
    public string? Remarks { get; set; }
    public List<LotMergeSourceDto> Sources { get; set; } = new();
}

public class LotMergeSourceDto
{
    public string FuaId { get; set; } = string.Empty;
    public string LotNumber { get; set; } = string.Empty;
    public double QtyToMerge { get; set; }
}

public class LotGenealogyTraceResultDto
{
    public string TargetLotNumber { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public List<WmsLotGenealogy> UpstreamAncestors { get; set; } = new();
    public List<WmsLotGenealogy> DownstreamDescendants { get; set; } = new();
    public List<FuaItem> ActiveInventoryLocations { get; set; } = new();
}
