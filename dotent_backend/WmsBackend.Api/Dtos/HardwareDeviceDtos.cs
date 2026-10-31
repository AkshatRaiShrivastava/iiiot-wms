namespace WmsBackend.Api.Dtos;

public class ResolvePrinterRequest
{
    public string? SubinventoryCode { get; set; }
    public string? LocatorCode { get; set; }
    public string BusinessMilestone { get; set; } = "ON_RECEIPT"; // ON_RECEIPT | PUTAWAY_DROP | QC_REJECT | CARTON_PACK | DISPATCH
    public string? Site { get; set; }
}

public class ResolvePrinterResponse
{
    public bool Success { get; set; }
    public string? PrinterId { get; set; }
    public string? PrinterName { get; set; }
    public string IpAddress { get; set; } = "192.168.10.45"; // Default fallback
    public int Port { get; set; } = 9100;
    public string PrintMode { get; set; } = "RAW_SOCKET"; // RAW_SOCKET | XML_FILE_DROP | XML_DIRECT_SOCKET
    public string? SpoolerDirectory { get; set; }
    public string? FormatCode { get; set; }
    public string? XmlRootFormatName { get; set; }
    public string? RawZplTemplate { get; set; }
    public bool IsFallback { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class PrintJobRequest
{
    public string? PrinterId { get; set; }
    public string? SubinventoryCode { get; set; }
    public string? LocatorCode { get; set; }
    public string BusinessMilestone { get; set; } = "ON_RECEIPT"; // ON_RECEIPT | PUTAWAY_DROP | QC_REJECT | CARTON_PACK | DISPATCH
    public string? Site { get; set; }
    public string? OverridePrintMode { get; set; } // RAW_SOCKET | XML_FILE_DROP | XML_DIRECT_SOCKET
    public Dictionary<string, string> VariableData { get; set; } = new();
    public int Copies { get; set; } = 1;
    public bool SimulateOnly { get; set; } = false;
}

public class PrintJobResult
{
    public bool Success { get; set; }
    public string PrintMode { get; set; } = "RAW_SOCKET"; // RAW_SOCKET | XML_FILE_DROP | XML_DIRECT_SOCKET
    public string PrinterId { get; set; } = string.Empty;
    public string PrinterName { get; set; } = string.Empty;
    public string? IpAddress { get; set; }
    public int? Port { get; set; }
    public string? TargetFilePath { get; set; }
    public int BytesTransmitted { get; set; }
    public long ElapsedMilliseconds { get; set; }
    public string FormattedPayloadPreview { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public bool IsSimulation { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}

public class DeviceSessionHandshakeRequest
{
    public string UserId { get; set; } = string.Empty;
    public string TerminalIdentifier { get; set; } = string.Empty; // Mobile device MAC / UUID
    public string? AssignedEquipmentId { get; set; } // Optional MHE forklift ID
    public string? CurrentSubinventory { get; set; }
    public string? Site { get; set; }
}

public class DeviceSessionHandshakeResponse
{
    public bool Success { get; set; }
    public string? SessionId { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string TerminalIdentifier { get; set; } = string.Empty;
    public string? EquipmentCode { get; set; }
    public bool EquipmentCertified { get; set; } = true;
    public string Message { get; set; } = string.Empty;
}

public class RfidIngestRequest
{
    public string ReaderId { get; set; } = string.Empty; // e.g. RF-DOCK-01
    public string TagCode { get; set; } = string.Empty;   // Pallet LPN / FUA Code
    public string? Direction { get; set; }                // Inbound | Putaway | Outbound
    public string? Site { get; set; }
}

public class RfidIngestResponse
{
    public bool Success { get; set; }
    public string ReaderId { get; set; } = string.Empty;
    public string? MappedSubinventory { get; set; }
    public string? MappedLocator { get; set; }
    public string ActionTaken { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
}
