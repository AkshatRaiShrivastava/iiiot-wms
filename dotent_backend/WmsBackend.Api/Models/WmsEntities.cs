using System.Text.Json.Serialization;
using System.ComponentModel.DataAnnotations.Schema;

namespace WmsBackend.Api.Models;

public abstract class AuditableEntity
{
    public string? CreatedBy { get; set; }
    public string? CreatedAt { get; set; }
    public string? UpdatedBy { get; set; }
    public string? UpdatedAt { get; set; }
    public bool? IsDeleted { get; set; } = false;
    public string? DeletedBy { get; set; }
    public string? DeletedAt { get; set; }
}


public class ModulePermissionRule
{
    public int ModuleId { get; set; }
    public string ModuleName { get; set; } = string.Empty;
    public string Access { get; set; } = "full"; // full | execute | read | none
    public bool CanCreate { get; set; }
    public bool CanApprove { get; set; }
}

public class RoleMaster : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<ModulePermissionRule> Permissions { get; set; } = new();
}

public class NavigationMenuItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string? Icon { get; set; }
    public string? RouterLink { get; set; }
    public string? QueryParamsJson { get; set; }
    public string? ParentId { get; set; }
    public int OrderIndex { get; set; }
    public int? ModuleId { get; set; }
    public List<string> AllowedRoles { get; set; } = new();
    public bool IsActive { get; set; } = true;
}

public class MenuItemDto
{
    public string Label { get; set; } = string.Empty;
    public string? Icon { get; set; }
    public string? RouterLink { get; set; }
    public Dictionary<string, string>? QueryParams { get; set; }
    public string? Url { get; set; }
    public string? Target { get; set; }
    public string? Badge { get; set; }
    public string? BadgeClass { get; set; }
    public bool? Separator { get; set; }
    public List<MenuItemDto>? Items { get; set; }
}

public class UserGroup : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public List<string> AssignedRoles { get; set; } = new();
    public string Site { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
    public List<string> MemberUserIds { get; set; } = new();
}

public class User : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? PasswordHash { get; set; }
    public bool? IsActive { get; set; } = true;
    public bool? TfaEnabled { get; set; }
    public string? CompanyId { get; set; } = "COMP-1000";
    public string? WarehouseId { get; set; } = "1";
}

public class UserProfile : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? UserId { get; set; }
    public User? User { get; set; }
    public string? Designation { get; set; } = "Operations Officer";
    public string Username { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? GroupId { get; set; }
    public string? GroupName { get; set; }
    public string Site { get; set; } = string.Empty;
    public string? CompanyId { get; set; } = "COMP-1000";
    public string? CompanyName { get; set; } = "CFS Global Cold Logistics Corp";
    public string? WarehouseId { get; set; } = "1";
    public string Avatar { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public bool? TfaEnabled { get; set; }
    public string? PasswordHash { get; set; }
    public bool? IsActive { get; set; } = true;
    public string? LastLoginAt { get; set; }
}

public class LoginRequest
{
    public string Username { get; set; } = string.Empty;
    public string? UserId { get; set; }
    public string? Password { get; set; }
    public string? Role { get; set; }
    public string? Site { get; set; }

    public string EffectiveUsername => !string.IsNullOrWhiteSpace(Username) ? Username : (UserId ?? string.Empty);
}

public class LoginResponse
{
    public bool Success { get; set; } = true;
    public string Message { get; set; } = string.Empty;
    public string Token { get; set; } = string.Empty;
    public UserProfile? User { get; set; }
}

public class ClientCompany : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? ClientCode { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Gstin { get; set; } = string.Empty;
    public string? Pan { get; set; }
    public bool IsClient { get; set; }
    public bool IsProvider { get; set; }
    public string? BusinessType { get; set; }
    public string? ContactPerson { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? Pincode { get; set; }
    public string? District { get; set; }
    public string? State { get; set; }
    public string? Country { get; set; } = "India";
    public string? BillingModel { get; set; }
    public string Status { get; set; } = "Active";
}

public class Supplier : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string SupplierCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Gstin { get; set; }
    public string? State { get; set; }
    public string? City { get; set; }
    public string? Pincode { get; set; }
    public string? ClientId { get; set; }
    public string? ClientName { get; set; }
    public string AsnChannel { get; set; } = "EDI 856";
    public string VendorRating { get; set; } = "A";
    public double OtifPctLast90d { get; set; } = 100.0;
    public string Status { get; set; } = "Active";
    public string? ContactEmail { get; set; }
    public string? Phone { get; set; }
}

public class SkuItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string? OrderType { get; set; } = "Standard";
    public string Presentation { get; set; } = string.Empty;
    public string Uom { get; set; } = string.Empty;
    public string? CompanyId { get; set; } = "COMP-1000";
    public string? WarehouseId { get; set; } = "1";
    public bool FefoEnabled { get; set; }
    public string TempRequirement { get; set; } = "Ambient (15-25°C)";
    public string Status { get; set; } = "Active";
    public double? WeightKg { get; set; }
    public double? GrossWeightKg { get; set; }
    public double? TareWeightKg { get; set; }
    public double? WeightTolerancePct { get; set; }
    public double? UnitPrice { get; set; }
    public string? Category { get; set; }
    public string? TempClass { get; set; }
    public double? TargetTempSetpoint { get; set; }
    public double? LengthM { get; set; }
    public double? WidthM { get; set; }
    public double? HeightM { get; set; }

    // Additional Attributes: Item Dimensions & Cost (Unit / Each UOM Level)
    [JsonPropertyName("unit_cost")]
    public double? UnitCost { get; set; }

    [JsonPropertyName("unit_length")]
    public double? UnitLength { get; set; }

    [JsonPropertyName("unit_width")]
    public double? UnitWidth { get; set; }

    [JsonPropertyName("unit_height")]
    public double? UnitHeight { get; set; }

    [JsonPropertyName("unit_weight")]
    public double? UnitWeight { get; set; }

    [JsonPropertyName("unit_volume")]
    public double? UnitVolume { get; set; }

    // Container Item Attributes & Carton Groups (Oracle WMS Packaging)
    public bool IsContainer { get; set; } = false;
    public string? CartonGroup { get; set; } // e.g. "CUST_A_PACK", "STANDARD_CARTONS", "HEAVY_DUTY_PALLETS"
    public string? ContainerType { get; set; } // "BOX", "PALLET", "TOTE", "BAG"
    public double? InteriorVolumeM3 { get; set; }
    public double? MaxWeightCapacityKg { get; set; }

    [JsonPropertyName("conversion_factor")]
    public double? ConversionFactor { get; set; } = 25.0;

    // 35 Standard Regulatory SKU Fields & Packaging Hierarchy
    public string? HsnCode { get; set; }
    public double? GstPct { get; set; }
    public double? UnitNetWtKg { get; set; }
    public int? UnitsPerCase { get; set; } = 20;
    public int? CasesPerPallet { get; set; } = 50;
    public int? UnitsPerPallet { get; set; } = 1000;
    public double? CaseGrossWtKg { get; set; }
    public string? CaseDimsLxWxHCm { get; set; }
    public double? StorageMinC { get; set; }
    public double? StorageMaxC { get; set; }
    public string? AllowedZones { get; set; }
    public int? ShelfLifeDays { get; set; }
    public double? MinRslAtReceiptPct { get; set; }
    public string? RotationRule { get; set; } = "FEFO";
    public bool LotTracked { get; set; } = true;
    public bool SerialTracked { get; set; } = false;
    public string? HazmatClass { get; set; } = "Non-Hazmat";
    public string? UnNumber { get; set; }
    public bool Fragile { get; set; } = false;
    public string? Ean13Barcode { get; set; }
    public bool RfidTagEnabled { get; set; } = false;
    public string? AbcClass { get; set; } = "A";
    public int? MinQty { get; set; } = 50;
    public int? MaxQty { get; set; } = 5000;
    public int? ReorderQty { get; set; } = 200;
    public string? StockedAt { get; set; } = "WH-BHW";

    [NotMapped]
    public double? PalletQty { get => UnitsPerPallet ?? 100.0; set => UnitsPerPallet = (int?)value; }
    [NotMapped]
    public double? CaseQty { get => UnitsPerCase ?? 20.0; set => UnitsPerCase = (int?)value; }
}

