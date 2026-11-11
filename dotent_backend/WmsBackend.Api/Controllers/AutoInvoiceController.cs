using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/autoinvoice")]
public class AutoInvoiceController : ControllerBase
{
    private readonly WmsDbContext _db;
    private readonly IOutboundService _outboundService;

    public AutoInvoiceController(WmsDbContext db, IOutboundService outboundService)
    {
        _db = db;
        _outboundService = outboundService;
    }

    [HttpGet("lines")]
    public async Task<IActionResult> GetLines([FromQuery] string? status, [FromQuery] string? site)
    {
        var query = _db.RaInterfaceLines.AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && status.ToUpper() != "ALL")
        {
            query = query.Where(l => l.Status == status);
        }

        if (!string.IsNullOrWhiteSpace(site))
        {
            query = query.Where(l => l.Site == site);
        }

        var lines = await query.OrderByDescending(l => l.CreatedAt).ToListAsync();
        return Ok(new { data = lines, count = lines.Count });
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] string? site)
    {
        var query = _db.RaInterfaceLines.AsQueryable();
        if (!string.IsNullOrWhiteSpace(site))
        {
            query = query.Where(l => l.Site == site);
        }

        var allLines = await query.ToListAsync();

        var totalLines = allLines.Count;
        var awaitingCount = allLines.Count(l => l.Status == "AWAITING_TRANSFER");
        var interfacedCount = allLines.Count(l => l.Status == "INTERFACED");
        var errorCount = allLines.Count(l => l.Status == "VALIDATION_ERROR");

        var totalInvoicedRevenue = allLines.Where(l => l.Status == "INTERFACED" && l.LineType == "LINE").Sum(l => l.LineAmount);
        var totalFreightRevenue = allLines.Where(l => l.Status == "INTERFACED" && l.LineType == "FREIGHT").Sum(l => l.LineAmount);
        var pendingRevenue = allLines.Where(l => l.Status == "AWAITING_TRANSFER").Sum(l => l.LineAmount);

        return Ok(new
        {
            totalLines,
            awaitingCount,
            interfacedCount,
            errorCount,
            totalInvoicedRevenue,
            totalFreightRevenue,
            pendingRevenue
        });
    }

    [HttpPost("run-batch")]
    public async Task<IActionResult> RunBatch([FromQuery] string? site, [FromQuery] string? userId)
    {
        try
        {
            var result = await _outboundService.RunAutoInvoiceBatchAsync(site, userId);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = "Error running AutoInvoice batch engine", error = ex.Message });
        }
    }

    [HttpPost("revalidate/{id}")]
    public async Task<IActionResult> RevalidateLine(string id)
    {
        var success = await _outboundService.RevalidateAutoInvoiceLineAsync(id);
        if (!success) return NotFound(new { message = $"AutoInvoice Line '{id}' not found" });

        return Ok(new { success = true, message = $"Line '{id}' successfully re-validated and pushed to Oracle AR Receivables." });
    }
}

