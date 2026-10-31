using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/rma")]
public class RmaController : ControllerBase
{
    private readonly IRmaService _rmaService;

    public RmaController(IRmaService rmaService)
    {
        _rmaService = rmaService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? status, 
        [FromQuery] string? clientId, 
        [FromQuery] string? warehouseId)
    {
        var items = await _rmaService.GetRmasAsync(status, clientId, warehouseId);
        return Ok(items);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var item = await _rmaService.GetRmaByIdAsync(id);
        if (item == null) return NotFound(new { message = $"RMA with ID {id} not found" });
        return Ok(item);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] WmsRmaHeader header)
    {
        var created = await _rmaService.CreateRmaAsync(header);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}/approve")]
    public async Task<IActionResult> Approve(string id, [FromBody] ApproveRmaDto? dto)
    {
        string authorizedBy = dto?.AuthorizedBy ?? "Warehouse Supervisor";
        var approved = await _rmaService.ApproveRmaAsync(id, authorizedBy);
        if (approved == null) return NotFound(new { message = $"RMA with ID {id} not found" });
        return Ok(new { message = $"RMA {approved.RmaNumber} approved successfully.", rma = approved });
    }

    [HttpPost("{id}/receive")]
    public async Task<IActionResult> Receive(string id, [FromBody] RmaReceiveRequestDto dto)
    {
        string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Dock Receiver";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Warehouse Supervisor";

        var received = await _rmaService.ReceiveRmaAsync(id, dto, userId, userName, userRole);
        if (received == null) return NotFound(new { message = $"RMA with ID {id} not found" });

        return Ok(new 
        { 
            message = $"RMA {received.RmaNumber} received into RETURNS_HOLD successfully.", 
            rma = received 
        });
    }

    [HttpPut("lines/{lineId}/disposition")]
    public async Task<IActionResult> DispositionLine(string lineId, [FromBody] DispositionRmaLineDto dto)
    {
        var updatedLine = await _rmaService.DispositionRmaLineAsync(lineId, dto.DispositionAction, dto.Notes);
        if (updatedLine == null) return NotFound(new { message = $"RMA line with ID {lineId} not found" });
        return Ok(new { message = "RMA Line disposition updated successfully.", line = updatedLine });
    }
}

public class ApproveRmaDto
{
    public string? AuthorizedBy { get; set; }
}

public class DispositionRmaLineDto
{
    public string DispositionAction { get; set; } = "RESTOCK"; // RESTOCK, SCRAP, REWORK, RTV_VENDOR
    public string? Notes { get; set; }
}