public class FuaItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string SkuId { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public string Lot { get; set; } = string.Empty;
    public string Expiry { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string Uom { get; set; } = string.Empty;
    public string BinLocation { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public double TempReading { get; set; }
    public string Status { get; set; } = "Available";
    public string MaterialStatus { get; set; } = "Clean_Available";
    public string PackagingLevel { get; set; } = "Case_Pack";
    public string? PoNumber { get; set; }
    public string? ParentLpn { get; set; }
    public string? DispositionAction { get; set; }
    public string? DispositionReason { get; set; }
    public string? DispositionCertOrRma { get; set; }
    public string? DispositionDate { get; set; }
    public string? DispositionBy { get; set; }
    public string? ParentLot { get; set; }
    public string? PalletLpnCode { get; set; }
    public string? GrnLineId { get; set; }
    public string? AssignedEquipmentId { get; set; }
    public string? BinAddress { get; set; }
    public string SubinventoryCode { get; set; } = "STORAGE";
    public string? LocatorId { get; set; }
    public bool IsLocatorControlled { get; set; } = true;

    // Unit Dimensions & Cost attributes
    [JsonPropertyName("unit_cost")]
    public double? UnitCost { get; set; }

    [JsonPropertyName("unit_length")]
    public double? UnitLength { get; set; }

    [JsonPropertyName("unit_width")]
    public double? UnitWidth { get; set; }

    [JsonPropertyName("unit_height")]
    public double? UnitHeight { get; set; }

    [JsonPropertyName("unit_weight")]
    public double? UnitWeight { get; set; }

    [JsonPropertyName("unit_volume")]
    public double? UnitVolume { get; set; }

    [JsonPropertyName("total_cost")]
    public double? TotalCost { get; set; }

    [JsonPropertyName("total_weight_kg")]
    public double? TotalWeightKg { get; set; }

    [JsonPropertyName("total_volume")]
    public double? TotalVolume { get; set; }
}

public class GrnDoc
{
    public string Name { get; set; } = string.Empty;
    public bool Received { get; set; }
    public bool Mandatory { get; set; }
}

public class GrnLineItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? GrnItemId { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public double ExpectedQty { get; set; }
    public double ReceivedQty { get; set; }
    public double? PassedQty { get; set; }
    public double? HoldQty { get; set; }
    public double? FailedQty { get; set; }
    public double? DamagedQty { get; set; }
    public string? DamageType { get; set; }
    public List<string>? DamageProofUrls { get; set; }
    public string Lot { get; set; } = string.Empty;
    public string Expiry { get; set; } = string.Empty;
    public string VisionStatus { get; set; } = "Pending";
    public string? QcStatus { get; set; }
    public string? QcRemarks { get; set; }
    public string? QcInspectedByUserId { get; set; }
    public string? QcInspectedAt { get; set; }

    [JsonPropertyName("conversion_factor")]
    public double? ConversionFactor { get; set; } = 25.0;
}

public class GrnPalletLpn : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? GrnItemId { get; set; }
    public string GrnNumber { get; set; } = string.Empty;
    public int PalletNumber { get; set; }
    public string PalletLpn { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string Uom { get; set; } = "Units";
    public string LotNumber { get; set; } = string.Empty;
    public string ExpiryDate { get; set; } = string.Empty;
    public string TargetBin { get; set; } = string.Empty;
    public string TargetZone { get; set; } = string.Empty;
    public string? PalletType { get; set; }
    public string? Stackability { get; set; }
    public string Status { get; set; } = "Received"; // Received | QC Passed | Putaway Pending | Stored | Hold

    [JsonPropertyName("conversion_factor")]
    public double? ConversionFactor { get; set; } = 25.0;

    [JsonPropertyName("is_full_pallet")]
    public bool? IsFullPallet { get; set; } = true;

    // Unit Dimensions & Cost attributes for LPN table
    [JsonPropertyName("unit_cost")]
    public double? UnitCost { get; set; }

    [JsonPropertyName("unit_length")]
    public double? UnitLength { get; set; }

    [JsonPropertyName("unit_width")]
    public double? UnitWidth { get; set; }

    [JsonPropertyName("unit_height")]
    public double? UnitHeight { get; set; }

    [JsonPropertyName("unit_weight")]
    public double? UnitWeight { get; set; }

    [JsonPropertyName("unit_volume")]
    public double? UnitVolume { get; set; }

    [JsonPropertyName("total_cost")]
    public double? TotalCost { get; set; }

    [JsonPropertyName("total_weight_kg")]
    public double? TotalWeightKg { get; set; }

    [JsonPropertyName("total_volume")]
    public double? TotalVolume { get; set; }
}

public class LpnSequenceTracker : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string FacilityCode { get; set; } = "BHW";
    public int Year { get; set; } = 2026;
    public int LastSequence { get; set; } = 100;
    public string Status { get; set; } = "Active";
}

public class GrnItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string GrnNumber { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
    public string SupplierClientId { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string? SupplierEmail { get; set; }
    public bool? EmailSent { get; set; }
    public string? EmailSentAt { get; set; }
    public string TransportCompany { get; set; } = string.Empty;
    public string TruckPlate { get; set; } = string.Empty;
    public double? TruckTempReading { get; set; }
    public string CargoType { get; set; } = string.Empty;
    public int SkuCount { get; set; }
    public double ExpectedQty { get; set; }
    public double ReceivedQty { get; set; }
    public int? PalletCount { get; set; }
    public string? PalletType { get; set; }
    public double? PalletHeightM { get; set; }
    public double? PalletGrossWeightKg { get; set; }
    public string? Stackability { get; set; }
    public string? TargetTemperatureZone { get; set; }
    public string? PreAssignedZone { get; set; }
    public string? PutawayStrategyDirective { get; set; }
    public string QcStatus { get; set; } = "Pending QC";
    public string? QcRemarks { get; set; }
    public string DocStatus { get; set; } = "Partial";
    public string OverallStatus { get; set; } = "In Progress";
    public string Site { get; set; } = string.Empty;
    public string Dock { get; set; } = string.Empty;
    public string? AssignedGateNumber { get; set; }
    public string? ReceivedByUserId { get; set; }
    public List<GrnLineItem> LineItems { get; set; } = new();
    public List<GrnPalletLpn> Pallets { get; set; } = new();
    public List<GrnDoc> RequiredDocs { get; set; } = new();
}

public class PutawayTask : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string FuaCode { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string Uom { get; set; } = string.Empty;
    public int? PalletNo { get; set; }
    public int? TotalPallets { get; set; }
    public string DirectedBin { get; set; } = string.Empty;
    public string? ActualBin { get; set; }
    public string? OverrideReason { get; set; }
    public string? EquipmentCode { get; set; }
    public string Zone { get; set; } = string.Empty;
    public string AllocationRule { get; set; } = "FEFO";
    public string Status { get; set; } = "Pending";
    public string Site { get; set; } = string.Empty;
    public bool TempCompatible { get; set; }
    public string TaskType { get; set; } = "INBOUND_PUTAWAY"; // "INBOUND_PUTAWAY" or "OUTBOUND_STAGING"
    public string? SourceLocation { get; set; } = "PACK-BENCH-01";
}

public class DispatchItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string DispatchCode { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string TransportCompany { get; set; } = string.Empty;
    public string TruckPlate { get; set; } = string.Empty;
    public string DriverName { get; set; } = string.Empty;
    public string DriverLicense { get; set; } = string.Empty;
    public int OrderCount { get; set; }
    public double TotalQty { get; set; }
    public string? Dock { get; set; }
    public string? EwayBillNumber { get; set; }
    public bool? EwayBillRequired { get; set; }
    public string Status { get; set; } = "Open";
    public string Site { get; set; } = string.Empty;
    public bool VideoVerified { get; set; }
    public bool SealConfirmed { get; set; }

