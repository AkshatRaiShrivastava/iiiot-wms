using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

// =========================================================================================
// 1. ORDERS CONTROLLER
// =========================================================================================
[Route("api/v1/orders")]
public class OrdersController : ApiControllerBase<OrderItem>
{
    private readonly IOutboundService _outboundService;

    public OrdersController(IRepository<OrderItem> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(OrderItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllOrdersAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _outboundService.GetOrderByIdAsync(id);
        if (item == null) return NotFound(new { message = $"Order '{id}' not found" });
        return Ok(new { data = item });
    }

    [HttpGet("{id}/lines")]
    public async Task<IActionResult> GetOrderLines(string id)
    {
        var lines = await _outboundService.GetOrderLinesAsync(id);
        return Ok(new { data = lines });
    }

    [HttpPost("{id}/lines")]
    public async Task<IActionResult> AddOrderLine(string id, [FromBody] OrderLine line)
    {
        line.OrderId = id;
        var created = await _outboundService.CreateOrderLineAsync(line);
        return Ok(new { message = "Order line added successfully", data = created });
    }

    [HttpPost("{id}/allocate")]
    public async Task<IActionResult> AllocateOrder(string id, [FromQuery] string? userId)
    {
        var result = await _outboundService.AllocateOrderAsync(id, userId);
        return Ok(result);
    }

    [HttpGet("{id}/cartonization")]
    public async Task<IActionResult> GetCartonization(string id)
    {
        var result = await _outboundService.CalculateCartonizationAsync(id);
        return Ok(new { data = result });
    }
}

// =========================================================================================
// 2. ORDER LINES CONTROLLER
// =========================================================================================
[Route("api/v1/orderLines")]
public class OrderLinesController : ApiControllerBase<OrderLine>
{
    private readonly IOutboundService _outboundService;

    public OrderLinesController(IRepository<OrderLine> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(OrderLine entity) => entity.Id;

    [HttpPut("{id}")]
    public override async Task<IActionResult> Update(string id, [FromBody] OrderLine entity)
    {
        entity.Id = id;
        var updated = await _outboundService.UpdateOrderLineAsync(entity);
        return Ok(new { message = "Order line updated successfully", data = updated });
    }

    [HttpDelete("{id}")]
    public override async Task<IActionResult> Delete(string id)
    {
        var success = await _outboundService.DeleteOrderLineAsync(id);
        if (!success) return NotFound(new { message = $"Order line '{id}' not found" });
        return Ok(new { message = "Order line deleted successfully" });
    }
}

// =========================================================================================
// 3. WAVES CONTROLLER
// =========================================================================================
[Route("api/v1/waves")]
public class WavesController : ApiControllerBase<WaveItem>
{
    private readonly IOutboundService _outboundService;

    public WavesController(IRepository<WaveItem> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(WaveItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllWavesAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _outboundService.GetWaveByIdAsync(id);
        if (item == null) return NotFound(new { message = $"Wave '{id}' not found" });
        return Ok(new { data = item });
    }

    [HttpPost("{id}/release-and-allocate")]
    public async Task<IActionResult> ReleaseAndAllocate(string id, [FromQuery] string? userId)
    {
        var result = await _outboundService.ReleaseAndAllocateWaveAsync(id, userId);
        return Ok(result);
    }

    [HttpGet("{id}/allocations")]
    public async Task<IActionResult> GetWaveAllocations(string id)
    {
        var allocations = await _outboundService.GetSoftAllocationsAsync(waveId: id);
        return Ok(new { data = allocations });
    }

    [HttpDelete("{id}/allocations")]
    public async Task<IActionResult> ReleaseWaveAllocations(string id)
    {
        var count = await _outboundService.ReleaseSoftAllocationsByWaveAsync(id);
        return Ok(new { message = $"Released {count} soft allocations for wave {id}", releasedCount = count });
    }

    [HttpPost("build-rules")]
    public async Task<IActionResult> BuildWaveWithRules([FromBody] WmsWaveBuildRequestDto request, [FromQuery] string? userId)
    {
        try
        {
            var wave = await _outboundService.BuildWaveWithRulesAsync(request, userId);
            return Ok(new { message = "Wave built successfully with Oracle rules engine", data = wave });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Error building wave", error = ex.Message });
        }
    }

    [HttpGet("{id}/pick-slips")]
    public async Task<IActionResult> GetWavePickSlips(string id)
    {
        var slips = await _outboundService.GetPickSlipsByWaveAsync(id);
        return Ok(new { data = slips });
    }

    [HttpPost("{id}/generate-pick-slips")]
    public async Task<IActionResult> GeneratePickSlips(string id, [FromQuery] string? rule)
    {
        var slips = await _outboundService.GeneratePickSlipsAsync(id, rule ?? "ORDER_PICKING");
        return Ok(new { message = "Pick slips generated successfully", data = slips });
    }
}

// =========================================================================================
// 4. PICK TASKS CONTROLLER
// =========================================================================================
[Route("api/v1/pickTasks")]
public class PickTasksController : ApiControllerBase<PickTask>
{
    private readonly IOutboundService _outboundService;

