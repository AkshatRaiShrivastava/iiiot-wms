using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/reasons")]
public class ReasonCodesController : ControllerBase
{
    private readonly WmsDbContext _db;

    public ReasonCodesController(WmsDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? type)
    {
        var query = _db.TransactionReasons.AsQueryable();
        if (!string.IsNullOrWhiteSpace(type))
        {
            query = query.Where(r => r.ReasonType == type);
        }

        var list = await query.OrderBy(r => r.ReasonCode).ToListAsync();
        return Ok(new { data = list, count = list.Count });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var reason = await _db.TransactionReasons.FirstOrDefaultAsync(r => r.Id == id || r.ReasonCode == id);
        if (reason == null) return NotFound(new { message = $"Reason code '{id}' not found" });
        return Ok(new { data = reason });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] WmsTransactionReason model)
    {
        if (string.IsNullOrWhiteSpace(model.ReasonCode))
            return BadRequest(new { message = "ReasonCode is mandatory" });

        if (await _db.TransactionReasons.AnyAsync(r => r.ReasonCode == model.ReasonCode))
            return BadRequest(new { message = $"Reason code '{model.ReasonCode}' already exists" });

        model.Id = string.IsNullOrWhiteSpace(model.Id) ? Guid.NewGuid().ToString() : model.Id;
        model.CreatedAt = DateTime.UtcNow.ToString("o");

        _db.TransactionReasons.Add(model);
        await _db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = model.Id }, new { message = "Reason code created successfully", data = model });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] WmsTransactionReason model)
    {
        var existing = await _db.TransactionReasons.FirstOrDefaultAsync(r => r.Id == id || r.ReasonCode == id);
        if (existing == null) return NotFound(new { message = $"Reason code '{id}' not found" });

        existing.Description = model.Description;
        existing.ReasonType = model.ReasonType;
        existing.SystemAction = model.SystemAction;
        existing.TargetMaterialStatus = model.TargetMaterialStatus;
        existing.IsMobileEnabled = model.IsMobileEnabled;
        existing.IsActive = model.IsActive;
        existing.UpdatedAt = DateTime.UtcNow.ToString("o");

        await _db.SaveChangesAsync();
        return Ok(new { message = "Reason code updated successfully", data = existing });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var existing = await _db.TransactionReasons.FirstOrDefaultAsync(r => r.Id == id || r.ReasonCode == id);
        if (existing == null) return NotFound(new { message = $"Reason code '{id}' not found" });

        _db.TransactionReasons.Remove(existing);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Reason code deleted successfully" });
    }
}

