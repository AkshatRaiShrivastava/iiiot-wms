using System.ComponentModel.DataAnnotations.Schema;

namespace WmsBackend.Api.Models;

[Table("Wms_Qa_Rejection_Details")]
public class WmsQaRejectionDetail : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string GrnId { get; set; } = string.Empty;
    public string GrnLineItemId { get; set; } = string.Empty;
    public string? FuaId { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuName { get; set; }
    public string? BatchNumber { get; set; }
    public string? LotNumber { get; set; }
    public double SampleInspectedQty { get; set; }
    public double RejectedQty { get; set; }
    public string Uom { get; set; } = "Units";
    public string DefectCode { get; set; } = string.Empty;
    public string DefectCategory { get; set; } = string.Empty;
    public string DefectSeverity { get; set; } = "Major";
    public string? InspectionMethod { get; set; }
    public string? PhotoEvidenceUrlsJson { get; set; }
    public bool CorrectiveActionRequired { get; set; }
    public string InspectorUserId { get; set; } = string.Empty;
    public string InspectorName { get; set; } = string.Empty;
    public string InspectionDate { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
    public string Status { get; set; } = "LOGGED"; // LOGGED, UNDER_REVIEW, DISPOSITIONED, RESOLVED
    public string? DispositionRecordId { get; set; }
    public string? Remarks { get; set; }
}

[Table("Wms_Rma_Headers")]
public class WmsRmaHeader : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string RmaNumber { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string? CustomerEmail { get; set; }
    public string? CustomerPhone { get; set; }
    public string? OriginalOrderNumber { get; set; }
    public string? OriginalInvoiceNumber { get; set; }
    public string WarehouseId { get; set; } = string.Empty;
    public string? WarehouseName { get; set; }
    public string ReturnType { get; set; } = "CUSTOMER_RETURN"; // CUSTOMER_RETURN, COMMERCIAL_REJECT, RECALL
    public string ReturnReason { get; set; } = string.Empty;
    public string Status { get; set; } = "REQUESTED"; // REQUESTED, APPROVED, IN_TRANSIT, RECEIVED, INSPECTED, CLOSED, CANCELLED
    public double TotalExpectedQty { get; set; }
    public double TotalReceivedQty { get; set; }
    public string? CarrierName { get; set; }
    public string? TrackingNumber { get; set; }
    public string? AuthorizedBy { get; set; }
    public string? AuthorizedAt { get; set; }
    public string? Notes { get; set; }
    public List<WmsRmaLine> Lines { get; set; } = new();
}

[Table("Wms_Rma_Lines")]
public class WmsRmaLine : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string RmaHeaderId { get; set; } = string.Empty;
    public int LineNumber { get; set; } = 1;
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuName { get; set; }
    public double ExpectedQty { get; set; }
    public double ReceivedQty { get; set; }
    public double AcceptedQty { get; set; }
    public double RejectedQty { get; set; }
    public string Uom { get; set; } = "Units";
    public string? BatchNumber { get; set; }
    public double OriginalUnitPrice { get; set; }
    public double RestockFee { get; set; }
    public string MaterialStatus { get; set; } = "RETURNS_HOLD"; // RETURNS_HOLD, QUARANTINE, AVAILABLE, SCRAP
    public string? DispositionAction { get; set; } // RESTOCK, REWORK, RTV_VENDOR, SCRAP
    public string? AssignedZone { get; set; } = "RETURN-ZONE";
    public string? AssignedBin { get; set; }
    public string? Notes { get; set; }
}

[Table("Wms_Inventory_Transaction_History")]
public class WmsInventoryTransactionHistory
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string TransactionNumber { get; set; } = string.Empty;
    public string TransactionDate { get; set; } = DateTime.UtcNow.ToString("o");
    public string TransactionType { get; set; } = string.Empty; // MANUAL_CORRECTION, RECEIVING, PUTAWAY, PICK, CYCLE_COUNT, SCRAP_WRITEOFF, RMA_RECEIPT, STATUS_CHANGE
    public string WarehouseId { get; set; } = string.Empty;
    public string? WarehouseName { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuName { get; set; }
    public string? BatchNumber { get; set; }
    public string? LpnNumber { get; set; }
    public string? FromZone { get; set; }
    public string? FromBin { get; set; }
    public string? ToZone { get; set; }
    public string? ToBin { get; set; }
    public string? FromStatus { get; set; }
    public string? ToStatus { get; set; }
    public double BeforeQty { get; set; }
    public double DeltaQty { get; set; }
    public double AfterQty { get; set; }
    public string Uom { get; set; } = "Units";
    public string ReferenceDocType { get; set; } = string.Empty; // GRN, PO, RMA, CYCLE_VARIANCE, DESKTOP_CORRECTION
    public string ReferenceDocNumber { get; set; } = string.Empty;
    public string? ReferenceLineId { get; set; }
    public string ReasonCode { get; set; } = string.Empty; // CLERICAL_MISTAKE, DAMAGE_IN_TRANSIT, SCALE_DISCREPANCY, BREAKAGE, MISCOUNT
    public string? ReasonRemarks { get; set; }
    public string? TransactedByUserId { get; set; }
    public string TransactedByUserName { get; set; } = string.Empty;
    public string TransactedByUserRole { get; set; } = string.Empty;
    public bool IsReversal { get; set; }
    public string? ReversedTransactionId { get; set; }
    public string CreatedAt { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
}

public class DesktopInventoryAdjustmentDto
{
    public string WarehouseId { get; set; } = string.Empty;
    public string? WarehouseName { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string? BatchNumber { get; set; }
    public string? LpnNumber { get; set; }
    public string? Zone { get; set; }
    public string? Bin { get; set; }
    public string TargetEntity { get; set; } = "Fua"; // "Fua" or "GrnLineItem" or "Manual"
    public string? EntityId { get; set; }
    public double NewQty { get; set; }
    public string ReasonCode { get; set; } = "CLERICAL_MISTAKE";
    public string? ReasonRemarks { get; set; }
    public string? ReferenceDocNumber { get; set; }
}

public class RmaReceiveLineDto
{
    public string LineId { get; set; } = string.Empty;
    public double ReceivedQty { get; set; }
    public double AcceptedQty { get; set; }
    public double RejectedQty { get; set; }
    public string? BatchNumber { get; set; }
    public string? AssignedZone { get; set; } = "RETURN-ZONE";
    public string? AssignedBin { get; set; }
    public string? Notes { get; set; }
}

public class RmaReceiveRequestDto
{
    public string WarehouseId { get; set; } = string.Empty;
    public string? CarrierName { get; set; }
    public string? TrackingNumber { get; set; }
    public List<RmaReceiveLineDto> Lines { get; set; } = new();
}
