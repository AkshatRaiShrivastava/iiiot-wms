using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Devices;

public interface IPrintDispatchRouter
{
    Task<PrintJobResult> RouteAndDispatchAsync(
        PrintJobRequest request,
        WmsDeviceSpatialMapping printer,
        string formattedPayload,
        string effectiveMode,
        CancellationToken ct = default);
}

public class PrintDispatchRouter : IPrintDispatchRouter
{
    private readonly IEnumerable<IPrintDispatcher> _dispatchers;
    private readonly ILogger<PrintDispatchRouter> _logger;

    public PrintDispatchRouter(IEnumerable<IPrintDispatcher> dispatchers, ILogger<PrintDispatchRouter> logger)
    {
        _dispatchers = dispatchers;
        _logger = logger;
    }

    public async Task<PrintJobResult> RouteAndDispatchAsync(
        PrintJobRequest request,
        WmsDeviceSpatialMapping printer,
        string formattedPayload,
        string effectiveMode,
        CancellationToken ct = default)
    {
        string normalizedMode = (effectiveMode ?? "RAW_SOCKET").Trim().ToUpperInvariant();

        var dispatcher = _dispatchers.FirstOrDefault(d => d.SupportedMode.Equals(normalizedMode, StringComparison.OrdinalIgnoreCase))
                      ?? _dispatchers.FirstOrDefault(d => d.SupportedMode == "RAW_SOCKET");

        if (dispatcher == null)
        {
            _logger.LogError("No print dispatcher found for mode '{Mode}'.", normalizedMode);
            return new PrintJobResult
            {
                Success = false,
                PrintMode = normalizedMode,
                PrinterId = printer.DeviceId,
                PrinterName = printer.DeviceName,
                Message = $"No print dispatcher registered for mode '{normalizedMode}'."
            };
        }

        _logger.LogInformation("Routing print job for printer '{PrinterId}' via {DispatcherType} (Mode: {Mode})",
            printer.DeviceId, dispatcher.GetType().Name, normalizedMode);

        return await dispatcher.DispatchAsync(request, printer, formattedPayload, ct);
    }
}
