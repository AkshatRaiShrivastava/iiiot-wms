using System.Text.Json.Serialization;

namespace WmsBackend.Api.Models;

public abstract class AuditableEntity
{
    public string? CreatedBy { get; set; }
    public string? CreatedAt { get; set; }
    public string? UpdatedBy { get; set; }
    public string? UpdatedAt { get; set; }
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
    public string? Password { get; set; }
    public string? Role { get; set; }
    public string? Site { get; set; }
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
    public bool IsClient { get; set; }
    public bool IsProvider { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string Status { get; set; } = "Active";
}

public class Supplier : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string SupplierCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? ContactEmail { get; set; }
}

public class SkuItem : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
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
    public string QcStatus { get; set; } = "Pending QC";
    public string? QcRemarks { get; set; }
    public string DocStatus { get; set; } = "Partial";
    public string OverallStatus { get; set; } = "In Progress";
    public string Site { get; set; } = string.Empty;
    public string Dock { get; set; } = string.Empty;
    public string? AssignedGateNumber { get; set; }
    public string? ReceivedByUserId { get; set; }
    public List<GrnLineItem> LineItems { get; set; } = new();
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
    public string AutoReleaseTime { get; set; } = string.Empty;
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
}

public class PickTask : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string TaskId { get; set; } = string.Empty;
    public string WaveId { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string SkuDescription { get; set; } = string.Empty;
    public double Qty { get; set; }
    public string FromLocation { get; set; } = string.Empty;
    public string OperatorName { get; set; } = string.Empty;
    public string? EquipmentCode { get; set; }
    public double? CoordX { get; set; }
    public double? CoordY { get; set; }
    public double? CoordZ { get; set; }
    public string VisionStatus { get; set; } = "Scanning";
    public string Status { get; set; } = "Assigned";
    public string Site { get; set; } = string.Empty;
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
}

public class ZoneStorageLine : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string SubinventoryId { get; set; } = string.Empty;
    public string ZoneCode { get; set; } = string.Empty;
    public string StorageLine { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
}

public class AisleRack : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string ZoneStorageLineId { get; set; } = string.Empty;
    public string AisleCode { get; set; } = string.Empty;
    public string RackCode { get; set; } = string.Empty;
    public string MaxWeightKg { get; set; } = "5000 kg";
    public string Status { get; set; } = "Active";
}

public class RackLayer : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string AisleRackId { get; set; } = string.Empty;
    public string LayerCode { get; set; } = string.Empty;
    public string Type { get; set; } = "Multi-Level Bin Tier";
    public string HeightMeters { get; set; } = "1.8m";
    public string Status { get; set; } = "Active";
}

public class StockLocator : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string RackLayerId { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Subinventory { get; set; } = string.Empty;
    public int CapacityUnits { get; set; } = 2;
    public string Status { get; set; } = "Active";
}

public class LocationHierarchyRecord : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string Organization { get; set; } = string.Empty;
    public string Subinventory { get; set; } = string.Empty;
    public string ZoneStorageLine { get; set; } = string.Empty;
    public string AisleRack { get; set; } = string.Empty;
    public string RackLevelLayer { get; set; } = string.Empty;
    public string LocatorCode { get; set; } = string.Empty;
    public string CoordXYZ { get; set; } = string.Empty;
    public string OuterLpn { get; set; } = string.Empty;
    public string InnerLpn { get; set; } = string.Empty;
    public string ItemSku { get; set; } = string.Empty;
    public string SerialNumber { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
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
    public string Status { get; set; } = "Active";
}

public class RegionConfig : AuditableEntity
{
    public string Id { get; set; } = string.Empty;
    public string RegionName { get; set; } = string.Empty;
    public string GstStateCode { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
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

