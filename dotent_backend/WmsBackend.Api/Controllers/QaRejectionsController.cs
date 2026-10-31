using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/qaRejections")]
public class QaRejectionsController : ControllerBase
{
    private readonly IQaRejectionService _qaService;

    public QaRejectionsController(IQaRejectionService qaService)
    {
        _qaService = qaService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? grnId, [FromQuery] string? skuCode, [FromQuery] string? status)
    {
        var items = await _qaService.GetRejectionsAsync(grnId, skuCode, status);
        return Ok(items);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var item = await _qaService.GetByIdAsync(id);
        if (item == null) return NotFound(new { message = $"QA Rejection Detail with ID {id} not found" });
        return Ok(item);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] WmsQaRejectionDetail entity)
    {
        var created = await _qaService.CreateRejectionAsync(entity);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateQaStatusDto dto)
    {
        var updated = await _qaService.UpdateStatusAsync(id, dto.Status, dto.Remarks);
        if (updated == null) return NotFound(new { message = $"QA Rejection Detail with ID {id} not found" });
        return Ok(updated);
    }

    [HttpPost("{id}/disposition")]
    public async Task<IActionResult> RouteDisposition(string id, [FromBody] RouteDispositionDto dto)
    {
        var disposition = await _qaService.RouteToDispositionAsync(
            id, 
            dto.Action, 
            dto.Reason, 
            dto.Site ?? "CFS Bhiwandi", 
            dto.UserId ?? "usr-01", 
            dto.UserName ?? "QC Inspector");

        if (disposition == null) return NotFound(new { message = $"QA Rejection Detail with ID {id} not found" });
        return Ok(new { message = "Rejection successfully routed to QC Disposition", disposition });
    }
}

public class UpdateQaStatusDto
{
    public string Status { get; set; } = string.Empty;
    public string? Remarks { get; set; }
}

public class RouteDispositionDto
{
    public string Action { get; set; } = "RTV (Return to Vendor)";
    public string Reason { get; set; } = string.Empty;
    public string? Site { get; set; }
    public string? UserId { get; set; }
    public string? UserName { get; set; }
}
