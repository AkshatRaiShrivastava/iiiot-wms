using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/inventoryTransactions")]
public class InventoryTransactionsController : ControllerBase
{
    private readonly IInventoryTransactionService _txnService;

    public InventoryTransactionsController(IInventoryTransactionService txnService)
    {
        _txnService = txnService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? skuCode, 
        [FromQuery] string? docType, 
        [FromQuery] string? docNumber, 
        [FromQuery] string? warehouseId, 
        [FromQuery] int page = 1, 
        [FromQuery] int pageSize = 50)
    {
        var items = await _txnService.GetTransactionsAsync(skuCode, docType, docNumber, warehouseId, page, pageSize);
        return Ok(items);
    }

    [HttpPost("adjust")]
    public async Task<IActionResult> DesktopAdjust([FromBody] DesktopInventoryAdjustmentDto dto)
    {
        string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Warehouse Supervisor";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Supervisor";

        var recordedTxn = await _txnService.RecordDesktopAdjustmentAsync(dto, userId, userName, userRole);
        return Ok(new 
        { 
            message = $"Desktop adjustment recorded successfully in inventory ledger. Delta: {recordedTxn.DeltaQty:+0.##;-0.##;0}", 
            transaction = recordedTxn 
        });
    }

    [HttpPost]
    public async Task<IActionResult> LogTransaction([FromBody] WmsInventoryTransactionHistory txn)
    {
        var logged = await _txnService.LogTransactionAsync(txn);
        return Ok(logged);
    }

    [HttpPost("{id}/reverse")]
    public async Task<IActionResult> ReverseTransaction(string id, [FromBody] ReverseTransactionDto dto)
    {
        string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Warehouse Supervisor";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Supervisor";

        var reversed = await _txnService.ReverseTransactionAsync(id, dto.ReasonRemarks, userId, userName, userRole);
        if (reversed == null) return NotFound(new { message = $"Transaction with ID {id} not found" });

        return Ok(new 
        { 
            message = $"Transaction {id} successfully reversed.", 
            reversalTransaction = reversed 
        });
    }
}

public class ReverseTransactionDto
{
    public string ReasonRemarks { get; set; } = "Clerical Correction Reversal";
}
