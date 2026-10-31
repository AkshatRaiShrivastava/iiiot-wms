using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/lotGenealogy")]
public class LotGenealogyController : ControllerBase
{
    private readonly ILotGenealogyService _genealogyService;

    public LotGenealogyController(ILotGenealogyService genealogyService)
    {
        _genealogyService = genealogyService;
    }

    [HttpPost("split")]
    public async Task<IActionResult> SplitLot([FromBody] LotSplitRequestDto dto)
    {
        try
        {
            string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
            string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "QA Officer";
            string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Supervisor";

            var results = await _genealogyService.SplitLotAsync(dto, userId, userName, userRole);
            return Ok(new { message = $"Lot {dto.ParentLotNumber} successfully split into {dto.Splits.Count} sub-lots", count = results.Count, data = results });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("merge")]
    public async Task<IActionResult> MergeLots([FromBody] LotMergeRequestDto dto)
    {
        try
        {
            string userId = Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01";
            string userName = Request.Headers["X-User-Name"].FirstOrDefault() ?? "QA Officer";
            string userRole = Request.Headers["X-User-Role"].FirstOrDefault() ?? "Supervisor";

            var result = await _genealogyService.MergeLotsAsync(dto, userId, userName, userRole);
            return Ok(new { message = $"Source lots successfully consolidated into new lot {dto.ResultantLotNumber}", data = result });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("trace/{lotNumber}")]
    public async Task<IActionResult> TraceLot(string lotNumber)
    {
        var trace = await _genealogyService.TraceLotAsync(lotNumber);
        return Ok(trace);
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetHistory(
        [FromQuery] string? lotNumber, 
        [FromQuery] string? skuCode, 
        [FromQuery] string? type, 
        [FromQuery] int page = 1, 
        [FromQuery] int pageSize = 50)
    {
        var history = await _genealogyService.GetGenealogyHistoryAsync(lotNumber, skuCode, type, page, pageSize);
        return Ok(history);
    }
}
