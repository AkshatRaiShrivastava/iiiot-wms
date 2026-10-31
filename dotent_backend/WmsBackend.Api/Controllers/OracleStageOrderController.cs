using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

/// <summary>
/// Oracle WMS Cloud Stage Order REST API Controller
/// Standard endpoint: /wms/api/v2/stage_order/
/// </summary>
[ApiController]
[Route("wms/api/v2/stage_order")]
[Route("api/v1/orders/stage")]
public class OracleStageOrderController : ControllerBase
{
    private readonly IOracleStageOrderService _stageOrderService;
    private readonly ILogger<OracleStageOrderController> _logger;

    public OracleStageOrderController(IOracleStageOrderService stageOrderService, ILogger<OracleStageOrderController> logger)
    {
        _stageOrderService = stageOrderService;
        _logger = logger;
    }

    /// <summary>
    /// Oracle WMS Cloud Stage Order REST API (Standard JSON)
    /// Accepts { "order_hdr": { ... }, "order_dtl": [ ... ] }
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> StageOrder([FromBody] JsonElement rawPayload)
    {
        try
        {
            var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString();
            
            // Check if standard Oracle WMS Cloud payload or platform-specific
            string? platformHeader = null;
            if (Request.Headers.TryGetValue("X-Source-Platform", out var platHeaderVal))
            {
                platformHeader = platHeaderVal.ToString();
            }

            // If it has order_hdr, deserialize as standard Oracle payload
            if (rawPayload.TryGetProperty("order_hdr", out _))
            {
                var standardRequest = JsonSerializer.Deserialize<OracleStageOrderRequest>(
                    rawPayload.GetRawText(), 
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                );

                if (standardRequest != null)
                {
                    if (!string.IsNullOrEmpty(platformHeader))
                        standardRequest.SourcePlatform = platformHeader;

                    var result = await _stageOrderService.ProcessStageOrderAsync(standardRequest, clientIp);
                    if (result.Status == "VALIDATION_ERROR" || result.Status == "REJECTED")
                    {
                        return BadRequest(result);
                    }
                    return Ok(result);
                }
            }

            // Otherwise, route through the polymorphic platform translator (Shopify, NetSuite, SAP, etc.)
            var platformResult = await _stageOrderService.ProcessPlatformPayloadAsync(rawPayload, platformHeader, clientIp);
            if (platformResult.Status == "VALIDATION_ERROR" || platformResult.Status == "REJECTED")
            {
                return BadRequest(platformResult);
            }
            return Ok(platformResult);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception in StageOrder REST API");
            return StatusCode(500, new OracleStageOrderResponse
            {
                Status = "SYSTEM_ERROR",
                Message = $"Failed to process stage order: {ex.Message}"
            });
        }
    }

    /// <summary>
    /// Batch ingestion endpoint for multiple orders in one call
    /// </summary>
    [HttpPost("batch")]
    public async Task<IActionResult> StageOrderBatch([FromBody] List<OracleStageOrderRequest> batch)
    {
        try
        {
            var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString();
            var result = await _stageOrderService.ProcessBatchStageOrdersAsync(batch, clientIp);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception in StageOrderBatch");
            return StatusCode(500, new { status = "SYSTEM_ERROR", message = ex.Message });
        }
    }

    /// <summary>
    /// Explicit platform webhook endpoint (Shopify, NetSuite, SAP)
    /// </summary>
    [HttpPost("platform/{platformName}")]
    public async Task<IActionResult> StageOrderFromPlatform(string platformName, [FromBody] JsonElement rawPayload)
    {
        try
        {
            var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString();
            var result = await _stageOrderService.ProcessPlatformPayloadAsync(rawPayload, platformName, clientIp);
            if (result.Status == "VALIDATION_ERROR" || result.Status == "REJECTED")
            {
                return BadRequest(result);
            }
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception in StageOrderFromPlatform for {Platform}", platformName);
            return StatusCode(500, new OracleStageOrderResponse
            {
                Status = "SYSTEM_ERROR",
                Message = $"Failed to ingest {platformName} order: {ex.Message}"
            });
        }
    }

    /// <summary>
    /// Ingests flat file (Fixed-Width ORR*.txt or XML) dropped via SFTP or direct HTTP upload
    /// </summary>
    [HttpPost("file-drop")]
    public async Task<IActionResult> StageOrderFromFileDrop([FromQuery] string? fileName)
    {
        try
        {
            using var reader = new StreamReader(Request.Body);
            var content = await reader.ReadToEndAsync();
            var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString();

            var result = await _stageOrderService.ProcessFlatFileOrderDropAsync(content, fileName ?? "ORR_DROP.txt", clientIp);
            if (result.Status == "REJECTED") return BadRequest(result);

            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception in StageOrderFromFileDrop");
            return StatusCode(500, new OracleStageOrderResponse
            {
                Status = "SYSTEM_ERROR",
                Message = $"File processing failure: {ex.Message}"
            });
        }
    }
}
