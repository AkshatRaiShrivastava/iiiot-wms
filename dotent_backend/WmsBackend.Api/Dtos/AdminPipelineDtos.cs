namespace WmsBackend.Api.Dtos;

public class AdminPipelineOrderDto
{
    public string Id { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientName { get; set; } = string.Empty;
    public int LineCount { get; set; }
    public string Priority { get; set; } = "Standard";
    public string CutoffTime { get; set; } = string.Empty;
    public string Status { get; set; } = "Unallocated";
    public string CurrentStage { get; set; } = "Booked"; // Booked, Waved, Picking, Packed, Staged, Shipped
    public int StageIndex { get; set; } = 1; // 1 to 6
    public string Site { get; set; } = string.Empty;
    public string? Carrier { get; set; }
    public string? DestinationCity { get; set; }
    public string? ShipToAddress { get; set; }
    public string CustomerTier { get; set; } = "Standard";
    public string? ScheduledShipDate { get; set; }
    public string? CreatedAt { get; set; }

    public double TotalOrderedQty { get; set; }
    public double TotalAllocatedQty { get; set; }
    public double TotalPickedQty { get; set; }
    public double TotalPackedQty { get; set; }
    public double TotalShippedQty { get; set; }

    // Progress percentages
    public double AllocatedPct { get; set; }
    public double PickedPct { get; set; }
    public double PackedPct { get; set; }
    public double ShippedPct { get; set; }

    // Linked operational metadata
    public string? WaveId { get; set; }
    public string? WaveNumber { get; set; }
    public int PickTasksCount { get; set; }
    public int CompletedPickTasksCount { get; set; }
    public int CartonsCount { get; set; }
    public List<string> CartonIds { get; set; } = new();
    public string? StagingLane { get; set; }
    public string? DispatchId { get; set; }
    public string? VehicleNo { get; set; }

    // Exception flags
    public bool IsOnHold { get; set; }
    public string? HoldReason { get; set; }
    public bool IsBackordered { get; set; }
    public bool HasShortPick { get; set; }
    public bool IsSlaBreachWarning { get; set; }

    // Multi-Delivery tracking
    public bool AllowPartialDelivery { get; set; } = true;
    public string DeliverySplitStatus { get; set; } = "SINGLE"; // SINGLE, PARTIALLY_DELIVERED, SPLIT_ACTIVE
    public int DeliveryCount { get; set; } = 1;
    public List<AdminDeliverySummaryDto> Deliveries { get; set; } = new();

    // Item breakdown
    public List<AdminOrderLineDto> Lines { get; set; } = new();
}

public class AdminDeliverySummaryDto
{
    public string Id { get; set; } = string.Empty;
    public string DeliveryNumber { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public int DeliverySequence { get; set; } = 1;
    public string DeliveryType { get; set; } = "STANDARD"; // STANDARD, PARTIAL_INITIAL, BACKORDER_REMAINDER
    public string Status { get; set; } = "OPEN";
    public double TotalLinesCount { get; set; }
    public double TotalUnits { get; set; }
    public string? WaveId { get; set; }
    public string? Carrier { get; set; }
    public bool IsBackorderDelivery { get; set; }
    public string? LinkedInboundPoNumber { get; set; }
    public string? HoldReason { get; set; }
}

public class AdminOrderLineDto
{
    public string Id { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public int LineNumber { get; set; }
    public string SkuCode { get; set; } = string.Empty;
    public string? SkuDescription { get; set; }
    public double OrderedQty { get; set; }
    public double AllocatedQty { get; set; }
    public double PickedQty { get; set; }
    public double PackedQty { get; set; }
    public double ShippedQty { get; set; }
    public double AvailableWarehouseQty { get; set; } // Real-time free stock in bins
    public double ShortageQty { get; set; }           // OrderedQty - AvailableWarehouseQty
    public string StockAvailabilityStatus { get; set; } = "IN_STOCK"; // IN_STOCK, PARTIAL, OUT_OF_STOCK
    public string? DeliveryId { get; set; }
    public int DeliverySequence { get; set; } = 1;
    public string Uom { get; set; } = "Units";
    public string Status { get; set; } = "Awaiting_Allocation";
    public string? RequiredLotNumber { get; set; }
    public string? AllocatedLocation { get; set; }
}

public class SplitOrderDeliveryRequestDto
{
    public string OrderId { get; set; } = string.Empty;
    public string OperatorName { get; set; } = "Operations Admin";
    public List<SplitLineItemDto> SplitLines { get; set; } = new();
    public bool AutoWavePartialDelivery { get; set; } = true;
    public bool PlaceBackorderOnHold { get; set; } = true;
    public string? LinkedInboundPoNumber { get; set; }
}

public class SplitLineItemDto
{
    public string OrderLineId { get; set; } = string.Empty;
    public string SkuCode { get; set; } = string.Empty;
    public double ShipNowQty { get; set; }      // Delivered in Delivery #1
    public double BackorderQty { get; set; }   // Retained in Delivery #2
}

public class SplitOrderDeliveryResultDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Delivery1Number { get; set; } = string.Empty;
    public string Delivery2Number { get; set; } = string.Empty;
    public double TotalShipNowUnits { get; set; }
    public double TotalBackorderUnits { get; set; }
}

public class AdminOrderTimelineEventDto
{
    public string Id { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public string Stage { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Timestamp { get; set; } = string.Empty;
    public string Operator { get; set; } = string.Empty;
    public string Status { get; set; } = "Completed"; // Completed, Warning, Failed, Info
    public string Icon { get; set; } = "pi-check";
}

public class AdminOrderHoldRequest
{
    public bool IsHold { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string? ChangedBy { get; set; }
}

public class AdminOrderPriorityRequest
{
    public string Priority { get; set; } = "Standard"; // Standard, Rush, Emergency
    public string? ChangedBy { get; set; }
}

public class AdminOrderBatchRequest
{
    public List<string> OrderIds { get; set; } = new();
    public string Action { get; set; } = string.Empty; // BATCH_WAVE, BATCH_HOLD, BATCH_RELEASE, BATCH_CANCEL, CHANGE_CARRIER, RUSH_PRIORITY
    public string? Payload { get; set; }
    public string? Operator { get; set; }
}

public class AdminOrderBatchResult
{
    public int TotalRequested { get; set; }
    public int SucceededCount { get; set; }
    public int FailedCount { get; set; }
    public List<string> Messages { get; set; } = new();
}

