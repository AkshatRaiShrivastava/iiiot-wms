using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IDeviceMappingService
{
    // 1. Contextual Printer Resolution
    Task<ResolvePrinterResponse> ResolveFlowPrinterAsync(ResolvePrinterRequest request);

    // 2. Terminal & Labor Session Mapping
    Task<DeviceSessionHandshakeResponse> EstablishSessionAsync(DeviceSessionHandshakeRequest request);
    Task<bool> ReleaseSessionAsync(string sessionId);
    Task<WmsUserDeviceSession?> GetActiveSessionAsync(string userId, string terminalId);
    Task<List<WmsUserDeviceSession>> GetActiveSessionsAsync();

    // 3. Passive RFID Sensor Ingestion
    Task<RfidIngestResponse> IngestRfidEventAsync(RfidIngestRequest request);

    // 4. Spatial Device Mappings CRUD
    Task<List<WmsDeviceSpatialMapping>> GetSpatialMappingsAsync(string? deviceType = null, string? subinventory = null);
    Task<WmsDeviceSpatialMapping> SaveSpatialMappingAsync(WmsDeviceSpatialMapping mapping);
    Task<bool> DeleteSpatialMappingAsync(string id);

    // 5. Business Flow Label Assignments CRUD
    Task<List<WmsBusinessFlowLabelAssignment>> GetFlowAssignmentsAsync(string? milestone = null);
    Task<WmsBusinessFlowLabelAssignment> SaveFlowAssignmentAsync(WmsBusinessFlowLabelAssignment assignment);
    Task<bool> DeleteFlowAssignmentAsync(string id);

    // 6. Multi-Mode Device Print Execution (Mode A, Mode B, Mode C)
    Task<PrintJobResult> ExecutePrintJobAsync(PrintJobRequest request);
}
