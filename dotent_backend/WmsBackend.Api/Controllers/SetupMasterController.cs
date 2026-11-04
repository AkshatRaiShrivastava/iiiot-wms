using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/setup-master")]
[Route("api/v1/setup-master")]
[Route("api/v1/setupmaster")]
public class SetupMasterController : ControllerBase
{
    private readonly WmsDbContext _context;

    public SetupMasterController(WmsDbContext context)
    {
        _context = context;
    }

    // GET: api/setup-master/{screenId}
    [HttpGet("{screenId}")]
    public async Task<IActionResult> GetSetupRecords(string screenId, [FromQuery] bool includeDeleted = false)
    {
        var query = _context.SetupMasterRecords.Where(r => r.ScreenId.ToLower() == screenId.ToLower());

        var roleHeader = Request.Headers["X-User-Role"].ToString();
        var isAdmin = includeDeleted || (!string.IsNullOrEmpty(roleHeader) && (roleHeader.Contains("admin", StringComparison.OrdinalIgnoreCase) || roleHeader.Contains("superuser", StringComparison.OrdinalIgnoreCase) || roleHeader.Contains("manager", StringComparison.OrdinalIgnoreCase)));

        if (!isAdmin)
        {
            query = query.Where(r => r.Status == "Active" && (r.IsDeleted == null || r.IsDeleted == false));
        }

        var records = await query.ToListAsync();

        var resultList = new List<object>();
        foreach (var r in records)
        {
            try
            {
                var dict = JsonSerializer.Deserialize<Dictionary<string, object>>(r.DataJson) ?? new Dictionary<string, object>();
                dict["id"] = r.Id;
                dict["isDeleted"] = r.IsDeleted ?? false;
                dict["status"] = r.Status ?? "Active";
                if (!string.IsNullOrEmpty(r.DeletedAt)) dict["deletedAt"] = r.DeletedAt;
                if (!string.IsNullOrEmpty(r.DeletedBy)) dict["deletedBy"] = r.DeletedBy;
                resultList.Add(dict);
            }
            catch
            {
                resultList.Add(new { id = r.Id, isDeleted = r.IsDeleted ?? false, status = r.Status, data = r.DataJson });
            }
        }

        // Seamless Fallback to dedicated relational tables if SetupMasterRecords is empty for hierarchy screens
        if (resultList.Count == 0)
        {
            string scr = screenId.ToLower();
            if (scr is "organizations" or "organization" or "warehouse-organizations")
            {
                var orgs = await _context.WarehouseOrganizations.ToListAsync();
                foreach (var org in orgs)
                {
                    resultList.Add(new Dictionary<string, object?>
                    {
                        ["id"] = org.Id,
                        ["code"] = org.Code,
                        ["name"] = org.Name,
                        ["shortName"] = org.ShortName,
                        ["type"] = org.Type,
                        ["description"] = org.Description,
                        ["address"] = org.Address,
                        ["timezone"] = org.Timezone,
                        ["defaultCostGroup"] = org.DefaultCostGroup,
                        ["lpnPrefix"] = org.LpnPrefix,
                        ["locatorControl"] = org.LocatorControl,
                        ["wmsEnabled"] = org.WmsEnabled,
                        ["companyId"] = org.CompanyId,
                        ["businessUnitId"] = org.BusinessUnitId,
                        ["parentWarehouseId"] = org.ParentWarehouseId,
                        ["warehouseGroupId"] = org.WarehouseGroupId,
                        ["status"] = org.Status ?? "Active",
                        ["createdAt"] = org.CreatedAt,
                        ["updatedAt"] = org.UpdatedAt
                    });
                }
            }
            else if (scr is "subinventories" or "subinventory")
            {
                var subs = await _context.Subinventories.ToListAsync();
                foreach (var sub in subs)
                {
                    resultList.Add(new Dictionary<string, object?>
                    {
                        ["id"] = sub.Id,
                        ["organizationId"] = sub.OrganizationId,
                        ["code"] = sub.Code,
                        ["description"] = sub.Description,
                        ["type"] = sub.Type,
                        ["defaultCostGroup"] = sub.DefaultCostGroup,
                        ["locatorControlled"] = sub.LocatorControlled,
                        ["status"] = sub.Status ?? "Active"
                    });
                }
            }
            else if (scr is "zones" or "zone")
            {
                var zones = await _context.ZoneStorageLines.ToListAsync();
                foreach (var z in zones)
                {
                    resultList.Add(new Dictionary<string, object?>
                    {
                        ["id"] = z.Id,
                        ["subinventoryId"] = z.SubinventoryId,
                        ["code"] = z.ZoneCode ?? z.StorageLine,
                        ["zoneCode"] = z.ZoneCode,
                        ["storageLine"] = z.StorageLine,
                        ["description"] = z.Description,
                        ["status"] = z.Status ?? "Active"
                    });
                }
            }
            else if (scr is "locators" or "locator")
            {
                var locs = await _context.StockLocators.ToListAsync();
                foreach (var l in locs)
                {
                    resultList.Add(new Dictionary<string, object?>
                    {
                        ["id"] = l.Id,
                        ["rackLayerId"] = l.RackLayerId,
                        ["code"] = l.Code,
                        ["subinventory"] = l.Subinventory,
                        ["capacityUnits"] = l.CapacityUnits,
                        ["status"] = l.Status ?? "Active"
                    });
                }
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

        // Check sequential naming validation for location setup screens
        var validationResult = await ValidateSequentialNamingAsync(screenId, payload, recordId);
        if (!validationResult.IsValid)
        {
            return BadRequest(new { success = false, message = validationResult.ErrorMessage });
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

    private async Task<(bool IsValid, string ErrorMessage)> ValidateSequentialNamingAsync(string screenId, JsonElement payload, string currentId)
    {
        string scr = screenId.ToLower();
        var existingRecords = await _context.SetupMasterRecords
            .Where(r => r.ScreenId.ToLower() == scr && r.Status == "Active" && r.Id != currentId)
            .ToListAsync();

        var parsedRecords = new List<JsonDocument>();
        foreach (var r in existingRecords)
        {
            try
            {
                parsedRecords.Add(JsonDocument.Parse(r.DataJson));
            }
            catch { }
        }

        if (scr is "gst-regions" or "regions")
        {
            string gstCode = payload.TryGetProperty("gstStateCode", out var gProp) ? gProp.GetString() ?? "" : "";
            if (!string.IsNullOrWhiteSpace(gstCode))
            {
                string cleanGst = gstCode.Trim().Length == 1 ? "0" + gstCode.Trim() : gstCode.Trim();
                if (!System.Text.RegularExpressions.Regex.IsMatch(cleanGst, @"^(0[1-9]|[1-2][0-9]|3[0-8])$"))
                {
                    return (false, $"Invalid GST State Code '{gstCode}'. Must be a 2-digit official state code between 01 and 38 (e.g. 27 for Maharashtra, 09 for UP, 07 for Delhi).");
                }
            }
            string vehPrefix = payload.TryGetProperty("vehiclePrefix", out var vProp) ? vProp.GetString() ?? "" : "";
            if (!string.IsNullOrWhiteSpace(vehPrefix))
            {
                if (!System.Text.RegularExpressions.Regex.IsMatch(vehPrefix.Trim().ToUpper(), @"^(AN|AP|AR|AS|BR|CH|CG|DD|DL|DN|GA|GJ|HR|HP|JK|JH|KA|KL|LA|LD|MP|MH|MN|ML|MZ|NL|OD|PB|PY|RJ|SK|TN|TS|TR|UP|UK|WB)$"))
                {
                    return (false, $"Invalid Vehicle Prefix '{vehPrefix}'. Must be a valid 2-letter Indian RTO state prefix (e.g. MH, DL, GJ, KA).");
                }
            }
        }
        else if (scr == "zones")
        {
            string sl = payload.TryGetProperty("storageLine", out var slProp) ? slProp.GetString() ?? "" : "";
            int? slNum = ExtractSequenceNumber(sl);
            if (slNum.HasValue && slNum.Value > 1)
            {
                var existingNums = parsedRecords
                    .Select(doc => doc.RootElement.TryGetProperty("storageLine", out var p) ? ExtractSequenceNumber(p.GetString() ?? "") : null)
                    .Where(n => n.HasValue)
                    .Select(n => n!.Value)
                    .ToList();

                int maxSl = existingNums.Count > 0 ? existingNums.Max() : 0;
                if (slNum.Value > maxSl + 1)
                {
                    return (false, $"Sequential Validation Error: Storage Line '{sl}' cannot be created before 'SL-{(maxSl + 1):D2}' is established. Storage Lines must be built sequentially (SL-01 ➔ SL-02 ➔ ...).");
                }
            }
        }
        else if (scr == "aisleracks")
        {
            string aisle = payload.TryGetProperty("aisleCode", out var aProp) ? aProp.GetString() ?? "" : "";
            string rack = payload.TryGetProperty("rackCode", out var rProp) ? rProp.GetString() ?? "" : "";

            int? rackNum = ExtractSequenceNumber(rack);
            if (rackNum.HasValue && rackNum.Value > 1)
            {
                var existingRacksInAisle = parsedRecords
                    .Where(doc => (doc.RootElement.TryGetProperty("aisleCode", out var a) ? a.GetString() ?? "" : "").Equals(aisle, StringComparison.OrdinalIgnoreCase))
                    .Select(doc => doc.RootElement.TryGetProperty("rackCode", out var r) ? ExtractSequenceNumber(r.GetString() ?? "") : null)
                    .Where(n => n.HasValue)
                    .Select(n => n!.Value)
                    .ToList();

                int maxRack = existingRacksInAisle.Count > 0 ? existingRacksInAisle.Max() : 0;
                if (rackNum.Value > maxRack + 1)
                {
                    return (false, $"Sequential Validation Error: Rack '{rack}' cannot be created in {aisle} before 'RACK-{(maxRack + 1):D2}' exists. First build Rack #{(maxRack + 1)}!");
                }
            }
        }
        else if (scr == "racklayers")
        {
            string layer = payload.TryGetProperty("layerCode", out var lProp) ? lProp.GetString() ?? "" : "";
            int? layerNum = ExtractSequenceNumber(layer);
            if (layerNum.HasValue && layerNum.Value > 1)
            {
                var existingLayers = parsedRecords
                    .Select(doc => doc.RootElement.TryGetProperty("layerCode", out var l) ? ExtractSequenceNumber(l.GetString() ?? "") : null)
                    .Where(n => n.HasValue)
                    .Select(n => n!.Value)
                    .ToList();

                int maxLayer = existingLayers.Count > 0 ? existingLayers.Max() : 0;
                if (layerNum.Value > maxLayer + 1)
                {
                    return (false, $"Sequential Validation Error: Rack Level/Layer '{layer}' cannot be created before 'LAYER-{(maxLayer + 1):D2}' is established.");
                }
            }
        }
        else if (scr == "locators")
        {
            string code = payload.TryGetProperty("code", out var cProp) ? cProp.GetString() ?? "" : "";
            int? binNum = ExtractSequenceNumber(code);
            if (binNum.HasValue && binNum.Value > 1)
            {
                var existingBins = parsedRecords
                    .Select(doc => doc.RootElement.TryGetProperty("code", out var c) ? ExtractSequenceNumber(c.GetString() ?? "") : null)
                    .Where(n => n.HasValue)
                    .Select(n => n!.Value)
                    .ToList();

                int maxBin = existingBins.Count > 0 ? existingBins.Max() : 0;
                if (binNum.Value > maxBin + 1)
                {
                    return (false, $"Sequential Validation Error: Bin Slot '{code}' cannot be created before 'BIN-{(maxBin + 1):D2}' exists. Bins must follow sequential numbering.");
                }
            }
        }

        return (true, string.Empty);
    }

    private static int? ExtractSequenceNumber(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        var match = System.Text.RegularExpressions.Regex.Match(text, @"(\d+)(?!.*\d)");
        if (match.Success && int.TryParse(match.Groups[1].Value, out int num))
        {
            return num;
        }
        return null;
    }

    // DELETE: api/setup-master/{screenId}/{id} (Soft Delete)
    [HttpDelete("{screenId}/{id}")]
    public async Task<IActionResult> DeleteSetupRecord(string screenId, string id)
    {
        var record = await _context.SetupMasterRecords.FirstOrDefaultAsync(r => r.Id == id && r.ScreenId.ToLower() == screenId.ToLower());
        if (record != null)
        {
            record.IsDeleted = true;
            record.Status = "Deleted";
            record.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            _context.Entry(record).State = EntityState.Modified;
            await _context.SaveChangesAsync();
        }
        return Ok(new { message = $"Deactivated (soft-deleted) record {id} from screen {screenId} successfully." });
    }
}

