using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/lpnNesting")]
public class LpnNestingController : ControllerBase
{
    private readonly ILpnNestingService _nestingService;

    public LpnNestingController(ILpnNestingService nestingService)
    {
        _nestingService = nestingService;
    }

    [HttpPost("nest")]
    public async Task<IActionResult> NestContainer([FromBody] NestLpnRequestDto dto)
    {
        string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Operator";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Supervisor";

        var result = await _nestingService.NestLpnAsync(dto, userId, userName, userRole);
        return Ok(new { message = $"Container {dto.ChildLpn} nested successfully into {dto.ParentLpn}", data = result });
    }

    [HttpPost("unnest")]
    public async Task<IActionResult> UnnestContainer([FromBody] UnnestLpnRequestDto dto)
    {
        string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
        string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "Operator";
        string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Supervisor";

        var result = await _nestingService.UnnestLpnAsync(dto, userId, userName, userRole);
        if (result == null)
        {
            return NotFound(new { message = $"Active nesting between parent {dto.ParentLpn} and child {dto.ChildLpn} not found." });
        }

        return Ok(new { message = $"Container {dto.ChildLpn} dissolved / unpacked from {dto.ParentLpn}", data = result });
    }

    [HttpGet("tree/{lpn}")]
    public async Task<IActionResult> GetHierarchy(string lpn)
    {
        var tree = await _nestingService.GetLpnHierarchyAsync(lpn);
        if (tree == null)
        {
            return NotFound(new { message = $"LPN {lpn} not found." });
        }
        return Ok(tree);
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetHistory(
        [FromQuery] string? lpn, 
        [FromQuery] string? status, 
        [FromQuery] int page = 1, 
        [FromQuery] int pageSize = 50)
    {
        var history = await _nestingService.GetNestingHistoryAsync(lpn, status, page, pageSize);
        return Ok(history);
    }
}
