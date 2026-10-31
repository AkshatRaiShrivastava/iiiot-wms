using System.Text.Json.Serialization;

namespace WmsBackend.Api.Models;

/// <summary>
/// Spatial Device Mapping: Binds physical hardware (Printers, RFID Portals, Cameras, Scales)
/// directly to warehouse organizational topography (Subinventories and StockLocators).
/// </summary>
public class WmsDeviceSpatialMapping : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string? SubinventoryId { get; set; }
    public string? SubinventoryCode { get; set; }
    public string? LocatorId { get; set; }
    public string? LocatorCode { get; set; }
    public string DeviceType { get; set; } = "PRINTER"; // PRINTER | RFID_PORTAL | CCTV_GATE | SCALE
    public string DeviceId { get; set; } = string.Empty; // e.g. PRN-DOCK-01, RF-DOCK-01
    public string DeviceName { get; set; } = string.Empty;
    public string? IpAddress { get; set; }
    public int? Port { get; set; } = 9100;
    public string? Protocol { get; set; } = "ZPL_SOCKET"; // ZPL_SOCKET | MQTT | REST_HTTP | RTSP
    public string? MacAddress { get; set; }
    public bool IsDefault { get; set; } = true;
    public string Status { get; set; } = "Active"; // Active | Inactive | Maintenance
    public string? Site { get; set; }

    /// <summary>
    /// Oracle WMS Print Integration Mode:
    /// RAW_SOCKET: Mode A (Direct TCP/IP Port 9100)
    /// XML_FILE_DROP: Mode B (Async XML File Drop for 3rd-party spoolers BarTender / Loftware)
    /// XML_DIRECT_SOCKET: Mode C (Direct XML-enabled Zebra native firmware parser over TCP/IP)
    /// </summary>
    public string PrintMode { get; set; } = "RAW_SOCKET";
    public string? SpoolerDirectory { get; set; }
    public int? ConnectionTimeoutMs { get; set; } = 3000;
}

/// <summary>
/// Labor & Terminal Device Session: Binds mobile RF handheld scanner sessions to specific
/// workers and Material Handling Equipment (MHE Forklifts) with skill validation.
/// </summary>
public class WmsUserDeviceSession : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string UserId { get; set; } = string.Empty;
    public string UserName { get; set; } = string.Empty;
    public string UserRole { get; set; } = string.Empty;
    public string TerminalIdentifier { get; set; } = string.Empty; // Terminal MAC, UUID, or Handheld Serial
    public string? AssignedEquipmentId { get; set; } // FK to Equipments (e.g., FL-01)
    public string? AssignedEquipmentCode { get; set; }
    public string? CurrentSubinventory { get; set; }
    public string? CurrentLocator { get; set; }
    public string LoginTimestamp { get; set; } = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
    public string? LastHeartbeatTimestamp { get; set; }
    public bool IsActive { get; set; } = true;
    public string? Site { get; set; }
}

/// <summary>
/// Business Flow Label Assignment: Maps operational milestones directly to compliance label formats.
/// </summary>
public class WmsBusinessFlowLabelAssignment : AuditableEntity
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string BusinessMilestone { get; set; } = string.Empty; // ON_RECEIPT | PUTAWAY_DROP | QC_REJECT | CARTON_PACK | DISPATCH
    public string FlowName { get; set; } = string.Empty;
    public string FormatCode { get; set; } = string.Empty; // e.g. COLD-LPN-01
    public string? SubinventoryFilter { get; set; } // Optional filter or 'ALL'
    public string? TargetPrinterType { get; set; } = "PRINTER";
    public string? RawZplTemplate { get; set; }
    public string? PreferredPrintMode { get; set; } // Optional milestone-specific mode override
    public string? XmlRootFormatName { get; set; }  // Format name in BarTender / Zebra flash memory (e.g. COLD_LPN_FORMAT)
    public bool IsActive { get; set; } = true;
    public string? Site { get; set; }
}
