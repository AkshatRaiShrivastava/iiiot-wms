using System.Text.Json;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IOracleStageOrderService
{
    /// <summary>
    /// Processes standard Oracle WMS Cloud Stage Order REST API payload (/wms/api/v2/stage_order/)
    /// </summary>
    Task<OracleStageOrderResponse> ProcessStageOrderAsync(OracleStageOrderRequest request, string? clientIp = null);

    /// <summary>
    /// Processes polymorphic payload from external platforms (Shopify webhook, NetSuite REST, SAP IDoc)
    /// </summary>
    Task<OracleStageOrderResponse> ProcessPlatformPayloadAsync(JsonElement rawJson, string? platformHint, string? clientIp = null);

    /// <summary>
    /// Processes a batch of stage orders
    /// </summary>
    Task<OracleStageBatchResponse> ProcessBatchStageOrdersAsync(List<OracleStageOrderRequest> batch, string? clientIp = null);

    /// <summary>
    /// Processes flat file (ORR fixed-width or XML) order drop
    /// </summary>
    Task<OracleStageOrderResponse> ProcessFlatFileOrderDropAsync(string fileContent, string fileName, string? clientIp = null);
}
