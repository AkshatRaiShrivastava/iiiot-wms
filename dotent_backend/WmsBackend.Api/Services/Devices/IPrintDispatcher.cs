using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Devices;

public interface IPrintDispatcher
{
    string SupportedMode { get; }
    Task<PrintJobResult> DispatchAsync(PrintJobRequest request, WmsDeviceSpatialMapping printer, string formattedPayload, CancellationToken ct = default);
}
