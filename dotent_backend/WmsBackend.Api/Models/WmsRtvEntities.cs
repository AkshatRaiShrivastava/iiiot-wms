using System.ComponentModel.DataAnnotations.Schema;

namespace WmsBackend.Api.Models;

[Table("Wms_Rtv_Orders")]
public class WmsRtvOrder
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string RtvNumber { get; set; } = string.Empty;
    public string VendorRmaNumber { get; set; } = string.Empty;
    public string SupplierClientId { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string? SupplierEmail { get; set; }
    public string? PoNumber { get; set; }
    public string? GrnNumber { get; set; }
    public string WarehouseId { get; set; } = string.Empty;
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? DebitNoteId { get; set; }
    public string? DebitNoteNumber { get; set; }
    public string? CreditNoteNumber { get; set; }
    public double? CreditNoteAmount { get; set; }
    public string? CreditNoteReceivedAt { get; set; }
    public int TotalItemsCount { get; set; }
    public double TotalQuantity { get; set; }
    public double TotalAmount { get; set; }
    public string Status { get; set; } = "RTV_AUTHORIZED"; // RTV_DRAFT, RTV_AUTHORIZED, RTV_PICKED, RTV_DISPATCHED, RTV_CLOSED, RTV_CANCELLED
    public string? CarrierName { get; set; }
    public string? VehicleNumber { get; set; }
    public string? TrackingNumber { get; set; }
    public string? DockDoor { get; set; }
    public string? DispatchedAt { get; set; }
    public string? DispatchedBy { get; set; }
    public string? ClosedAt { get; set; }
    public string? ClosedBy { get; set; }
    public string? Remarks { get; set; }
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
    public string? CreatedBy { get; set; }
    public string? UpdatedAt { get; set; }
    public string? UpdatedBy { get; set; }
    public bool IsDeleted { get; set; } = false;

    [ForeignKey("RtvOrderId")]
    public List<WmsRtvLine> Lines { get; set; } = new();
}

[Table("Wms_Rtv_Lines")]
public class WmsRtvLine
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string RtvOrderId { get; set; } = string.Empty;
    public int LineNumber { get; set; } = 1;
    public string? FuaId { get; set; }
    public string LpnNumber { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuName { get; set; }
    public string? LotNumber { get; set; }
    public string? ExpiryDate { get; set; }
    public double Quantity { get; set; }
    public string Uom { get; set; } = "Units";
    public double UnitPrice { get; set; }
    public double TotalAmount { get; set; }
    public string SourceZone { get; set; } = "ZN-QUAR";
    public string SourceBin { get; set; } = "BIN-QUAR-01-A01";
    public string DefectCategory { get; set; } = "Physical Damage";
    public string? DefectRemarks { get; set; }
    public string PickStatus { get; set; } = "PENDING"; // PENDING, PICKED, DISPATCHED
    public string? PickedAt { get; set; }
    public string? PickedBy { get; set; }
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
}

[Table("Wms_Rtv_Pick_Tasks")]
public class WmsRtvPickTask
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string TaskNumber { get; set; } = string.Empty;
    public string RtvOrderId { get; set; } = string.Empty;
    public string RtvLineId { get; set; } = string.Empty;
    public string LpnNumber { get; set; } = string.Empty;
    public string QuarantineBin { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public double Quantity { get; set; }
    public string TargetStagingLocation { get; set; } = "STAGE-OUT-RTV";
    public string Status { get; set; } = "ASSIGNED"; // ASSIGNED, PICKED, DISPATCHED
    public string? AssignedToUserId { get; set; }
    public string? ConfirmedAt { get; set; }
    public string? ConfirmedBy { get; set; }
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
}

// DTOs for RTV Flow
public class QuarantineTransferDto
{
    public string FuaId { get; set; } = string.Empty;
    public string? LpnNumber { get; set; }
    public string TargetQuarantineBin { get; set; } = "BIN-QUAR-01-A01";
    public string DefectCategory { get; set; } = "Cold Chain Breach";
    public string Reason { get; set; } = "Defective stock isolated for Return To Vendor";
    public string WarehouseId { get; set; } = string.Empty;
}

public class CreateRtvOrderDto
{
    public string VendorRmaNumber { get; set; } = string.Empty;
    public string SupplierClientId { get; set; } = string.Empty;
    public string SupplierName { get; set; } = string.Empty;
    public string? SupplierEmail { get; set; }
    public string? PoNumber { get; set; }
    public string? GrnNumber { get; set; }
    public string WarehouseId { get; set; } = string.Empty;
    public string Site { get; set; } = "CFS Bhiwandi";
    public string? CarrierName { get; set; }
    public string? Remarks { get; set; }
    public List<CreateRtvLineDto> Lines { get; set; } = new();
}

public class CreateRtvLineDto
{
    public string? FuaId { get; set; }
    public string LpnNumber { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuName { get; set; }
    public string? LotNumber { get; set; }
    public string? ExpiryDate { get; set; }
    public double Quantity { get; set; }
    public string Uom { get; set; } = "Units";
    public double UnitPrice { get; set; }
    public string SourceZone { get; set; } = "ZN-QUAR";
    public string SourceBin { get; set; } = "BIN-QUAR-01-A01";
    public string DefectCategory { get; set; } = "Physical Damage";
    public string? DefectRemarks { get; set; }
}

public class RtvPickConfirmDto
{
    public string TaskId { get; set; } = string.Empty;
    public string ScannedLpn { get; set; } = string.Empty;
    public string TargetStagingLocation { get; set; } = "STAGE-OUT-RTV";
    public string? Remarks { get; set; }
}

public class RtvShipConfirmDto
{
    public string ScannedDockDoor { get; set; } = "DOCK-03";
    public string? CarrierName { get; set; }
    public string? VehicleNumber { get; set; }
    public string? TrackingNumber { get; set; }
    public string? DispatchRemarks { get; set; }
}

public class RtvCreditReconciliationDto
{
    public string CreditNoteNumber { get; set; } = string.Empty;
    public double CreditNoteAmount { get; set; }
    public string? SettlementRemarks { get; set; }
}
