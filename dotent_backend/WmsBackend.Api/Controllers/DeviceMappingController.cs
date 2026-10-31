using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/devices")]
[Route("api/devices")]
public class DeviceMappingController : ControllerBase
{
    private readonly IDeviceMappingService _deviceService;

    public DeviceMappingController(IDeviceMappingService deviceService)
    {
        _deviceService = deviceService;
    }

    // -----------------------------------------------------------------------------------
    // 1. Contextual Printer Resolution Endpoint (Oracle WMS Milestone Flow)
    // -----------------------------------------------------------------------------------
    [HttpPost("resolve-printer")]
    public async Task<IActionResult> ResolvePrinter([FromBody] ResolvePrinterRequest request)
    {
        if (request == null)
        {
            return BadRequest(new { success = false, message = "Invalid printer resolution payload" });
        }

        var result = await _deviceService.ResolveFlowPrinterAsync(request);
        return Ok(result);
    }

    // -----------------------------------------------------------------------------------
    // 1B. Multi-Mode Device Print Execution (Mode A: Socket, Mode B: XML Drop, Mode C: XML Stream)
    // -----------------------------------------------------------------------------------
    [HttpPost("print")]
    public async Task<IActionResult> ExecutePrintJob([FromBody] PrintJobRequest request)
    {
        if (request == null)
        {
            return BadRequest(new { success = false, message = "Invalid print job payload" });
        }

        var result = await _deviceService.ExecutePrintJobAsync(request);
        return Ok(result);
    }

    [HttpPost("test-print")]
    public async Task<IActionResult> TestPrintJob([FromBody] PrintJobRequest? request)
    {
        request ??= new PrintJobRequest();
        if (request.VariableData == null || request.VariableData.Count == 0)
        {
            request.VariableData = new Dictionary<string, string>
            {
                ["LPN_NUMBER"] = "LPN-TEST-" + DateTime.UtcNow.ToString("mmss"),
                ["SKU_CODE"] = "TEST-COLD-SKU-100",
                ["LOT_NO"] = "LOT-2026-X1",
                ["QTY"] = "25",
                ["UOM"] = "CASE",
                ["LOCATOR"] = "STAGE-DOCK-01",
                ["EXPIRY"] = DateTime.UtcNow.AddYears(1).ToString("yyyy-MM-dd"),
                ["TEMP_ZONE"] = "-18C Frozen",
                ["DEFECT_REASON"] = "Packaging integrity seal check required"
            };
        }

        var result = await _deviceService.ExecutePrintJobAsync(request);
        return Ok(result);
    }

    // -----------------------------------------------------------------------------------
    // 2. Mobile RF Terminal & Equipment Session Handshake
    // -----------------------------------------------------------------------------------
    [HttpPost("session/handshake")]
    public async Task<IActionResult> SessionHandshake([FromBody] DeviceSessionHandshakeRequest request)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.UserId) || string.IsNullOrWhiteSpace(request.TerminalIdentifier))
        {
            return BadRequest(new { success = false, message = "UserId and TerminalIdentifier are required." });
        }

        var result = await _deviceService.EstablishSessionAsync(request);
        if (!result.Success && !result.EquipmentCertified)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }

    [HttpPost("session/release/{sessionId}")]
    public async Task<IActionResult> ReleaseSession(string sessionId)
    {
        var success = await _deviceService.ReleaseSessionAsync(sessionId);
        return Ok(new { success, message = success ? "Session released successfully." : "Session not found." });
    }

    [HttpGet("session/active")]
    public async Task<IActionResult> GetActiveSessions()
    {
        var sessions = await _deviceService.GetActiveSessionsAsync();
        return Ok(new { data = sessions });
    }

    // -----------------------------------------------------------------------------------
    // 3. Passive RFID Sensor Ingestion Endpoint
    // -----------------------------------------------------------------------------------
    [HttpPost("rfid/ingest")]
    public async Task<IActionResult> IngestRfidEvent([FromBody] RfidIngestRequest request)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.ReaderId) || string.IsNullOrWhiteSpace(request.TagCode))
        {
            return BadRequest(new { success = false, message = "ReaderId and TagCode are required." });
        }

        var result = await _deviceService.IngestRfidEventAsync(request);
        return Ok(result);
    }

    // -----------------------------------------------------------------------------------
    // 4. Spatial Device Mappings Endpoints (Subinventories ↔ Hardware)
    // -----------------------------------------------------------------------------------
    [HttpGet("spatial-mappings")]
    public async Task<IActionResult> GetSpatialMappings([FromQuery] string? deviceType, [FromQuery] string? subinventory)
    {
        var items = await _deviceService.GetSpatialMappingsAsync(deviceType, subinventory);
        return Ok(new { data = items });
    }

    [HttpPost("spatial-mappings")]
    public async Task<IActionResult> SaveSpatialMapping([FromBody] WmsDeviceSpatialMapping mapping)
    {
        if (mapping == null) return BadRequest(new { message = "Invalid mapping payload" });
        var saved = await _deviceService.SaveSpatialMappingAsync(mapping);
        return Ok(new { success = true, data = saved });
    }

    [HttpDelete("spatial-mappings/{id}")]
    public async Task<IActionResult> DeleteSpatialMapping(string id)
    {
        var success = await _deviceService.DeleteSpatialMappingAsync(id);
        return Ok(new { success, message = success ? "Mapping deleted successfully." : "Mapping not found." });
    }

    // -----------------------------------------------------------------------------------
    // 5. Business Flow Label Assignments Endpoints (Milestones ↔ Templates)
    // -----------------------------------------------------------------------------------
    [HttpGet("flow-assignments")]
    public async Task<IActionResult> GetFlowAssignments([FromQuery] string? milestone)
    {
        var items = await _deviceService.GetFlowAssignmentsAsync(milestone);
        return Ok(new { data = items });
    }

    [HttpPost("flow-assignments")]
    public async Task<IActionResult> SaveFlowAssignment([FromBody] WmsBusinessFlowLabelAssignment assignment)
    {
        if (assignment == null) return BadRequest(new { message = "Invalid flow assignment payload" });
        var saved = await _deviceService.SaveFlowAssignmentAsync(assignment);
        return Ok(new { success = true, data = saved });
    }

    [HttpDelete("flow-assignments/{id}")]
    public async Task<IActionResult> DeleteFlowAssignment(string id)
    {
        var success = await _deviceService.DeleteFlowAssignmentAsync(id);
        return Ok(new { success, message = success ? "Assignment deleted successfully." : "Assignment not found." });
    }
}