    public PickTasksController(IRepository<PickTask> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(PickTask entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllPickTasksAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _outboundService.GetPickTaskByIdAsync(id);
        if (item == null) return NotFound(new { message = $"PickTask '{id}' not found" });
        return Ok(new { data = item });
    }

    [HttpPost("{id}/confirm")]
    public async Task<IActionResult> ConfirmPick(string id, [FromBody] ConfirmPickRequest request)
    {
        var success = await _outboundService.ConfirmPickTaskAsync(id, request.ConfirmedQty, request.OperatorName, request.ToLpn);
        if (!success) return BadRequest(new { message = $"Could not confirm pick task '{id}'" });
        return Ok(new { message = $"Pick task '{id}' confirmed successfully" });
    }

    [HttpPost("{id}/short-pick")]
    public async Task<IActionResult> ShortPick(string id, [FromBody] ShortPickRequestDto request)
    {
        var result = await _outboundService.HandleShortPickAsync(id, request);
        return Ok(new { message = result.Message, data = result });
    }
}

public class ConfirmPickRequest
{
    public double ConfirmedQty { get; set; }
    public string? OperatorName { get; set; }
    public string? ToLpn { get; set; }
}

// =========================================================================================
// 5. CARTONIZATION & PACKING CONTROLLER
// =========================================================================================
[Route("api/v1/cartons")]
public class CartonsController : ApiControllerBase<CartonItem>
{
    private readonly IOutboundService _outboundService;

    public CartonsController(IRepository<CartonItem> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(CartonItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllCartonsAsync();
        return Ok(new { data = items });
    }

    [HttpGet("box-masters")]
    public async Task<IActionResult> GetBoxMasters()
    {
        var masters = await _outboundService.GetCartonBoxMastersAsync();
        return Ok(new { data = masters });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _outboundService.GetCartonByIdAsync(id);
        if (item == null) return NotFound(new { message = $"Carton '{id}' not found" });
        return Ok(new { data = item });
    }

    [HttpPost("{id}/pack")]
    public async Task<IActionResult> PackCarton(string id, [FromBody] PackCartonRequest request)
    {
        var packed = await _outboundService.PackCartonAsync(id, request.ActualWeightKg, request.PackedBy);
        return Ok(new { message = "Carton weighed and packed successfully", data = packed });
    }
}

public class PackCartonRequest
{
    public double ActualWeightKg { get; set; }
    public string? PackedBy { get; set; }
}

// =========================================================================================
// 6. DISPATCHES & SHIPPING CONTROLLER (EZ SHIP, LPN SHIP, DOCK DOOR SHIP)
// =========================================================================================
[Route("api/v1/dispatches")]
public class DispatchesController : ApiControllerBase<DispatchItem>
{
    private readonly IOutboundService _outboundService;

