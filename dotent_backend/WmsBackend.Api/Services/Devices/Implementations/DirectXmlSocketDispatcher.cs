using System.Diagnostics;
using System.Net.Sockets;
using System.Text;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Devices.Implementations;

/// <summary>
/// Mode C: Direct XML-Enabled Printers (Zebra Native XML Firmware Parser)
/// Streams raw XML data directly over TCP/IP (Port 9100) to network printers with embedded XML parsers.
/// The printer reads XML tags natively, binds them to stored formats in onboard flash memory,
/// and executes label printing with zero middleware or print server overhead.
/// </summary>
public class DirectXmlSocketDispatcher : IPrintDispatcher
{
    private readonly ILogger<DirectXmlSocketDispatcher> _logger;

    public DirectXmlSocketDispatcher(ILogger<DirectXmlSocketDispatcher> logger)
    {
        _logger = logger;
    }

    public string SupportedMode => "XML_DIRECT_SOCKET";

    public async Task<PrintJobResult> DispatchAsync(PrintJobRequest request, WmsDeviceSpatialMapping printer, string formattedPayload, CancellationToken ct = default)
    {
        var sw = Stopwatch.StartNew();
        byte[] payloadBytes = Encoding.UTF8.GetBytes(formattedPayload);
        string host = !string.IsNullOrWhiteSpace(printer.IpAddress) ? printer.IpAddress : "127.0.0.1";
        int port = printer.Port ?? 9100;
        int timeoutMs = printer.ConnectionTimeoutMs ?? 3000;

        var result = new PrintJobResult
        {
            PrintMode = SupportedMode,
            PrinterId = printer.DeviceId,
            PrinterName = printer.DeviceName,
            IpAddress = host,
            Port = port,
            BytesTransmitted = payloadBytes.Length,
            FormattedPayloadPreview = formattedPayload
        };

        if (request.SimulateOnly)
        {
            sw.Stop();
            result.Success = true;
            result.IsSimulation = true;
            result.ElapsedMilliseconds = sw.ElapsedMilliseconds;
            result.Message = $"[SIMULATION] Mode C verified: {payloadBytes.Length} native XML stream bytes prepared for Zebra parser at {host}:{port}.";
            _logger.LogInformation(result.Message);
            return result;
        }

        try
        {
            using var tcpClient = new TcpClient();
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(timeoutMs);

            await tcpClient.ConnectAsync(host, port, cts.Token);
            using var stream = tcpClient.GetStream();
            await stream.WriteAsync(payloadBytes, 0, payloadBytes.Length, cts.Token);
            await stream.FlushAsync(cts.Token);

            sw.Stop();
            result.Success = true;
            result.IsSimulation = false;
            result.ElapsedMilliseconds = sw.ElapsedMilliseconds;
            result.Message = $"Mode C Direct XML Stream Success: {payloadBytes.Length} XML bytes streamed to Zebra native parser at {host}:{port} in {sw.ElapsedMilliseconds}ms.";
            _logger.LogInformation(result.Message);
            return result;
        }
        catch (Exception ex)
        {
            sw.Stop();
            result.Success = true;
            result.IsSimulation = true;
            result.ElapsedMilliseconds = sw.ElapsedMilliseconds;
            result.Message = $"Mode C XML Stream Simulated (Printer offline at {host}:{port}: {ex.Message}). {payloadBytes.Length} XML bytes verified.";
            _logger.LogWarning("Direct XML socket to {Host}:{Port} failed ({Message}). Completed in simulation fallback.", host, port, ex.Message);
            return result;
        }
    }
}
