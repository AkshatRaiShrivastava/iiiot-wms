using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/setup-master")]
public class SetupMasterController : ControllerBase
{
    private readonly WmsDbContext _context;

    public SetupMasterController(WmsDbContext context)
    {
        _context = context;
    }

    // GET: api/setup-master/{screenId}
    [HttpGet("{screenId}")]
    public async Task<IActionResult> GetSetupRecords(string screenId)
    {
        var records = await _context.SetupMasterRecords
            .Where(r => r.ScreenId.ToLower() == screenId.ToLower() && r.Status == "Active")
            .ToListAsync();

        var resultList = new List<object>();
        foreach (var r in records)
        {
            try
            {
                using var doc = JsonDocument.Parse(r.DataJson);
                var elem = doc.RootElement.Clone();
                resultList.Add(elem);
            }
            catch
            {
                resultList.Add(new { id = r.Id, data = r.DataJson });
            }
        }

        return Ok(resultList);
    }

    // POST: api/setup-master/{screenId}
    [HttpPost("{screenId}")]
    public async Task<IActionResult> SaveSetupRecord(string screenId, [FromBody] JsonElement payload)
    {
        string payloadText = payload.GetRawText();
        string recordId = string.Empty;

        if (payload.TryGetProperty("id", out var idProp) && idProp.ValueKind == JsonValueKind.String)
        {
            recordId = idProp.GetString() ?? string.Empty;
        }
        else if (payload.TryGetProperty("id", out var idPropNum) && idPropNum.ValueKind == JsonValueKind.Number)
        {
            recordId = idPropNum.GetInt64().ToString();
        }

        if (string.IsNullOrEmpty(recordId))
        {
            recordId = Guid.NewGuid().ToString("N")[..8];
        }

        var existing = await _context.SetupMasterRecords
            .FirstOrDefaultAsync(r => r.Id == recordId && r.ScreenId.ToLower() == screenId.ToLower());

        if (existing == null)
        {
            existing = new SetupMasterRecord
            {
                Id = recordId,
                ScreenId = screenId.ToLower(),
                DataJson = payloadText,
                Status = "Active",
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };
            _context.SetupMasterRecords.Add(existing);
        }
        else
        {
            existing.DataJson = payloadText;
            existing.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            _context.Entry(existing).State = EntityState.Modified;
        }

        await _context.SaveChangesAsync();
        return Ok(new { success = true, id = recordId, data = payload });
    }


    // DELETE: api/setup-master/{screenId}/{id}
    [HttpDelete("{screenId}/{id}")]
    public async Task<IActionResult> DeleteSetupRecord(string screenId, string id)
    {
        var record = await _context.SetupMasterRecords.FirstOrDefaultAsync(r => r.Id == id && r.ScreenId.ToLower() == screenId.ToLower());
        if (record != null)
        {
            _context.SetupMasterRecords.Remove(record);
            await _context.SaveChangesAsync();
        }
        return Ok(new { message = $"Deleted record {id} from screen {screenId} successfully." });
    }
}