    public DispatchesController(IRepository<DispatchItem> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(DispatchItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllDispatchesAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _outboundService.GetDispatchByIdAsync(id);
        if (item == null) return NotFound(new { message = $"Dispatch '{id}' not found" });
        return Ok(new { data = item });
    }

    [HttpGet("staging-mappings")]
    public async Task<IActionResult> GetStagingMappings()
    {
        var mappings = await _outboundService.GetDockStagingMappingsAsync();
        return Ok(new { data = mappings });
    }

    [HttpPost("lpn-ship/verify")]
    [HttpPost("verify-lpn")]
    public async Task<IActionResult> VerifyLpnShip([FromBody] LpnShipRequest request)
    {
        try
        {
            var success = await _outboundService.VerifyAndLoadLpnAsync(request);
            return Ok(new { verified = true, message = $"LPN {request.ScannedPalletLpn} safely validated and staged for truck loading." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { verified = false, message = ex.Message });
        }
    }

    [HttpPost("{id}/confirm-shipment")]
    public async Task<IActionResult> ConfirmShipment(string id, [FromQuery] string? userId)
    {
        try
        {
            var result = await _outboundService.ConfirmShipmentAsync(id, userId);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Error confirming shipment", error = ex.Message });
        }
    }

    [HttpPost("confirm-shipment")]
    public async Task<IActionResult> ConfirmShipmentWithBody([FromBody] OutboundShipmentConfirmBody body, [FromQuery] string? userId)
    {
        try
        {
            var targetId = !string.IsNullOrEmpty(body.DispatchId) ? body.DispatchId : "DSP-BHW-2026-001";
            var result = await _outboundService.ConfirmShipmentAsync(targetId, userId ?? body.ShippedBy);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Error confirming shipment", error = ex.Message });
        }
    }
}

// =========================================================================================
// 7. PUTAWAY TASKS CONTROLLER (INBOUND/CROSS-DOCK STAGING)
// =========================================================================================
[Route("api/v1/putawayTasks")]
public class PutawayTasksController : ApiControllerBase<PutawayTask>
{
    private readonly IOutboundService _outboundService;

    public PutawayTasksController(IRepository<PutawayTask> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(PutawayTask entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllPutawayTasksAsync();
        return Ok(new { data = items });
    }
}

// =========================================================================================
// 8. WAVE TEMPLATES CONTROLLER (RELEASE RULES & TIME FENCE MATRIX)
// =========================================================================================
[ApiController]
[Route("api/v1/wave-templates")]
public class WaveTemplatesController : ControllerBase
{
    private readonly IOutboundService _outboundService;

    public WaveTemplatesController(IOutboundService outboundService)
    {
        _outboundService = outboundService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var templates = await _outboundService.GetAllWaveTemplatesAsync();
        return Ok(new { data = templates });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var template = await _outboundService.GetWaveTemplateByIdAsync(id);
        if (template == null) return NotFound(new { message = $"Wave template '{id}' not found" });
        return Ok(new { data = template });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] WmsWaveTemplate template)
    {
        var created = await _outboundService.CreateWaveTemplateAsync(template);
        return Ok(new { message = "Wave template created successfully", data = created });
    }
}

// =========================================================================================
// 9. DELIVERIES CONTROLLER (SHIPPING EXECUTION WSE & SHIP SET INTEGRITY)
// =========================================================================================
[ApiController]
[Route("api/v1/deliveries")]
public class DeliveriesController : ControllerBase
{
    private readonly IOutboundService _outboundService;

    public DeliveriesController(IOutboundService outboundService)
    {
        _outboundService = outboundService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? site)
    {
        var deliveries = await _outboundService.GetAllDeliveriesAsync(site);
        return Ok(new { data = deliveries });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var delivery = await _outboundService.GetDeliveryByIdAsync(id);
        if (delivery == null) return NotFound(new { message = $"Delivery '{id}' not found" });
        return Ok(new { data = delivery });
    }

    [HttpPost("consolidate")]
    public async Task<IActionResult> Consolidate([FromQuery] string? site)
    {
        var targetSite = site ?? "CFS Bhiwandi";
        var deliveries = await _outboundService.ConsolidateOrdersIntoDeliveriesAsync(targetSite);
        return Ok(new { message = "Orders consolidated into deliveries successfully", data = deliveries });
    }

    [HttpGet("validate-ship-set/{orderId}")]
    public async Task<IActionResult> ValidateShipSet(string orderId)
    {
        var isValid = await _outboundService.ValidateShipSetIntegrityAsync(orderId);
        return Ok(new { orderId, isAvailable = isValid });
    }
}

// =========================================================================================
// 10. PICK SLIPS CONTROLLER (WORKLOAD PACKAGING ENGINE)
// =========================================================================================
[ApiController]
[Route("api/v1/pick-slips")]
public class PickSlipsController : ControllerBase
{
    private readonly IOutboundService _outboundService;

    public PickSlipsController(IOutboundService outboundService)
    {
        _outboundService = outboundService;
    }

    [HttpGet("wave/{waveId}")]
    public async Task<IActionResult> GetByWave(string waveId)
    {
        var slips = await _outboundService.GetPickSlipsByWaveAsync(waveId);
        return Ok(new { data = slips });
    }

    [HttpPost("generate")]
    public async Task<IActionResult> Generate([FromBody] GeneratePickSlipRequest request)
    {
        var slips = await _outboundService.GeneratePickSlipsAsync(request.WaveId, request.GroupingRule);
        return Ok(new { message = "Pick slips generated successfully", data = slips });
    }
}

public class GeneratePickSlipRequest
{
    public string WaveId { get; set; } = string.Empty;
    public string GroupingRule { get; set; } = "ORDER_PICKING";
}

// =========================================================================================
// 11. TASK TYPE ASSIGNMENT RULES CONTROLLER (EQUIPMENT & SKILL ROUTING)
// =========================================================================================
[ApiController]
[Route("api/v1/task-type-rules")]
public class TaskTypeRulesController : ControllerBase
{
    private readonly IOutboundService _outboundService;

    public TaskTypeRulesController(IOutboundService outboundService)
    {
        _outboundService = outboundService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var rules = await _outboundService.GetAllTaskTypeRulesAsync();
        return Ok(new { data = rules });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var rule = await _outboundService.GetTaskTypeRuleByIdAsync(id);
        if (rule == null) return NotFound(new { message = $"Task type rule '{id}' not found" });
        return Ok(new { data = rule });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] WmsTaskTypeRule rule)
    {
        var created = await _outboundService.CreateTaskTypeRuleAsync(rule);
        return Ok(new { message = "Task type rule created successfully", data = created });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] WmsTaskTypeRule rule)
    {
        rule.Id = id;
        var updated = await _outboundService.UpdateTaskTypeRuleAsync(rule);
        return Ok(new { message = "Task type rule updated successfully", data = updated });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var success = await _outboundService.DeleteTaskTypeRuleAsync(id);
        if (!success) return NotFound(new { message = $"Task type rule '{id}' not found" });
        return Ok(new { message = "Task type rule deleted successfully" });
    }
}

// =========================================================================
// 12. CROSSDOCKING CONTROLLER (PHASE 2)
// =========================================================================
[Route("api/v1/crossdock")]
public class CrossdockController : ControllerBase
{
    private readonly IOutboundService _outboundService;

