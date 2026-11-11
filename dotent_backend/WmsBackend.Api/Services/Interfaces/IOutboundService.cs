using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IOutboundService
{
    // Wave & Orders Ingestion
    Task<IEnumerable<WaveItem>> GetAllWavesAsync();
    Task<WaveItem?> GetWaveByIdAsync(string id);
    Task<IEnumerable<OrderItem>> GetAllOrdersAsync();
    Task<OrderItem?> GetOrderByIdAsync(string id);
    Task<IEnumerable<OrderLine>> GetOrderLinesAsync(string orderId);
    Task<OrderLine?> GetOrderLineByIdAsync(string lineId);
    Task<OrderLine> CreateOrderLineAsync(OrderLine line);
    Task<OrderLine> UpdateOrderLineAsync(OrderLine line);
    Task<bool> DeleteOrderLineAsync(string lineId);

    // Wave Templates & Rules Automation
    Task<IEnumerable<WmsWaveTemplate>> GetAllWaveTemplatesAsync();
    Task<WmsWaveTemplate?> GetWaveTemplateByIdAsync(string id);
    Task<WmsWaveTemplate> CreateWaveTemplateAsync(WmsWaveTemplate template);

    // Shipping Layer: Delivery Consolidation & Ship Sets
    Task<IEnumerable<WmsDelivery>> GetAllDeliveriesAsync(string? site = null);
    Task<WmsDelivery?> GetDeliveryByIdAsync(string id);
    Task<IEnumerable<WmsDelivery>> ConsolidateOrdersIntoDeliveriesAsync(string site);
    Task<bool> ValidateShipSetIntegrityAsync(string orderId);

    // Workload Packaging & Pick Slips (Zone, Bulk, Cluster, Order)
    Task<IEnumerable<WmsPickSlip>> GetPickSlipsByWaveAsync(string waveId);
    Task<IEnumerable<WmsPickSlip>> GeneratePickSlipsAsync(string waveId, string groupingRule);

    // Advanced Multi-Package Wave Building
    Task<WaveItem> BuildWaveWithRulesAsync(WmsWaveBuildRequestDto request, string? userId);

    // Allocation & Reservation (Directed Picking Engine)
    Task<WaveAllocationResultDto> ReleaseAndAllocateWaveAsync(string waveId, string? userId);
    Task<WaveAllocationResultDto> AllocateOrderAsync(string orderId, string? userId);
    Task<IEnumerable<WmsSoftAllocation>> GetSoftAllocationsAsync(string? orderId = null, string? waveId = null);
    Task<int> ReleaseSoftAllocationsByWaveAsync(string waveId);

    // Pick Tasks Execution & Exceptions
    Task<IEnumerable<PickTask>> GetAllPickTasksAsync();
    Task<PickTask?> GetPickTaskByIdAsync(string taskId);
    Task<bool> ConfirmPickTaskAsync(string taskId, double confirmedQty, string? operatorName, string? toLpn);
    Task<ShortPickResultDto> HandleShortPickAsync(string taskId, ShortPickRequestDto request);

    // Task Type Assignment Engine (Equipment & Skill Routing)
    Task<IEnumerable<WmsTaskTypeRule>> GetAllTaskTypeRulesAsync();
    Task<WmsTaskTypeRule?> GetTaskTypeRuleByIdAsync(string id);
    Task<WmsTaskTypeRule> CreateTaskTypeRuleAsync(WmsTaskTypeRule rule);
    Task<WmsTaskTypeRule> UpdateTaskTypeRuleAsync(WmsTaskTypeRule rule);
    Task<bool> DeleteTaskTypeRuleAsync(string id);
    Task<(string TaskType, string EquipmentCode, string? RequiredSkill)> EvaluateTaskTypeAsync(double weightKg, int rackLevel, string? packagingLevel, string? zone);

    // Cartonization & Container Management
    Task<CartonizationResultDto> CalculateCartonizationAsync(string orderId);
    Task<IEnumerable<WmsCartonBoxMaster>> GetCartonBoxMastersAsync();
    Task<IEnumerable<CartonItem>> GetAllCartonsAsync();
    Task<CartonItem?> GetCartonByIdAsync(string cartonId);
    Task<CartonItem> PackCartonAsync(string cartonId, double actualWeight, string? packedBy);

    // Shipping & Dispatch Execution (EZ Ship, LPN Ship, Dock Door Ship)
    Task<IEnumerable<DispatchItem>> GetAllDispatchesAsync();
    Task<DispatchItem?> GetDispatchByIdAsync(string id);
    Task<IEnumerable<WmsDockStagingMapping>> GetDockStagingMappingsAsync();
    Task<bool> VerifyAndLoadLpnAsync(LpnShipRequest request);
    Task<ShipmentConfirmResultDto> ConfirmShipmentAsync(string dispatchId, string? userId);
    Task<IEnumerable<PutawayTask>> GetAllPutawayTasksAsync();

    // Phase 2: Crossdocking Engine (Inbound to Outbound Shortage Intercept)
    Task<CrossdockEvaluateResultDto> EvaluateCrossdockOpportunityAsync(CrossdockEvaluateRequestDto request);
    Task<IEnumerable<WmsCrossdockRule>> GetAllCrossdockRulesAsync();
    Task<WmsCrossdockRule> CreateCrossdockRuleAsync(WmsCrossdockRule rule);
    Task<WmsCrossdockRule> UpdateCrossdockRuleAsync(WmsCrossdockRule rule);
    Task<bool> DeleteCrossdockRuleAsync(string id);

    // Phase 2: Strategy Search Order Matrix
    Task<IEnumerable<WmsPickingStrategy>> GetAllPickingStrategiesAsync();
    Task<WmsPickingStrategy?> GetPickingStrategyByIdAsync(string id);
    Task<WmsPickingStrategy> CreatePickingStrategyAsync(WmsPickingStrategy strategy);
    Task<WmsPickingStrategy> UpdatePickingStrategyAsync(WmsPickingStrategy strategy);
    Task<bool> DeletePickingStrategyAsync(string id);

    // Phase 2: Trip & Stop Consolidation
    Task<IEnumerable<WmsTrip>> GetAllTripsAsync();
    Task<WmsTrip?> GetTripByIdAsync(string id);
    Task<WmsTrip> ConsolidateDeliveriesIntoTripAsync(TripConsolidationRequestDto request, string? userId);
    Task<bool> AssignTripDockDoorAsync(string tripId, string dockDoor, string? userId);
    Task<bool> UpdateTripStatusAsync(string tripId, string status, string? userId);

    // Phase 2: Customer Compliance Label Format Routing
    Task<IEnumerable<WmsComplianceLabelRule>> GetAllComplianceLabelRulesAsync();
    Task<ComplianceLabelRenderResultDto> RenderComplianceLabelAsync(ComplianceLabelRenderRequestDto request);

    // Phase 3: Directed Picking Rules Engine, Strategy Assignments & Simulation
    Task<IEnumerable<WmsPickingRule>> GetAllPickingRulesAsync();
    Task<WmsPickingRule?> GetPickingRuleByIdAsync(string id);
    Task<WmsPickingRule> CreatePickingRuleAsync(WmsPickingRule rule);
    Task<WmsPickingRule> UpdatePickingRuleAsync(WmsPickingRule rule);
    Task<bool> DeletePickingRuleAsync(string id);

    Task<IEnumerable<WmsStrategyAssignment>> GetAllStrategyAssignmentsAsync();
    Task<WmsStrategyAssignment?> GetStrategyAssignmentByIdAsync(string id);
    Task<WmsStrategyAssignment> CreateStrategyAssignmentAsync(WmsStrategyAssignment assignment);
    Task<WmsStrategyAssignment> UpdateStrategyAssignmentAsync(WmsStrategyAssignment assignment);
    Task<bool> DeleteStrategyAssignmentAsync(string id);

    Task<PickingRuleSimulateResultDto> SimulatePickingRuleAsync(PickingRuleSimulateRequestDto request);
    Task<PackStationChecklistDto> GetPackStationChecklistAsync(string orderId);

    // Phase 4:WMS Cartonization Rules, Container-Load Relationships & Mobile Packing
    Task<IEnumerable<WmsContainerLoadRelationship>> GetAllContainerLoadRelationshipsAsync();
    Task<WmsContainerLoadRelationship?> GetContainerLoadRelationshipByIdAsync(string id);
    Task<WmsContainerLoadRelationship> SaveContainerLoadRelationshipAsync(WmsContainerLoadRelationship rel);
    Task<bool> DeleteContainerLoadRelationshipAsync(string id);

    Task<IEnumerable<WmsCartonGroup>> GetAllCartonGroupsAsync();
    Task<WmsCartonGroup> SaveCartonGroupAsync(WmsCartonGroup group);
    Task<bool> DeleteCartonGroupAsync(string id);

    Task<IEnumerable<WmsCartonizationRule>> GetAllCartonizationRulesAsync();
    Task<WmsCartonizationRule?> GetCartonizationRuleByIdAsync(string id);
    Task<WmsCartonizationRule> SaveCartonizationRuleAsync(WmsCartonizationRule rule);
    Task<bool> DeleteCartonizationRuleAsync(string id);

    Task<WmsCartonBoxMaster> SaveCartonBoxMasterAsync(WmsCartonBoxMaster box);
    Task<bool> DeleteCartonBoxMasterAsync(string boxCode);

    Task<MobilePackingResponseDto> ExecuteMobilePackAsync(MobilePackRequestDto dto);
    Task<MobilePackingResponseDto> ExecuteMobileUnpackAsync(MobileUnpackRequestDto dto);
    Task<MobilePackingResponseDto> ExecuteMobileSplitAsync(MobileSplitRequestDto dto);
    Task<MobilePackingResponseDto> ExecuteMobileBulkPackAsync(MobileBulkPackRequestDto dto);

    // Phase 5: Outbound Sales Order Pipeline Admin Console & Exception Interventions
    Task<IEnumerable<WmsBackend.Api.Dtos.AdminPipelineOrderDto>> GetAdminPipelineOrdersAsync(string? site = null);
    Task<bool> SetOrderHoldStatusAsync(string orderId, bool isHold, string reason, string? changedBy);
    Task<bool> UpdateOrderPriorityAsync(string orderId, string priority, string? changedBy);
    Task<bool> DeallocateOrderAsync(string orderId, string? operatorName);
    Task<WmsBackend.Api.Dtos.AdminOrderBatchResult> ExecuteBatchOrderActionAsync(WmsBackend.Api.Dtos.AdminOrderBatchRequest request);
    Task<IEnumerable<WmsBackend.Api.Dtos.AdminOrderTimelineEventDto>> GetOrderTimelineAsync(string orderId);
    Task<WmsBackend.Api.Dtos.SplitOrderDeliveryResultDto> SplitOrderForPartialDeliveryAsync(WmsBackend.Api.Dtos.SplitOrderDeliveryRequestDto dto);
    Task<bool> HoldOrderForStockoutAsync(string orderId, string reason, string operatorName);

    // Phase 6: EZ Ship, Shipping Exceptions (Short Ship & Dock LPN Damage) & AR AutoInvoice
    Task<ShipmentConfirmResultDto> EzShipAsync(EzShipRequestDto request);
    Task<ShortShipResultDto> ExecuteShortShipAsync(ShortShipRequestDto request);
    Task<LpnDamageResultDto> ReportDockLpnDamageAsync(DockLpnDamageRequestDto request);
    Task<AutoInvoiceBatchResultDto> RunAutoInvoiceBatchAsync(string? site, string? userId);
    Task<bool> RevalidateAutoInvoiceLineAsync(string lineId);
}

