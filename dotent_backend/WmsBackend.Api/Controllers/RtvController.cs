using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/rtv")]
public class RtvController : ControllerBase
{
    private readonly IRtvService _rtvService;

    public RtvController(IRtvService rtvService)
    {
        _rtvService = rtvService;
    }

    // Step 1: Inventory Isolation & Subinventory Transfer to Quarantine Bin
    [HttpPost("quarantine-transfer")]
    public async Task<IActionResult> TransferToQuarantine([FromBody] QuarantineTransferDto dto)
    {
        string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "QC Inspector";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Quality Assurance";

        var fua = await _rtvService.TransferToQuarantineAsync(dto, userId, userName, userRole);
        if (fua == null)
        {
            return NotFound(new { message = $"Inventory record '{dto.FuaId ?? dto.LpnNumber}' not found." });
        }

        return Ok(new { message = $"Inventory successfully isolated into Quarantine Bin [{dto.TargetQuarantineBin}] under status RTV_HOLD.", data = fua });
    }

    // Step 2 & 3: Authorize RTV Order & Issue Financial Debit Note
    [HttpPost("orders")]
    public async Task<IActionResult> CreateRtvOrder([FromBody] CreateRtvOrderDto dto)
    {
        string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Purchasing Manager";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Procurement";

        var order = await _rtvService.CreateRtvOrderAsync(dto, userId, userName, userRole);
        return Ok(new 
        { 
            message = $"Return to Vendor Order {order.RtvNumber} authorized. Debit Note {order.DebitNoteNumber} generated.",
            orderNumber = order.RtvNumber,
            debitNoteNumber = order.DebitNoteNumber,
            data = order 
        });
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetRtvOrders([FromQuery] string? status, [FromQuery] string? supplierId, [FromQuery] string? poNumber)
    {
        var orders = await _rtvService.GetRtvOrdersAsync(status, supplierId, poNumber);
        return Ok(orders);
    }

    [HttpGet("orders/{id}")]
    public async Task<IActionResult> GetRtvOrderById(string id)
    {
        var order = await _rtvService.GetRtvOrderByIdAsync(id);
        if (order == null) return NotFound(new { message = $"RTV Order {id} not found." });
        return Ok(order);
    }

    // Step 3: RF Mobile RTV Picking
    [HttpGet("pick-tasks")]
    public async Task<IActionResult> GetPickTasks([FromQuery] string? status, [FromQuery] string? orderId)
    {
        var tasks = await _rtvService.GetRtvPickTasksAsync(status, orderId);
        return Ok(tasks);
    }

    [HttpPost("pick-tasks/{id}/confirm")]
    public async Task<IActionResult> ConfirmPick(string id, [FromBody] RtvPickConfirmDto dto)
    {
        try
        {
            dto.TaskId = id;
            string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
            string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "RF Picker";
            string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Warehouse Operator";

            var task = await _rtvService.ConfirmRtvPickAsync(dto, userId, userName, userRole);
            if (task == null) return NotFound(new { message = $"Pick task {id} not found." });

            return Ok(new { message = $"Pallet {dto.ScannedLpn} picked from Quarantine and staged at {task.TargetStagingLocation}.", data = task });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // Step 4: Staging, Packing & Shipping Confirm (Outbound Dock Dispatch)
    [HttpPost("orders/{id}/ship-confirm")]
    public async Task<IActionResult> ConfirmShipDispatch(string id, [FromBody] RtvShipConfirmDto dto)
    {
        try
        {
            string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
            string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Dock Supervisor";
            string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Shipping Lead";

            var order = await _rtvService.ConfirmRtvShipDispatchAsync(id, dto, userId, userName, userRole);
            if (order == null) return NotFound(new { message = $"RTV Order {id} not found." });

            return Ok(new { message = $"RTV Order {order.RtvNumber} successfully dispatched via {dto.ScannedDockDoor}. Stock decremented.", data = order });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // Step 5: Financial Reconciliation (Closing with Vendor Credit Note)
    [HttpPost("orders/{id}/reconcile-credit")]
    public async Task<IActionResult> ReconcileCreditNote(string id, [FromBody] RtvCreditReconciliationDto dto)
    {
        string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Accounts Payable";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Finance Officer";

        var order = await _rtvService.ReconcileCreditNoteAsync(id, dto, userId, userName, userRole);
        if (order == null) return NotFound(new { message = $"RTV Order {id} not found." });

        return Ok(new 
        { 
            message = $"RTV Order {order.RtvNumber} closed successfully. Debit Note reconciled with Vendor Credit Note {dto.CreditNoteNumber}.", 
            data = order 
        });
    }
}