    public CrossdockController(IOutboundService outboundService)
    {
        _outboundService = outboundService;
    }

    [HttpPost("evaluate")]
    public async Task<IActionResult> Evaluate([FromBody] CrossdockEvaluateRequestDto request)
    {
        var result = await _outboundService.EvaluateCrossdockOpportunityAsync(request);
        return Ok(new { data = result, message = result.Message });
    }

    [HttpGet("rules")]
    public async Task<IActionResult> GetAllRules()
    {
        var rules = await _outboundService.GetAllCrossdockRulesAsync();
        return Ok(new { data = rules });
    }

    [HttpPost("rules")]
    public async Task<IActionResult> CreateRule([FromBody] WmsCrossdockRule rule)
    {
        var created = await _outboundService.CreateCrossdockRuleAsync(rule);
        return Ok(new { message = "Crossdock rule created successfully", data = created });
    }

    [HttpPut("rules/{id}")]
    public async Task<IActionResult> UpdateRule(string id, [FromBody] WmsCrossdockRule rule)
    {
        rule.Id = id;
        var updated = await _outboundService.UpdateCrossdockRuleAsync(rule);
        return Ok(new { message = "Crossdock rule updated successfully", data = updated });
    }

    [HttpDelete("rules/{id}")]
    public async Task<IActionResult> DeleteRule(string id)
    {
        var success = await _outboundService.DeleteCrossdockRuleAsync(id);
        if (!success) return NotFound(new { message = $"Crossdock rule '{id}' not found" });
        return Ok(new { message = "Crossdock rule deleted successfully" });
    }
}

// =========================================================================
// 13. PICKING STRATEGIES MATRIX CONTROLLER (PHASE 2)
// =========================================================================
[Route("api/v1/picking-strategies")]
public class PickingStrategiesController : ControllerBase
{
    private readonly IOutboundService _outboundService;