    // --- 30-Column Standard Dispatch Load Specification ---
    public string? DispatchId { get; set; }
    public string? DispatchDate { get; set; }
    public string? WarehouseCode { get; set; }
    public string? SoNumbers { get; set; }
    public string? CustomerIds { get; set; }
    public string? TransporterId { get; set; }
    public string? TransporterName { get; set; }
    public string? VehicleNo { get; set; }
    public string? DriverId { get; set; }
    public int? PalletsManifest { get; set; }
    public int? PalletsLoaded { get; set; }
    public double? LoadWeightKg { get; set; }
    public double? VehicleCapacityKg { get; set; }
    public double? WeightUtilisationPct { get; set; }
    public decimal? InvoiceValueInr { get; set; }
    public string? ConsignorState { get; set; }
    public string? ConsigneeState { get; set; }
    public string? SupplyType { get; set; }
    public string? EwbRequired { get; set; } = "Y";
    public string? EwbNo { get; set; }
    public string? EwbValidUntil { get; set; }
    public double? DistanceKm { get; set; }
    public string? SealNo { get; set; }
    public string? LoadingVideoUri { get; set; }
    public string? LoadVerification { get; set; }
    public string? GateOutTime { get; set; }
}

public class CalendarTask : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string TaskType { get; set; } = string.Empty;
    public string Date { get; set; } = string.Empty;
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public string Dock { get; set; } = string.Empty;
    public string ReceptionistName { get; set; } = string.Empty;
    public string PersonInCharge { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string Branch { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public string Status { get; set; } = "Scheduled";
    public string Site { get; set; } = string.Empty;
}

public class WaveItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string WaveCode { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public string Carrier { get; set; } = string.Empty;
    public string CutoffTime { get; set; } = string.Empty;
    public string Priority { get; set; } = "Standard";
    public List<string> Zones { get; set; } = new();
    public int OperatorCount { get; set; }
    public int PicksDone { get; set; }
    public int TotalPicks { get; set; }
    public int ShortPickCount { get; set; }
    public string Eta { get; set; } = string.Empty;
    public string Status { get; set; } = "Unallocated";
    public string? OrderType { get; set; } = "Standard";
    public string AutoReleaseTime { get; set; } = string.Empty;
    public string? TemplateId { get; set; }
    public string PickSlipGroupingRule { get; set; } = "ZONE_PICK";
    public bool EnforceShipSets { get; set; } = true;
    public bool DeliveryGroupingEnabled { get; set; } = true;
    public string? WaveNumber { get; set; }
    public int OrderCount { get; set; }
    public double TotalUnits { get; set; }
}

public class OrderItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public int LineCount { get; set; }
    public string Priority { get; set; } = "Standard";
    public string CutoffTime { get; set; } = string.Empty;
    public string? WaveId { get; set; }
    public string Status { get; set; } = "Unallocated";
    public string Site { get; set; } = string.Empty;
    public string? Carrier { get; set; }
    public string? DestinationCity { get; set; }
    public string? ShipToAddress { get; set; }
    public string? OrderType { get; set; } = "Standard";
    public string? ShipMethod { get; set; }
    public string? DeliveryId { get; set; }
    public string? ShipSetCode { get; set; }
    public bool IsShipSetRequired { get; set; } = false;
    public string CustomerTier { get; set; } = "Standard";
    public DateTime? ScheduledShipDate { get; set; }
    public bool MaterialStatusCheckPassed { get; set; } = true;
    public double TotalOrderedQty { get; set; }
    public double TotalAllocatedQty { get; set; }
    public double TotalPickedQty { get; set; }
    public double TotalShippedQty { get; set; }
    public bool AllowPartialDelivery { get; set; } = true;
    public string DeliverySplitStatus { get; set; } = "SINGLE"; // SINGLE, PARTIALLY_DELIVERED, SPLIT_ACTIVE
    public int DeliveryCount { get; set; } = 1;
    public List<OrderLine> Lines { get; set; } = new();
}

public class OrderLine : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public int LineNumber { get; set; } = 1;
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuDescription { get; set; }
    public double OrderedQty { get; set; }
    public double AllocatedQty { get; set; }
    public double PickedQty { get; set; }
    public double PackedQty { get; set; }
    public double ShippedQty { get; set; }
    public string Uom { get; set; } = "Units";
    public string? RequiredLotNumber { get; set; }
    public string Status { get; set; } = "Awaiting_Allocation";
    public string? CutoffTime { get; set; }
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? ShipSetCode { get; set; }
    public bool IsShipSetRequired { get; set; } = false;
    public string? DeliveryId { get; set; }
    public int DeliverySequence { get; set; } = 1;
    public double AvailableWarehouseQty { get; set; } = 0;
    public double ShortageQty { get; set; } = 0;
    public string StockAvailabilityStatus { get; set; } = "IN_STOCK"; // IN_STOCK, PARTIAL, OUT_OF_STOCK
    public string? ParentLineId { get; set; }
}

public class WmsSoftAllocation
{
    public Guid AllocationId { get; set; } = Guid.NewGuid();
    public string OrderId { get; set; } = string.Empty;
    public string OrderLineId { get; set; } = string.Empty;
    public string? WaveId { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string AllocatedFuaId { get; set; } = string.Empty;
    public double AllocatedQty { get; set; }
    public string AllocationStatus { get; set; } = "ALLOCATED";
    public string? StagingLocatorId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? CreatedBy { get; set; }
    public string? UpdatedBy { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; } = false;
}

public class WmsCartonBoxMaster
{
    public string BoxTypeCode { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal LengthM { get; set; }
    public decimal WidthM { get; set; }
    public decimal HeightM { get; set; }
    public decimal MaxVolumeM3 { get; set; }
    public decimal MaxWeightCapacityKg { get; set; }
    public decimal TareWeightKg { get; set; } = 0.1000m;
    public string? CartonGroup { get; set; }
    public string Status { get; set; } = "Active";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? CreatedBy { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public string? UpdatedBy { get; set; }
    public bool IsDeleted { get; set; } = false;
}

public class PickTask : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string TaskId { get; set; } = string.Empty;
    public string WaveId { get; set; } = string.Empty;
    public string? OrderId { get; set; }
    public string? OrderLineId { get; set; }
    public string? AllocatedFuaId { get; set; }
    public string? PickSlipId { get; set; }
    public string? ClusterSlotId { get; set; }
    public string? Zone { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string FromLocation { get; set; } = string.Empty;
    public string? ToLpn { get; set; }
    public string? ToLocation { get; set; }
    public string TaskType { get; set; } = "CSPK";
    public string OperatorName { get; set; } = string.Empty;
    public string? EquipmentCode { get; set; }
    public double? CoordX { get; set; }
    public double? CoordY { get; set; }
    public double? CoordZ { get; set; }
    public string VisionStatus { get; set; } = "Scanning";
    public string Status { get; set; } = "Assigned";
    public string Site { get; set; } = string.Empty;
    public double ConfirmedQty { get; set; }
    public double ShortQty { get; set; }
    public string? ExceptionReason { get; set; }
    public string? CycleCountTaskId { get; set; }
    public string? PackagingLevel { get; set; } = "Piece";
    public string? RequiredSkill { get; set; }
    public string? SuggestedBoxCode { get; set; }
    public string? PrePackQcStatus { get; set; } = "PENDING";
    public string? PrePackQcAuditedBy { get; set; }
    public DateTime? PrePackQcAuditedAt { get; set; }
    public string? PrePackQcDamageReason { get; set; }
    public double? PrePackQcDamagedQty { get; set; }
    public string? PrePackQcRemarks { get; set; }

    // --- 22-Column Standard Warehouse Specification: 8 Missing Fields ---
    public string? LotNo { get; set; }
    public string? ExpiryDate { get; set; }
    public string? WarehouseCode { get; set; }
    public string? Uom { get; set; } = "EA";
    public string? SerialCapture { get; set; } = "N";
    public string? PickMethod { get; set; } = "RF Scanner";
    public string? StartTime { get; set; }
    public string? EndTime { get; set; }

    // --- 22-Column Specification: Aliases & Alternative Property Names ---
    public string? PickTaskId { get; set; }
    public string? SoNo { get; set; }
    public string? SoLine { get; set; }
    public string? FuaCode { get; set; }
    public string? FromBin { get; set; }
    public double? QtyToPick { get; set; }
    public double? QtyPicked { get; set; }
    public string? Operator { get; set; }
}

[Table("WmsWaveTemplates")]
public class WmsWaveTemplate : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string TemplateCode { get; set; } = string.Empty;
    public string TemplateName { get; set; } = string.Empty;
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? Carrier { get; set; }
    public string? CustomerTier { get; set; }
    public int TimeFenceHours { get; set; } = 4;
    public string? ShipMethod { get; set; }
    public string PickSlipGroupingRule { get; set; } = "ZONE_PICK";
    public bool AutoAllocate { get; set; } = true;
    public bool AutoPickConfirm { get; set; } = false;
    public bool EnforceShipSets { get; set; } = true;
    public bool DeliveryGroupingEnabled { get; set; } = true;
    public string AllocationStrategy { get; set; } = "FEFO_PREFERRED";
    public bool IsActive { get; set; } = true;
}

[Table("WmsDeliveries")]
public class WmsDelivery : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string DeliveryNumber { get; set; } = string.Empty;
    public string CustomerId { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string ShipToAddress { get; set; } = string.Empty;
    public string Carrier { get; set; } = string.Empty;
    public string ShipMethod { get; set; } = string.Empty;
    public string Site { get; set; } = "CFS Bhiwandi";
    public string Status { get; set; } = "OPEN";
    public string? WaveId { get; set; }
    public int OrderCount { get; set; }
    public int TotalLinesCount { get; set; }
    public double TotalWeightKg { get; set; }
    public double TotalVolumeM3 { get; set; }
    public string? TripId { get; set; }
    public string? OrderId { get; set; }
    public int DeliverySequence { get; set; } = 1;
    public string DeliveryType { get; set; } = "STANDARD"; // STANDARD, PARTIAL_INITIAL, BACKORDER_REMAINDER
    public bool IsBackorderDelivery { get; set; } = false;
    public string? LinkedInboundPoNumber { get; set; }
    public string? HoldReason { get; set; }
    public double FreightAmount { get; set; } = 0.0;
    public double PlannedFreightAmount { get; set; } = 0.0;
    public double ActualGrossWeightKg { get; set; } = 0.0;
    public string? BolNumber { get; set; }
    public bool InterfacedToAr { get; set; } = false;
    public string? ArInvoiceStatus { get; set; } = "NOT_INTERFACED";
}

[Table("WmsPickSlips")]
public class WmsPickSlip : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string PickSlipNumber { get; set; } = string.Empty;
    public string WaveId { get; set; } = string.Empty;
    public string GroupingRule { get; set; } = "ZONE_PICK";
    public string? Zone { get; set; }
    public string? AssignedOperator { get; set; }
    public string? EquipmentCode { get; set; }
    public int TotalLines { get; set; }
    public double TotalQty { get; set; }
    public double PickedQty { get; set; }
    public string Status { get; set; } = "DISPATCHED";
    public string Site { get; set; } = "CFS Bhiwandi";
}

public class WmsWaveBuildRequestDto
{
    public string? WaveCode { get; set; }
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? Carrier { get; set; }
    public string Priority { get; set; } = "Standard";
    public string CutoffTime { get; set; } = "18:00";
    public int OperatorCount { get; set; } = 3;
    public string? TemplateId { get; set; }
    public string PickSlipGroupingRule { get; set; } = "ZONE_PICK"; // ZONE_PICK, BULK_PICK, CLUSTER_PICK, ORDER_PICK
    public bool DeliveryGroupingEnabled { get; set; } = true;
    public bool EnforceShipSets { get; set; } = true;
    public int? TimeFenceHours { get; set; } = 4;
    public string? CustomerTier { get; set; }
    public string? ShipMethod { get; set; }
    public bool? AutoAllocate { get; set; } = true;
    public bool? AutoPickConfirm { get; set; } = false;
    public List<string> SelectedOrderIds { get; set; } = new();
    public List<string> OrderIds { get => SelectedOrderIds; set => SelectedOrderIds = value; }
    public List<string> SelectedDeliveryIds { get; set; } = new();
}

public class CartonItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string CartonId { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string CartonType { get; set; } = string.Empty;
    public double ExpectedWeightKg { get; set; }
    public double ActualWeightKg { get; set; }
    public double WeightVariancePct { get; set; }
    public string PackedBy { get; set; } = string.Empty;
    public string VisionStatus { get; set; } = "Pending";
    public string? SealedAt { get; set; }
    public string? Site { get; set; }
    public List<CartonLineItem> Items { get; set; } = new();
}

public class CartonLineItem
{
    public string Id { get; set; } = string.Empty;
    public string CartonId { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public string? OrderLineId { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuDescription { get; set; }
    public double TargetQty { get; set; }
    public double PackedQty { get; set; }
    public double UnitWeightKg { get; set; }
    public double TotalWeightKg { get; set; }
    public string Status { get; set; } = "PACKED";
    public string? LotNumber { get; set; }
    public string? SerialNumbers { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? CreatedBy { get; set; }
    public bool IsDeleted { get; set; } = false;
}

public class WmsDockStagingMapping
{
    public string Id { get; set; } = string.Empty;
    public string DockDoorId { get; set; } = string.Empty;
    public string StagingLocatorCode { get; set; } = string.Empty;
    public string StagingLaneName { get; set; } = string.Empty;
    public int ProximitySequence { get; set; } = 1;
    public string Site { get; set; } = "CFS Bhiwandi";
    public string Status { get; set; } = "Active";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? CreatedBy { get; set; }
    public bool IsDeleted { get; set; } = false;
}

public class WmsPickingRule
{
    public string RuleId { get; set; } = string.Empty;
    public string RuleCode { get; set; } = string.Empty;
    public string RuleName { get; set; } = string.Empty;
    public string StrategyType { get; set; } = string.Empty;
    public int PriorityOrder { get; set; } = 10;
    public string? ZoneType { get; set; }
    public string Site { get; set; } = "CFS Bhiwandi";
    public bool IsActive { get; set; } = true;
    public string? RestrictionsJson { get; set; }
    public string SortCriteriaPrimary { get; set; } = "FIFO"; // FEFO, FIFO, LIFO, PICK_VELOCITY
    public string? SortCriteriaSecondary { get; set; }
    public string ConsistencyConstraint { get; set; } = "ALLOW_MULTI_LOT"; // SINGLE_LOT_ONLY, SINGLE_BIN_ONLY, ALLOW_MULTI_LOT
    public string? ZoneRestriction { get; set; }
    public double? RequiredTemperatureMin { get; set; }
    public double? RequiredTemperatureMax { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string? CreatedBy { get; set; }
}

[Table("WmsStrategyAssignments")]
public class WmsStrategyAssignment : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string AssignmentCode { get; set; } = string.Empty;
    public int Priority { get; set; } = 10;
    public string? CustomerTier { get; set; }
    public string? ItemCategory { get; set; }
    public string? OrderType { get; set; }
    public string StrategyId { get; set; } = string.Empty;
    public string StrategyCode { get; set; } = string.Empty;
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}

public class PickingRuleSimulateRequestDto
{
    public string? Site { get; set; } = "CFS Bhiwandi";
    public string SkuCode { get; set; } = string.Empty;
    public double RequestedQty { get; set; }
    public string? CustomerTier { get; set; }
    public string? ItemCategory { get; set; }
    public string? OrderType { get; set; }
    public string? RequiredLotNumber { get; set; }
    public string? ZoneRestriction { get; set; }
    public string? CustomSortCriteria { get; set; }
    public string? CustomConsistency { get; set; }
}

public class PickingRuleSimulateResultDto
{
    public string Site { get; set; } = "CFS Bhiwandi";
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public double RequestedQty { get; set; }
    public string MatchedStrategyCode { get; set; } = string.Empty;
    public string MatchedStrategyName { get; set; } = string.Empty;
    public string AppliedRuleCode { get; set; } = string.Empty;
    public string AppliedRuleName { get; set; } = string.Empty;
    public string SortCriteriaPrimary { get; set; } = string.Empty;
    public string ConsistencyConstraint { get; set; } = string.Empty;
    public string? ZoneRestriction { get; set; }
    public double TotalAvailableQty { get; set; }
    public double AllocatableQty { get; set; }
    public double ShortageQty { get; set; }
    public bool SingleLotSatisfied { get; set; }
    public string Status { get; set; } = "SUCCESS";
    public string Message { get; set; } = string.Empty;
    public List<SimulatedPickDetailDto> SimulatedPicks { get; set; } = new();
}

public class SimulatedPickDetailDto
{
    public string FuaId { get; set; } = string.Empty;
    public string LpnCode { get; set; } = string.Empty;
    public string LotNumber { get; set; } = string.Empty;
    public string BinLocation { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public double AvailableQty { get; set; }
    public double AllocatedQty { get; set; }
    public string? ExpiryDate { get; set; }
    public string? PackagingLevel { get; set; }
    public string MaterialStatus { get; set; } = "Clean_Available";
}

public class PackStationChecklistDto
{
    public string OrderId { get; set; } = string.Empty;
    public string OrderNumber { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string StagingLane { get; set; } = "STAGE-LANE-01";
    public List<PackStationChecklistItemDto> Items { get; set; } = new();
}

public class PackStationChecklistItemDto
{
    public string Id { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public double TargetQty { get; set; }
    public double PickedQty { get; set; }
    public double PackedQty { get; set; }
    public double RemainingQty => Math.Max(0, PickedQty - PackedQty);
    public string Uom { get; set; } = "Units";
    public double UnitWeightKg { get; set; }
    public string? SourceLpn { get; set; }
    public string? LotNumber { get; set; }
    public string Status { get; set; } = "PENDING";
}

public class LpnShipRequest
{
    public string ScannedPalletLpn { get; set; } = string.Empty;
    public string? Lpn { get => ScannedPalletLpn; set => ScannedPalletLpn = value ?? string.Empty; }
    public string DispatchCode { get; set; } = string.Empty;
    public string DockGateId { get; set; } = string.Empty;
    public string? DockDoor { get => DockGateId; set => DockGateId = value ?? string.Empty; }
    public string? UserId { get; set; }
}

public class OutboundShipmentConfirmBody
{
    public string DispatchId { get; set; } = string.Empty;
    public string? DockDoor { get; set; }
    public string? Carrier { get; set; }
    public string? VehicleNumber { get; set; }
    public string? DriverName { get; set; }
    public string? StagingLane { get; set; }
    public List<string>? Lpns { get; set; }
    public string? ShippedBy { get; set; }
}

public class CartonizationResultDto
{
    public string OrderId { get; set; } = string.Empty;
    public string SuggestedBoxCode { get; set; } = string.Empty;
    public double TotalCalculatedVolumeM3 { get; set; }
    public double TotalCalculatedWeightKg { get; set; }
    public string Description { get; set; } = string.Empty;
    public List<CartonPackageDetailDto> Packages { get; set; } = new();
    public int TotalCartonsRequired => Packages.Count > 0 ? Packages.Count : 1;
}

public class CartonPackageDetailDto
{
    public int PackageNumber { get; set; }
    public string BoxTypeCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public double VolumeM3 { get; set; }
    public double MaxVolumeM3 { get; set; }
    public double VolumeUtilizationPct { get; set; }
    public double WeightKg { get; set; }
    public double MaxWeightKg { get; set; }
    public List<CartonPackItemDto> Items { get; set; } = new();
}

public class CartonPackItemDto
{
    public string SkuCode { get; set; } = string.Empty;
    public double Qty { get; set; }
    public double ItemVolumeM3 { get; set; }
    public double ItemWeightKg { get; set; }
}

[Table("WmsOrderCartonAllocations")]
public class WmsOrderCartonAllocation
{
    public string Id { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public int PackageNumber { get; set; }
    public string BoxTypeCode { get; set; } = string.Empty;
    public string? Description { get; set; }
    public double CalculatedVolumeM3 { get; set; }
    public double MaxVolumeM3 { get; set; }
    public double CalculatedWeightKg { get; set; }
    public double MaxWeightKg { get; set; }
    public double VolumeUtilizationPct { get; set; }
    public string Status { get; set; } = "RECOMMENDED";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[Table("WmsTaskTypeRules")]
public class WmsTaskTypeRule : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string RuleCode { get; set; } = string.Empty;
    public string RuleName { get; set; } = string.Empty;
    public int Priority { get; set; } = 10;
    public string TaskType { get; set; } = "CART"; // FORKLIFT, REACH_TRUCK, PALLET_JACK, CART
    public double? MinWeightKg { get; set; }
    public double? MaxWeightKg { get; set; }
    public int? MinRackLevel { get; set; }
    public int? MaxRackLevel { get; set; }
    public string? PackagingLevel { get; set; } // Full_Pallet, Case, Piece
    public string? Zone { get; set; }
    public string RequiredEquipment { get; set; } = "Manual Cart";
    public string? RequiredSkill { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ShortPickRequestDto
{
    public double ActualFoundQty { get; set; }
    public string ExceptionReason { get; set; } = "PHYSICAL_SHORTAGE";
    public string OperatorName { get; set; } = "RF-OPERATOR";
    public string? ToLpn { get; set; }
}

public class ShortPickResultDto
{
    public string TaskId { get; set; } = string.Empty;
    public double ConfirmedQty { get; set; }
    public double ShortQty { get; set; }
    public string? CycleCountTaskId { get; set; }
    public string? ReplacementTaskId { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class WaveAllocationResultDto
{
    public string WaveId { get; set; } = string.Empty;
    public int AllocatedCount { get; set; }
    public int BackorderCount { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class ShipmentConfirmResultDto
{
    public string DispatchCode { get; set; } = string.Empty;
    public string Status { get; set; } = "Shipped";
    public int TotalDecrementedFuas { get; set; }
    public string ShippedAt { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}

[Table("WmsCrossdockRules")]
public class WmsCrossdockRule : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string RuleCode { get; set; } = string.Empty;
    public string RuleName { get; set; } = string.Empty;
    public int Priority { get; set; } = 10;
    public string CrossdockType { get; set; } = "OPPORTUNITY_CROSSDOCK";
    public string? ItemCategory { get; set; }
    public string? CustomerTier { get; set; }
    public int MaxTimeFenceHours { get; set; } = 24;
    public string DirectToStagingLane { get; set; } = "STAGE-XDOCK-01";
    public bool AutoAllocate { get; set; } = true;
    public bool IsActive { get; set; } = true;
}

[Table("WmsPickingStrategies")]
public class WmsPickingStrategy : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string StrategyCode { get; set; } = string.Empty;
    public string StrategyName { get; set; } = string.Empty;
    public int Priority { get; set; } = 10;
    public string? CustomerTier { get; set; }
    public string? ItemCategory { get; set; }
    public string AllocationRule { get; set; } = "FEFO"; // FEFO, FIFO, FULL_PALLET_FIRST, HIGH_VELOCITY
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}

[Table("WmsTrips")]
public class WmsTrip : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string TripNumber { get; set; } = string.Empty;
    public string Carrier { get; set; } = string.Empty;
    public string VehicleType { get; set; } = "40FT_REFRIGERATED";
    public string? TruckPlateNumber { get; set; }
    public string? DriverName { get; set; }
    public string? DriverPhone { get; set; }
    public double MaxWeightCapacityKg { get; set; } = 20000.0;
    public double MaxVolumeCapacityM3 { get; set; } = 65.0;
    public double TotalWeightKg { get; set; }
    public double TotalVolumeM3 { get; set; }
    public double WeightUtilizationPct { get; set; }
    public double VolumeUtilizationPct { get; set; }
    public DateTime? ScheduledDeparture { get; set; }
    public string? DockDoor { get; set; }
    public int TotalDeliveriesCount { get; set; }
    public int TotalStopsCount { get; set; }
    public string Status { get; set; } = "PLANNED"; // PLANNED, STAGED, LOADING, DISPATCHED, COMPLETED
    public string Site { get; set; } = "CFS Bhiwandi";
    public List<WmsTripStop> Stops { get; set; } = new();
}

[Table("WmsTripStops")]
public class WmsTripStop : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string TripId { get; set; } = string.Empty;
    public int StopSequence { get; set; }
    public string DeliveryId { get; set; } = string.Empty;
    public string DeliveryNumber { get; set; } = string.Empty;
    public string? CustomerId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string ShipToAddress { get; set; } = string.Empty;
    public string? City { get; set; }
    public double WeightKg { get; set; }
    public double VolumeM3 { get; set; }
    public DateTime? ExpectedArrival { get; set; }
    public string Status { get; set; } = "PENDING"; // PENDING, ARRIVED, DELIVERED
}

[Table("WmsComplianceLabelRules")]
public class WmsComplianceLabelRule : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string RuleCode { get; set; } = string.Empty;
    public string RuleName { get; set; } = string.Empty;
    public string? CustomerId { get; set; }
    public string? CustomerName { get; set; }
    public string? CustomerTier { get; set; }
    public string? Carrier { get; set; }
    public string FormatType { get; set; } = "GS1_128_STANDARD"; // WALMART_UCC128, AMAZON_SSCC, GS1_128_STANDARD, TARGET_SHIPPING
    public string TemplateCode { get; set; } = string.Empty;
    public string BarcodeSymbology { get; set; } = "GS1-128";
    public int LabelWidthMm { get; set; } = 102;
    public int LabelHeightMm { get; set; } = 152;
    public string? ZplTemplate { get; set; }
    public bool IsActive { get; set; } = true;
}

[Table("WmsOutboundCallbackLogs")]
public class WmsOutboundCallbackLog : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string TransmissionId { get; set; } = string.Empty;
    public string DispatchCode { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public string TargetHostErp { get; set; } = "SAP S/4HANA";
    public string DocumentType { get; set; } = "EDI_856_ASN";
    public string Protocol { get; set; } = "HTTPS_REST_WEBHOOK";
    public string TrackingNumber { get; set; } = string.Empty;
    public string CarrierCode { get; set; } = string.Empty;
    public string EwayBillNumber { get; set; } = string.Empty;
    public int TotalUnitsShipped { get; set; }
    public string Status { get; set; } = "DELIVERED_200_OK";
    public string ShippedAt { get; set; } = string.Empty;
    public string PayloadPreview { get; set; } = string.Empty;
}

public class CrossdockEvaluateRequestDto
{
    public string SkuCode { get; set; } = string.Empty;
    public double InboundQty { get; set; }
    public string InboundLpn { get; set; } = string.Empty;
    public string InboundBin { get; set; } = "DOCK-IN-01";
    public string Site { get; set; } = "CFS Bhiwandi";
    public string OperatorName { get; set; } = "INBOUND-RECEIVER";
}

public class CrossdockEvaluateResultDto
{
    public bool IsCrossdockMatched { get; set; }
    public string? MatchedOrderId { get; set; }
    public string? MatchedOrderLineId { get; set; }
    public double AllocatedQty { get; set; }
    public string? StagingLane { get; set; }
    public string? CrossdockTaskId { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class TripConsolidationRequestDto
{
    public string Carrier { get; set; } = string.Empty;
    public string VehicleType { get; set; } = "40FT_REFRIGERATED";
    public string? TruckPlateNumber { get; set; }
    public string? DriverName { get; set; }
    public string? DriverPhone { get; set; }
    public DateTime? ScheduledDeparture { get; set; }
    public string? DockDoor { get; set; }
    public string Site { get; set; } = "CFS Bhiwandi";
    public List<string> DeliveryIds { get; set; } = new();
}

public class TripDockAssignRequestDto
{
    public string DockDoor { get; set; } = string.Empty;
}

public class ComplianceLabelRenderRequestDto
{
    public string? CustomerId { get; set; }
    public string? CustomerName { get; set; }
    public string? CustomerTier { get; set; }
    public string? Carrier { get; set; }
    public string? OrderId { get; set; }
    public string? CartonId { get; set; }
    public string? Sscc18 { get; set; }
    public string? DestinationZip { get; set; }
    public string? SkuCode { get; set; }
    public string? LotNumber { get; set; }
    public double? Qty { get; set; }
    public double? WeightKg { get; set; }
}

public class ComplianceLabelRenderResultDto
{
    public string RuleCode { get; set; } = string.Empty;
    public string FormatType { get; set; } = string.Empty;
    public string TemplateCode { get; set; } = string.Empty;
    public string BarcodeSymbology { get; set; } = "GS1-128";
    public string RenderedZpl { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}

public class CycleCountVariance : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Bin { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public double SystemQty { get; set; }
    public double SensorQty { get; set; }
    public double Variance { get; set; }
    public string Trigger { get; set; } = string.Empty;
    public string AssignedTo { get; set; } = string.Empty;
    public string Status { get; set; } = "Investigation";
    public string Site { get; set; } = string.Empty;
}

public class SensorItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public double CurrentReading { get; set; }
    public double MinThreshold { get; set; }
    public double MaxThreshold { get; set; }
    public string Unit { get; set; } = string.Empty;
    public string Status { get; set; } = "Normal";
    public double BatteryPct { get; set; }
    public string LastUpdated { get; set; } = string.Empty;
}

public class RfidEvent : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Timestamp { get; set; } = string.Empty;
    public string EventType { get; set; } = string.Empty;
    public string FuaOrTag { get; set; } = string.Empty;
    public string FromLocation { get; set; } = string.Empty;
    public string ToLocation { get; set; } = string.Empty;
    public string ReaderId { get; set; } = string.Empty;
    public string Direction { get; set; } = string.Empty;
}

public class CameraItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public string Status { get; set; } = "Online";
    public string ActiveAnalytics { get; set; } = string.Empty;
    public int ViolationsToday { get; set; }
}

public class AnprEvent : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Timestamp { get; set; } = string.Empty;
    public string Plate { get; set; } = string.Empty;
    public string Direction { get; set; } = string.Empty;
    public string DriverName { get; set; } = string.Empty;
    public string MatchStatus { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
}

public class AlertItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Priority { get; set; } = "P3";
    public string Type { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string RaisedAt { get; set; } = string.Empty;
    public string AssignedRole { get; set; } = string.Empty;
    public int SlaMinutes { get; set; }
    public string? AcknowledgedAt { get; set; }
    public string? ResolvedAt { get; set; }
    public string Status { get; set; } = "Open";
    public string Site { get; set; } = string.Empty;
}

public class PredictiveInsight : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public double ConfidencePct { get; set; }
}

public class EquipmentItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public double CapacityKg { get; set; }
    public string Status { get; set; } = "Active";
    public string? AssignedOperator { get; set; }
    public string Site { get; set; } = string.Empty;
    public double? OperatingTempMin { get; set; }
    public double? OperatingTempMax { get; set; }
    public string? EquipmentCode { get; set; }
    public string? EquipmentType { get; set; }

    // Telematics, Power & Predictive Maintenance Fleet Tracking Fields
    public string? MakeModel { get; set; }
    public string? WarehouseCode { get; set; } = "WH-BHW";
    public double? EngineHours { get; set; }
    public int? ServiceIntervalHrs { get; set; }
    public string? LastServiceDate { get; set; }
    public int? HoursToNextService { get; set; }
    public int? VoltageV { get; set; }
    public string? PowerSource { get; set; }
    public int? BatteryPct { get; set; }
    public string? TelematicsId { get; set; }
    public string? BleTag { get; set; }
}

public class LocationNode : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Complex { get; set; } = string.Empty;
    public string Building { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public string ZoneType { get; set; } = string.Empty;
    public double TempSetpoint { get; set; }
    public double LiveUtilizationPct { get; set; }
    public int BinCount { get; set; }
    public double? CoordX { get; set; }
    public double? CoordY { get; set; }
    public double? CoordZ { get; set; }
    public double? BinLengthM { get; set; }
    public double? BinWidthM { get; set; }
    public double? BinHeightM { get; set; }
    public double? MaxWeightKg { get; set; }
    public string? DimensionalFitStatus { get; set; }
    public double? TargetTempSetpoint { get; set; }

    // Standard Zone Master Fields
    public string? ZoneCode { get; set; }
    public string? ZoneName { get; set; }
    public string? WarehouseCode { get; set; }
    public string? BuildingCode { get; set; }
    public string? TempClass { get; set; }
    public double? SetpointC { get; set; }
    public double? AlarmLowC { get; set; }
    public double? AlarmHighC { get; set; }
    public double? RhMaxPct { get; set; }
    public string? Status { get; set; } = "Active";
}

public class WarehouseOrganization : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string ShortName { get; set; } = string.Empty;
    public string Type { get; set; } = "Distribution Center";
    public string Description { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Timezone { get; set; } = "IST (UTC+5:30)";
    public string DefaultCostGroup { get; set; } = "COLD-STD";
    public string LpnPrefix { get; set; } = "LPN-BHW";
    public string LocatorControl { get; set; } = "Prespecified";
    public string WmsEnabled { get; set; } = "Yes";
    public bool EnableCartonization { get; set; } = true;
    public string CompanyId { get; set; } = "COMP-1000";
    public string BusinessUnitId { get; set; } = "BU-100";
    public string ParentWarehouseId { get; set; } = "WH-MAIN-01";
    public string WarehouseGroupId { get; set; } = "GRP-WEST-01";
    public string Status { get; set; } = "Active";
}

public class Subinventory : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string OrganizationId { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Type { get; set; } = "Storage";
    public string DefaultCostGroup { get; set; } = "COLD-STD";
    public string LocatorControlled { get; set; } = "Yes";
    public string LocatorControlType { get; set; } = "PRESPECIFIED"; // NONE, PRESPECIFIED, DYNAMIC, ITEM_LEVEL
    public string? DefaultLocatorId { get; set; }
    public bool AllowNegativeBalance { get; set; } = false;
    public int? PickingOrder { get; set; }
    public bool EnableCartonization { get; set; } = true;
    public string? Status { get; set; } = "Active";
}

public class ZoneStorageLine : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? SubinventoryId { get; set; }
    public string? ZoneCode { get; set; }
    public string? StorageLine { get; set; }
    public string? Description { get; set; }
    public string? Status { get; set; } = "Active";

    [JsonPropertyName("length_m")]
    public decimal? LengthM { get; set; } = 20.0m;

    [JsonPropertyName("width_m")]
    public decimal? WidthM { get; set; } = 15.0m;

    [JsonPropertyName("height_m")]
    public decimal? HeightM { get; set; } = 10.0m;

    [JsonPropertyName("volume_m3")]
    public decimal? VolumeM3 { get; set; } = 3000.0m;

    [JsonPropertyName("max_weight_capacity_kg")]
    public decimal? MaxWeightCapacityKg { get; set; } = 100000.0m;

    [JsonPropertyName("total_capacity_units")]
    public int? TotalCapacityUnits { get; set; } = 5000;
}

public class AisleRack : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? ZoneStorageLineId { get; set; }
    public string? AisleCode { get; set; }
    public string? RackCode { get; set; }
    public string? MaxWeightKg { get; set; } = "5000 kg";
    public string? Status { get; set; } = "Active";

    [JsonPropertyName("length_m")]
    public decimal? LengthM { get; set; } = 3.6m;

    [JsonPropertyName("width_m")]
    public decimal? WidthM { get; set; } = 1.0m;

    [JsonPropertyName("height_m")]
    public decimal? HeightM { get; set; } = 8.0m;

    [JsonPropertyName("volume_m3")]
    public decimal? VolumeM3 { get; set; } = 28.8m;

    [JsonPropertyName("max_weight_capacity_kg")]
    public decimal? MaxWeightCapacityKg { get; set; } = 12000.0m;

    [JsonPropertyName("total_capacity_units")]
    public int? TotalCapacityUnits { get; set; } = 600;
}

public class RackLayer : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? AisleRackId { get; set; }
    public string? LayerCode { get; set; }
    public string? Type { get; set; } = "Multi-Level Bin Tier";
    public string? HeightMeters { get; set; } = "1.8m";
    public string? Status { get; set; } = "Active";

    [JsonPropertyName("length_m")]
    public decimal? LengthM { get; set; } = 3.6m;

    [JsonPropertyName("width_m")]
    public decimal? WidthM { get; set; } = 1.0m;

    [JsonPropertyName("height_m")]
    public decimal? HeightM { get; set; } = 1.8m;

    [JsonPropertyName("volume_m3")]
    public decimal? VolumeM3 { get; set; } = 6.48m;

    [JsonPropertyName("max_weight_capacity_kg")]
    public decimal? MaxWeightCapacityKg { get; set; } = 3000.0m;

    [JsonPropertyName("total_capacity_units")]
    public int? TotalCapacityUnits { get; set; } = 150;
}

public class StockLocator : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? RackLayerId { get; set; }
    public string? SubinventoryId { get; set; }
    public string? Code { get; set; }
    public string? Subinventory { get; set; }

    [JsonPropertyName("capacity_units")]
    public int CapacityUnits { get; set; } = 50;

    public string? Status { get; set; } = "Active";

    [JsonPropertyName("length_m")]
    public decimal? LengthM { get; set; } = 1.2m;

    [JsonPropertyName("width_m")]
    public decimal? WidthM { get; set; } = 1.0m;

    [JsonPropertyName("height_m")]
    public decimal? HeightM { get; set; } = 1.5m;

    [JsonPropertyName("volume_m3")]
    public decimal? VolumeM3 { get; set; } = 1.8m;

    [JsonPropertyName("max_weight_kg")]
    public decimal? MaxWeightKgVal { get; set; } = 1000.0m;

    [JsonPropertyName("coord_x")]
    public double CoordX { get; set; } = 0.0;

    [JsonPropertyName("coord_y")]
    public double CoordY { get; set; } = 0.0;

    [JsonPropertyName("coord_z")]
    public double CoordZ { get; set; } = 0.0;

    [JsonPropertyName("locator_type")]
    public string LocatorType { get; set; } = "STANDARD_RACK"; // FLOOR_STORAGE, HIGH_RACK, DOCK_DOOR, STAGING_LANE

    [JsonPropertyName("picking_order")]
    public int PickingOrder { get; set; } = 10;

    [JsonPropertyName("dropping_order")]
    public int DroppingOrder { get; set; } = 10;
}

public class LocationHierarchyRecord : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? Organization { get; set; }
    public string? Subinventory { get; set; }
    public string? ZoneStorageLine { get; set; }
    public string? AisleRack { get; set; }
    public string? RackLevelLayer { get; set; }
    public string? LocatorCode { get; set; }
    public string? CoordXYZ { get; set; }
    public string? OuterLpn { get; set; }
    public string? InnerLpn { get; set; }
    public string? ItemSku { get; set; }
    public string? SerialNumber { get; set; }
    public string? Status { get; set; } = "Active";
}

public class RootSuperuser : AuditableEntity
{
    public string Id { get; set; } = "ROOT-SUPERUSER";
    public string Username { get; set; } = "superuser";
    public string FullName { get; set; } = "Vikram Sharma (Root Superuser)";
    public string Email { get; set; } = "superuser@cfslogistics.com";
    public string Phone { get; set; } = "+91 98200 88990";
    public string Role { get; set; } = "Root Global Superuser (Singleton)";
    public bool IsConfigured { get; set; } = true;
    public string ConfiguredAt { get; set; } = string.Empty;
    public string LastLoginAt { get; set; } = string.Empty;
    public string SecurityTokenId { get; set; } = "SEC-ROOT-001";
    public string Status { get; set; } = "Active";
}

public class ParentCompany : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string LegalName { get; set; } = string.Empty;
    public string TaxId { get; set; } = string.Empty;
    public string Industry { get; set; } = "Cold Chain Logistics";
    public string Country { get; set; } = "India";
    public string Headquarters { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
}

public class AdminScopeAssignment : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string Role { get; set; } = "Super Admin (All Warehouses)";
    public string ParentCompanyId { get; set; } = string.Empty;
    public string ParentCompanyName { get; set; } = string.Empty;
    public string ScopeType { get; set; } = "ALL_WAREHOUSES"; // ALL_WAREHOUSES | SPECIFIC_WAREHOUSE
    public string AssignedWarehouseId { get; set; } = string.Empty;
    public string AssignedWarehouseName { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
}

public class TransportCompany : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Gstin { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string ServiceType { get; set; } = string.Empty;
    public string CargoTransportType { get; set; } = string.Empty;
    public string ApiIntegration { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
    public string? CarrierCode { get; set; }
    public string? FleetType { get; set; }
}

public class DriverItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string License { get; set; } = string.Empty;
    public string TransportCompanyId { get; set; } = string.Empty;
    public string TransportCompanyName { get; set; } = string.Empty;
    public string LicenseExpiry { get; set; } = string.Empty;
    public string HazmatEndorsement { get; set; } = "N";
    public string Mobile { get; set; } = string.Empty;
    public string DriverAppEnabled { get; set; } = "Y";
    public string Status { get; set; } = "Active";
}

public class RegionConfig : AuditableEntity
{
    public string Id { get; set; } = string.Empty; // Region_ID (e.g. RG01)
    public string RegionName { get; set; } = string.Empty;
    public string StateName { get; set; } = string.Empty; // State_Name
    public string GstStateCode { get; set; } = string.Empty; // GST_State_Code
    public string VehiclePrefix { get; set; } = string.Empty; // Vehicle_Prefix
    public string Country { get; set; } = "India";
    public string Status { get; set; } = "Active";
}

public class ReceptionDocumentConfig : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string DocType { get; set; } = string.Empty;
    public string Mandatory { get; set; } = "Yes";
    public string Status { get; set; } = "Active";
}

public class CargoTransportTypeConfig : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
}

public class IntegrationConnection : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string SystemName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Direction { get; set; } = string.Empty;
    public string Protocol { get; set; } = string.Empty;
    public string Status { get; set; } = "Connected";
    public string Description { get; set; } = string.Empty;
}

public class PoLineItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? PurchaseOrderId { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public string Uom { get; set; } = string.Empty;
    public double OrderedQty { get; set; }
    public double UnitPrice { get; set; }
    public string ExpectedDeliveryDate { get; set; } = string.Empty;
    public double TotalAmount { get; set; }
}

public class PoRevisionLog
{
    public int RevisionNumber { get; set; }
    public string RequestedAt { get; set; } = string.Empty;
    public string ManagerComment { get; set; } = string.Empty;
    public string? ResubmittedAt { get; set; }
    public string? ResubmittedNotes { get; set; }
}

public class PurchaseOrder : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string PoNumber { get; set; } = string.Empty;
    public string SupplierClientId { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string OrderDate { get; set; } = string.Empty;
    public string ExpectedDeliveryDate { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public string PaymentTerms { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public string Status { get; set; } = "Draft";
    public string? MacroStage { get; set; }
    public string? ApprovedBy { get; set; }
    public string? ApprovedAt { get; set; }
    public string? ApprovalRemarks { get; set; }
    public string? RejectionReason { get; set; }
    public string? ManagerRejectionComment { get; set; }
    public int? RevisionCount { get; set; }
    public List<PoRevisionLog>? RevisionHistory { get; set; }
    public string? SupplierEmail { get; set; }
    public bool? EmailSent { get; set; }
    public string? EmailSentAt { get; set; }
    public int TotalItems { get; set; }
    public double TotalQty { get; set; }
    public double TotalAmount { get; set; }
    public List<PoLineItem> LineItems { get; set; } = new();
}

public class AsnLineItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string? AsnNoticeId { get; set; }
    public string? PoNumber { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public string Uom { get; set; } = string.Empty;
    public double ShippedQty { get; set; }
    public string LotNumber { get; set; } = string.Empty;
    public string ExpiryDate { get; set; } = string.Empty;
    public double? UnitPrice { get; set; }
    public double? TotalAmount { get; set; }
    public bool? Selected { get; set; }
}

public class AsnRevisionLog
{
    public int RevisionNumber { get; set; }
    public string RequestedAt { get; set; } = string.Empty;
    public string ManagerComment { get; set; } = string.Empty;
    public string? ResubmittedAt { get; set; }
    public string? ResubmittedNotes { get; set; }
}

public class AsnNotice : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string AsnNumber { get; set; } = string.Empty;
    public string PoNumber { get; set; } = string.Empty;
    public string SupplierClientId { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string CarrierName { get; set; } = string.Empty;
    public string TruckPlateNumber { get; set; } = string.Empty;
    public string? ContainerNumber { get; set; }
    public string? SealNumber { get; set; }
    public string ShippedDate { get; set; } = string.Empty;
    public string ExpectedArrivalDate { get; set; } = string.Empty;
    public string ExpectedArrivalTime { get; set; } = string.Empty;
    public string OriginCity { get; set; } = string.Empty;
    public string DestinationSite { get; set; } = string.Empty;
    public string DriverName { get; set; } = string.Empty;
    public string DriverPhone { get; set; } = string.Empty;
    public double? ReeferTempTargetC { get; set; }
    public string? AssignedGateNumber { get; set; }
    public string? GateArrivalTimestamp { get; set; }
    public string? ManagerRejectionComment { get; set; }
    public int? RevisionCount { get; set; }
    public List<AsnRevisionLog>? RevisionHistory { get; set; }
    public string Status { get; set; } = "In Transit";
    public int TotalPackagesCount { get; set; }
    public double TotalWeightKg { get; set; }
    public string? Notes { get; set; }
    public List<AsnLineItem> Items { get; set; } = new();
}

public class QcDispositionRecord : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string FuaCode { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Lot { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string Uom { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string OriginalZone { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string CertOrRmaNumber { get; set; } = string.Empty;
    public string? CarrierOrNotes { get; set; }
    public string ActionDate { get; set; } = string.Empty;
    public string ActionBy { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public string? FuaId { get; set; }
    public string? CarrierTransporter { get; set; }
    public string? DispositionByUserId { get; set; }
}

public class SkillMaster : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "General";
    public string Description { get; set; } = string.Empty;
    public int MinExperienceMonths { get; set; }
    public int ValidityDays { get; set; } = 365;
    public string Status { get; set; } = "Active";
}

public class UserSkillMapping : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string SkillId { get; set; } = string.Empty;
    public string? SkillCode { get; set; }
    public string? SkillName { get; set; }
    public string CertifiedDate { get; set; } = string.Empty;
    public string ExpiryDate { get; set; } = string.Empty;
    public string CertifiedBy { get; set; } = string.Empty;
    public string CertificationStatus { get; set; } = "Active";
}

public class EmployeeSkillItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty; // Employee_ID (e.g. EMP001)
    public string Name { get; set; } = string.Empty;
    public string EmploymentType { get; set; } = "Direct";
    public string? AgencyName { get; set; }
    public string HomeSite { get; set; } = "WH-BHW";
    public string Shift { get; set; } = "A";
    public string SkillTags { get; set; } = string.Empty;
    public string RfidBadge { get; set; } = string.Empty;
    public string WearableId { get; set; } = string.Empty;
    public string BleTag { get; set; } = string.Empty;
    public string ForkliftCertExpiry { get; set; } = "N/A";
    public string ColdChainCertExpiry { get; set; } = "N/A";
    public string HazmatCertExpiry { get; set; } = "N/A";
    public string MedicalFitnessExpiry { get; set; } = "N/A";
    public string CertificationAlert { get; set; } = "OK";
    public decimal HourlyCostInr { get; set; }
    public string Status { get; set; } = "Active";
}

public class WarehouseGate : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Status { get; set; } = "Free";
    public string? CurrentTruckPlate { get; set; }
    public string? CurrentAsnNumber { get; set; }
    public string? UnloadingTaskInfo { get; set; }
    public string? DockNumber { get; set; }
    public string? SiteComplex { get; set; }
    public string? DockType { get; set; }
    public bool? TemperatureSeal { get; set; }
}

public class SetupMasterRecord : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string ScreenId { get; set; } = string.Empty;
    public string DataJson { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
    public string? CompanyId { get; set; } = "COMP-1000";
    public string? WarehouseId { get; set; } = "1";
}

public class PoApprovalRule : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string RuleCode { get; set; } = string.Empty;
    public int Level { get; set; }
    public decimal MinAmount { get; set; }
    public decimal MaxAmount { get; set; }
    public string ApproverRole { get; set; } = string.Empty;
    public string Site { get; set; } = "All Sites";
    public bool AutoApprovalAllowed { get; set; }
    public int SlaHours { get; set; } = 24;
    public string? Description { get; set; }
    public string Status { get; set; } = "Active";
}

public class ItemWiseInventoryDto
{
    public string SkuId { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string SkuName { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Uom { get; set; } = string.Empty;
    public decimal TotalOnHandQty { get; set; }
    public decimal AvailableQty { get; set; }
    public decimal QcHoldQty { get; set; }
    public decimal QuarantinedQty { get; set; }
    public decimal ReservedQty { get; set; }
    public int PalletCount { get; set; }
    public string StockStatus { get; set; } = "In Stock";
    public List<ItemLotSummaryDto> Lots { get; set; } = new();
}

public class ItemLotSummaryDto
{
    public string FuaCode { get; set; } = string.Empty;
    public string Lot { get; set; } = string.Empty;
    public string Expiry { get; set; } = string.Empty;
    public decimal Qty { get; set; }
    public string BinLocation { get; set; } = string.Empty;
    public string Zone { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public double TempReading { get; set; }
    public string Status { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
}

public class LpnGenerateRequest
{
    public string? FacilityCode { get; set; } = "BHW";
    public string? ContainerType { get; set; } = "PLT";
    public string? StorageSubtype { get; set; } = "FZ";
    public int Count { get; set; } = 1;
}

public class LpnGenerateResponse
{
    public bool Success { get; set; } = true;
    public List<string> Lpns { get; set; } = new();
    public string Message { get; set; } = string.Empty;
    public string RuleApplied { get; set; } = "[Warehouse.LpnPrefix]-[CurrentYear]-[6-Digit Zero-Padded Sequence]-[ContainerType]-[StorageSubtype]";
}

public class LpnRulePreviewDto
{
    public string FacilityPrefix { get; set; } = string.Empty;
    public int Year { get; set; }
    public int NextSequence { get; set; }
    public string ContainerType { get; set; } = string.Empty;
    public string StorageSubtype { get; set; } = string.Empty;
    public string SampleLpn { get; set; } = string.Empty;
    public string PatternRule { get; set; } = "[Warehouse.LpnPrefix]-[CurrentYear]-[6-Digit Zero-Padded Sequence]-[ContainerType]-[StorageSubtype]";
}

public class EmailNotificationLog : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string RecipientEmail { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string NotificationType { get; set; } = "GRN_RECEIPT"; // GRN_RECEIPT | PO_DISPATCH | ASN_APPROVAL | ASN_DISPATCH | VARIANCE_ALERT | TEST_SMTP
    public string Status { get; set; } = "Sent"; // Sent | Failed
    public string? ErrorMessage { get; set; }
    public string? EntityId { get; set; }
    public string? EntityType { get; set; }
    public string SentAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
    public double? DurationMs { get; set; }
}

public class InAppNotification : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Category { get; set; } = "Inbound"; // Inbound | Quality | Inventory | Outbound | System
    public string NotificationType { get; set; } = "PO_APPROVED"; // PO_CREATED | PO_APPROVED | PO_REJECTED | ASN_SUBMITTED | ASN_APPROVED | GRN_VERIFIED | GRN_VARIANCE_ALERT | DEBIT_NOTE_ISSUED
    public string Priority { get; set; } = "Normal"; // Normal | High | Critical | Info
    public string? EntityId { get; set; }
    public string? EntityType { get; set; } // PurchaseOrder | AsnNotice | GrnItem | SupplierDebitNote
    public string? ActionUrl { get; set; } // e.g. /inbound-grn or /po-creation
    public string? TargetSite { get; set; }
    public string? TargetUserId { get; set; } // specific user if any, or null for all / role-based
    public string? TargetRole { get; set; } // e.g. "Warehouse Manager", "Inbound Supervisor", "Superuser"
    public bool IsRead { get; set; } = false;
    public string? ReadAt { get; set; }
}

public class SupplierDebitNote : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string DebitNoteNumber { get; set; } = string.Empty;
    public string PoId { get; set; } = string.Empty;
    public string PoNumber { get; set; } = string.Empty;
    public string? GrnNumber { get; set; }
    public string SupplierClientId { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string? SupplierEmail { get; set; }
    public string IssueDate { get; set; } = string.Empty;
    public string Site { get; set; } = string.Empty;
    public int TotalShortageQty { get; set; }
    public double TaxableAmount { get; set; }
    public double GstRatePct { get; set; } = 18.0;
    public double GstAmount { get; set; }
    public double TotalDebitAmount { get; set; }
    public string Status { get; set; } = "Issued"; // Draft | Issued | Acknowledged | Settled | Cancelled
    public string? Remarks { get; set; }

    public List<SupplierDebitNoteItem> Items { get; set; } = new();
}

public class SupplierDebitNoteItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string DebitNoteId { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public string Uom { get; set; } = "Units";
    public int OrderedQty { get; set; }
    public int ReceivedQty { get; set; }
    public int ShortageQty { get; set; }
    public double UnitPrice { get; set; }
    public double ShortageAmount { get; set; }
    public string? Reason { get; set; }
    public bool Selected { get; set; } = true;
}




// =========================================================================================
// ORACLE WMS CARTONIZATION & PACKING EXTENDED ENTITIES
// =========================================================================================

[Table("WmsContainerLoadRelationships")]
public class WmsContainerLoadRelationship : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuDescription { get; set; }
    public string ContainerBoxCode { get; set; } = string.Empty;
    public string? ContainerDescription { get; set; }
    public double MaxUnitsPerContainer { get; set; }
    public string Uom { get; set; } = "Units";
    public string Site { get; set; } = "CFS Bhiwandi";
    public bool IsActive { get; set; } = true;
    public string? Remarks { get; set; }
}

[Table("WmsCartonGroups")]
public class WmsCartonGroup : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string GroupCode { get; set; } = string.Empty; // e.g. "CUST_A_PACK", "HEAVY_DUTY_PALLETS"
    public string GroupName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Site { get; set; } = "CFS Bhiwandi";
    public string AllowedBoxCodes { get; set; } = string.Empty; // Comma-delimited box codes
    public bool IsActive { get; set; } = true;
}

[Table("WmsCartonizationRules")]
public class WmsCartonizationRule : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string RuleCode { get; set; } = string.Empty;
    public string RuleName { get; set; } = string.Empty;
    public string RuleType { get; set; } = "Cartonization";
    public int Priority { get; set; } = 10;
    public string? CustomerName { get; set; } // Restriction: Transaction.Customer Name == 'ACME Corp'
    public string? CustomerTier { get; set; }
    public string? Carrier { get; set; } // Restriction: Order.Carrier == 'AirFreight'
    public string? OrderType { get; set; }
    public string? ItemCategory { get; set; }
    public string? CartonGroup { get; set; }
    public string TargetBoxCode { get; set; } = string.Empty; // Return outcome: Container Item = BOX_CUST_A
    public double? MinQty { get; set; }
    public double? MaxQty { get; set; }
    public string Site { get; set; } = "CFS Bhiwandi";
    public bool IsActive { get; set; } = true;
    public string? RestrictionsJson { get; set; }
    public string? Remarks { get; set; }
}

public class MobilePackRequestDto
{
    public string TargetLpn { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string Uom { get; set; } = "Units";
    public string? BoxTypeCode { get; set; }
    public string? OrderId { get; set; }
    public string? FromLocation { get; set; }
    public string OperatorName { get; set; } = "RF-OPERATOR";
    public string Site { get; set; } = "CFS Bhiwandi";
}

public class MobileUnpackRequestDto
{
    public string SourceLpn { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string? ToLocation { get; set; } = "STAGE-LANE-01";
    public string OperatorName { get; set; } = "RF-OPERATOR";
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? Reason { get; set; }
}

public class MobileSplitRequestDto
{
    public string SourceLpn { get; set; } = string.Empty;
    public string TargetLpn { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public double SplitQty { get; set; }
    public string OperatorName { get; set; } = "RF-OPERATOR";
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? Reason { get; set; }
}

public class MobileBulkPackRequestDto
{
    public string CriteriaType { get; set; } = "SALES_ORDER"; // SALES_ORDER, DELIVERY, STAGING_LANE
    public string CriteriaValue { get; set; } = string.Empty;
    public string? TargetBoxTypeCode { get; set; } // Optional override
    public string OperatorName { get; set; } = "RF-OPERATOR";
    public string Site { get; set; } = "CFS Bhiwandi";
}

public class MobilePackingResponseDto
{
    public bool Success { get; set; } = true;
    public string Message { get; set; } = string.Empty;
    public string Operation { get; set; } = "PACK"; // PACK, UNPACK, SPLIT, BULK_PACK, CONSOLIDATE
    public string? Lpn { get; set; }
    public string? ParentLpn { get; set; }
    public string? SkuCode { get; set; }
    public double Qty { get; set; }
    public string? BoxTypeCode { get; set; }
    public string? Location { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public List<string> GeneratedContainers { get; set; } = new();
}

[Table("WmsTransactionReasons")]
public class WmsTransactionReason : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string ReasonCode { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ReasonType { get; set; } = "SHIPPING_EXCEPTION"; // SHIPPING_EXCEPTION, PICKING_SHORTAGE, RECEIVING_DISCREPANCY, CYCLE_COUNT
    public string SystemAction { get; set; } = "NONE"; // NONE, SPLIT_DELIVERY, MOVE_TO_QUARANTINE, TRIGGER_CYCLE_COUNT, LOCK_LPN
    public string? TargetMaterialStatus { get; set; } // DAMAGED_HOLD, QUARANTINE, RE_INSPECT
    public bool IsMobileEnabled { get; set; } = true;
    public bool IsActive { get; set; } = true;
}

[Table("WmsRaInterfaceLines")]
public class WmsRaInterfaceLine : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string InterfaceLineId { get; set; } = string.Empty; // INT-XXXX
    public string SalesOrderNumber { get; set; } = string.Empty;
    public string DeliveryId { get; set; } = string.Empty;
    public string DeliveryNumber { get; set; } = string.Empty;
    public string LineType { get; set; } = "LINE"; // LINE or FREIGHT
    public string? SkuCode { get; set; }
    public string? Description { get; set; }
    public double Quantity { get; set; }
    public double UnitPrice { get; set; }
    public double LineAmount { get; set; }
    public double GrossWeightKg { get; set; }
    public string? FreightCarrier { get; set; }
    public string? WaybillBolNumber { get; set; }
    public string Status { get; set; } = "AWAITING_TRANSFER"; // AWAITING_TRANSFER, INTERFACED, VALIDATION_ERROR, BILLED
    public string? RejectionReason { get; set; }
    public string? ArInvoiceNumber { get; set; }
    public string? InterfacedAt { get; set; }
    public string? Site { get; set; } = "CFS Bhiwandi";
}

public class EzShipRequestDto
{
    public string DeliveryOrTripId { get; set; } = string.Empty;
    public string? DockDoor { get; set; }
    public string? VehicleNumber { get; set; }
    public string? DriverName { get; set; }
    public string? Carrier { get; set; }
    public string? OperatorName { get; set; } = "EZ-SHIP-OPERATOR";
    public string Site { get; set; } = "CFS Bhiwandi";
}

public class ShortShipRequestDto
{
    public string DeliveryId { get; set; } = string.Empty;
    public List<string> LoadedPalletLpns { get; set; } = new();
    public string ReasonCode { get; set; } = "TRUCK_FULL";
    public string? Remarks { get; set; }
    public bool LeaveStagedInLane { get; set; } = true; // true = Option A (Pallets stay in Staging Lane), false = Option B (Return to Bulk Storage)
    public string? VehicleNumber { get; set; }
    public string? DriverName { get; set; }
    public string? Carrier { get; set; }
    public string? DockDoor { get; set; }
    public string OperatorName { get; set; } = "DOCK-SUPERVISOR";
}

public class ShortShipResultDto
{
    public bool Success { get; set; } = true;
    public string Message { get; set; } = string.Empty;
    public string ShippedDeliveryNumber { get; set; } = string.Empty;
    public string BackorderDeliveryNumber { get; set; } = string.Empty;
    public double ShippedUnits { get; set; }
    public double BackorderedUnits { get; set; }
    public double ActualShippedWeightKg { get; set; }
    public double PlannedFreightAmount { get; set; }
    public double RecalculatedFreightAmount { get; set; }
    public string BolNumber { get; set; } = string.Empty;
    public string OptionTaken { get; set; } = "OPTION_A_REMAIN_IN_LANE"; // OPTION_A_REMAIN_IN_LANE or OPTION_B_RETURN_TO_STORAGE
    public string? ReturnPutawayTaskId { get; set; }
}

public class DockLpnDamageRequestDto
{
    public string PalletLpn { get; set; } = string.Empty;
    public string? DeliveryId { get; set; }
    public string ReasonCode { get; set; } = "BOX_DAMAGED";
    public string QuarantineLocator { get; set; } = "QUAR-01";
    public string? Remarks { get; set; }
    public string OperatorName { get; set; } = "DOCK-LEAD";
    public string Site { get; set; } = "CFS Bhiwandi";
}

public class LpnDamageResultDto
{
    public bool Success { get; set; } = true;
    public string Message { get; set; } = string.Empty;
    public string PalletLpn { get; set; } = string.Empty;
    public string PreviousLocation { get; set; } = string.Empty;
    public string QuarantineLocation { get; set; } = "QUAR-01";
    public string MaterialStatus { get; set; } = "DAMAGED_HOLD";
    public string SystemActionExecuted { get; set; } = "MOVE_TO_QUARANTINE";
    public string TransactionId { get; set; } = string.Empty;
}

public class AutoInvoiceBatchResultDto
{
    public int ProcessedCount { get; set; }
    public int SucceededCount { get; set; }
    public int FailedCount { get; set; }
    public double TotalInvoicedAmount { get; set; }
    public List<string> GeneratedInvoiceNumbers { get; set; } = new();
    public List<string> ValidationErrors { get; set; } = new();
    public string Message { get; set; } = string.Empty;
}


