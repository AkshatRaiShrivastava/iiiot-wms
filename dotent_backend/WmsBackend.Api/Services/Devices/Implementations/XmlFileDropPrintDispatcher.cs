using System.Diagnostics;
using System.Text;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Devices.Implementations;

/// <summary>
/// Mode B: Asynchronous XML File Drop (Oracle EBS Standard for 3rd-Party Spoolers)
/// Drops structured XML data files into an application-tier spool directory (e.g. WMS: Label output directory).
/// Third-party spoolers (BarTender Commander, Loftware Connector, NiceLabel) scan the directory,
/// merge variable data with graphic label templates, and route to target printers.
/// </summary>
public class XmlFileDropPrintDispatcher : IPrintDispatcher
{
    private readonly IConfiguration _config;
    private readonly ILogger<XmlFileDropPrintDispatcher> _logger;

    public XmlFileDropPrintDispatcher(IConfiguration config, ILogger<XmlFileDropPrintDispatcher> logger)
    {
        _config = config;
        _logger = logger;
    }

    public string SupportedMode => "XML_FILE_DROP";

    public async Task<PrintJobResult> DispatchAsync(PrintJobRequest request, WmsDeviceSpatialMapping printer, string formattedPayload, CancellationToken ct = default)
    {
        var sw = Stopwatch.StartNew();
        byte[] payloadBytes = Encoding.UTF8.GetBytes(formattedPayload);

        // Resolve target spool directory
        string spoolDir = !string.IsNullOrWhiteSpace(printer.SpoolerDirectory)
            ? printer.SpoolerDirectory
            : _config["Wms:LabelSpoolerDirectory"] ?? Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Spooler", "Pending");

        var result = new PrintJobResult
        {
            PrintMode = SupportedMode,
            PrinterId = printer.DeviceId,
            PrinterName = printer.DeviceName,
            BytesTransmitted = payloadBytes.Length,
            FormattedPayloadPreview = formattedPayload
        };

        string safeMilestone = string.IsNullOrWhiteSpace(request.BusinessMilestone) ? "FLOW" : request.BusinessMilestone;
        string fileBase = $"WMS_{safeMilestone}_{DateTime.UtcNow:yyyyMMdd_HHmmss}_{Guid.NewGuid():N}";
        string finalXmlPath = Path.Combine(spoolDir, $"{fileBase}.xml");
        string tempFilePath = Path.Combine(spoolDir, $"{fileBase}.tmp");
        result.TargetFilePath = finalXmlPath;

        if (request.SimulateOnly)
        {
            sw.Stop();
            result.Success = true;
            result.IsSimulation = true;
            result.ElapsedMilliseconds = sw.ElapsedMilliseconds;
            result.Message = $"[SIMULATION] Mode B verified: {payloadBytes.Length} XML bytes queued for spooler drop at '{finalXmlPath}'.";
            _logger.LogInformation(result.Message);
            return result;
        }

        try
        {
            if (!Directory.Exists(spoolDir))
            {
                Directory.CreateDirectory(spoolDir);
            }

            // Atomic file write: write to .tmp then rename to .xml so 3rd-party watcher does not lock partial stream
            await File.WriteAllBytesAsync(tempFilePath, payloadBytes, ct);
            File.Move(tempFilePath, finalXmlPath, overwrite: true);

            sw.Stop();
            result.Success = true;
            result.IsSimulation = false;
            result.ElapsedMilliseconds = sw.ElapsedMilliseconds;
            result.Message = $"Mode B XML Drop Success: {payloadBytes.Length} bytes written to '{finalXmlPath}' for 3rd-party spooler (BarTender/Loftware) in {sw.ElapsedMilliseconds}ms.";
            _logger.LogInformation(result.Message);
            return result;
        }
        catch (Exception ex)
        {
            sw.Stop();
            result.Success = false;
            result.ElapsedMilliseconds = sw.ElapsedMilliseconds;
            result.Message = $"Mode B XML Drop Failed: {ex.Message}";
            _logger.LogError(ex, "Failed to drop XML label file to {Path}", finalXmlPath);
            return result;
        }
    }
}