    public PickingStrategiesController(IOutboundService outboundService)
    {
        _outboundService = outboundService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var strategies = await _outboundService.GetAllPickingStrategiesAsync();
        return Ok(new { data = strategies });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var strategy = await _outboundService.GetPickingStrategyByIdAsync(id);
        if (strategy == null) return NotFound(new { message = $"Picking strategy '{id}' not found" });
        return Ok(new { data = strategy });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] WmsPickingStrategy strategy)
    {
        var created = await _outboundService.CreatePickingStrategyAsync(strategy);
        return Ok(new { message = "Picking strategy created successfully", data = created });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] WmsPickingStrategy strategy)
    {
        strategy.Id = id;
        var updated = await _outboundService.UpdatePickingStrategyAsync(strategy);
        return Ok(new { message = "Picking strategy updated successfully", data = updated });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var success = await _outboundService.DeletePickingStrategyAsync(id);
        if (!success) return NotFound(new { message = $"Picking strategy '{id}' not found" });
        return Ok(new { message = "Picking strategy deleted successfully" });
    }
}

// =========================================================================
// 14. TRIPS & STOPS CONSOLIDATION CONTROLLER (PHASE 2)
// =========================================================================
[Route("api/v1/trips")]
public class TripsController : ControllerBase
{
    private readonly IOutboundService _outboundService;

    public TripsController(IOutboundService outboundService)
    {
        _outboundService = outboundService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var trips = await _outboundService.GetAllTripsAsync();
        return Ok(new { data = trips });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var trip = await _outboundService.GetTripByIdAsync(id);
        if (trip == null) return NotFound(new { message = $"Trip '{id}' not found" });
        return Ok(new { data = trip });
    }

    [HttpPost("consolidate")]
    public async Task<IActionResult> Consolidate([FromBody] TripConsolidationRequestDto request, [FromQuery] string? userId)
    {
        var trip = await _outboundService.ConsolidateDeliveriesIntoTripAsync(request, userId);
        return Ok(new { message = $"Trip {trip.TripNumber} created with {trip.TotalStopsCount} stops successfully", data = trip });
    }

    [HttpPost("{id}/assign-dock")]
    public async Task<IActionResult> AssignDock(string id, [FromBody] TripDockAssignRequestDto request, [FromQuery] string? userId)
    {
        var success = await _outboundService.AssignTripDockDoorAsync(id, request.DockDoor, userId);
        if (!success) return NotFound(new { message = $"Trip '{id}' not found" });
        return Ok(new { message = $"Trip '{id}' assigned to dock door '{request.DockDoor}' successfully" });
    }

    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, [FromQuery] string status, [FromQuery] string? userId)
    {
        var success = await _outboundService.UpdateTripStatusAsync(id, status, userId);
        if (!success) return NotFound(new { message = $"Trip '{id}' not found" });
        return Ok(new { message = $"Trip '{id}' status updated to '{status}'" });
    }
}

// =========================================================================
// 15. CUSTOMER COMPLIANCE LABEL FORMAT ROUTING CONTROLLER (PHASE 2)
// =========================================================================
[Route("api/v1/compliance-labels")]
public class ComplianceLabelsController : ControllerBase
{
    private readonly IOutboundService _outboundService;

    public ComplianceLabelsController(IOutboundService outboundService)
    {
        _outboundService = outboundService;
    }

    [HttpGet("rules")]
    public async Task<IActionResult> GetAllRules()
    {
        var rules = await _outboundService.GetAllComplianceLabelRulesAsync();
        return Ok(new { data = rules });
    }

    [HttpPost("render")]
    public async Task<IActionResult> Render([FromBody] ComplianceLabelRenderRequestDto request)
    {
        var result = await _outboundService.RenderComplianceLabelAsync(request);
        return Ok(new { data = result, message = result.Message });
    }
}
