using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Devices;
using WmsBackend.Api.Services.Devices.Formatters;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class DeviceMappingService : IDeviceMappingService
{
    private readonly WmsDbContext _db;
    private readonly IPrintDispatchRouter _router;
    private readonly IZplTemplateFormatter _zplFormatter;
    private readonly IOracleXmlLabelFormatter _xmlFormatter;
    private readonly ILogger<DeviceMappingService> _logger;

    public DeviceMappingService(
        WmsDbContext db,
        IPrintDispatchRouter router,
        IZplTemplateFormatter zplFormatter,
        IOracleXmlLabelFormatter xmlFormatter,
        ILogger<DeviceMappingService> logger)
    {
        _db = db;
        _router = router;
        _zplFormatter = zplFormatter;
        _xmlFormatter = xmlFormatter;
        _logger = logger;
    }

    // -----------------------------------------------------------------------------------
    // 1. Contextual Printer Resolution (Oracle WMS 3-Tier Pattern)
    // -----------------------------------------------------------------------------------
    public async Task<ResolvePrinterResponse> ResolveFlowPrinterAsync(ResolvePrinterRequest request)
    {
        var response = new ResolvePrinterResponse
        {
            IpAddress = "192.168.10.45", // Standard Hardware Fallback
            Port = 9100,
            PrintMode = "RAW_SOCKET",
            IsFallback = true
        };

        // Step A: Fetch Label Format from Business Flow Assignments
        var flowAssignment = await _db.BusinessFlowLabelAssignments
            .AsNoTracking()
            .Where(b => b.BusinessMilestone.ToLower() == request.BusinessMilestone.ToLower() && b.IsActive)
            .OrderByDescending(b => b.CreatedAt)
            .FirstOrDefaultAsync();

        if (flowAssignment != null)
        {
            response.FormatCode = flowAssignment.FormatCode;
            response.XmlRootFormatName = flowAssignment.XmlRootFormatName ?? flowAssignment.FormatCode;
            response.RawZplTemplate = flowAssignment.RawZplTemplate ?? GetDefaultZplTemplate(flowAssignment.FormatCode);
            if (!string.IsNullOrWhiteSpace(flowAssignment.PreferredPrintMode))
            {
                response.PrintMode = flowAssignment.PreferredPrintMode;
            }
        }
        else
        {
            // Fallback template matching milestone
            response.FormatCode = "COLD-LPN-01";
            response.XmlRootFormatName = "COLD_LPN_FORMAT";
            response.RawZplTemplate = GetDefaultZplTemplate("COLD-LPN-01");
        }

        // Step B: Contextual Resolution against Spatial Typography
        WmsDeviceSpatialMapping? resolvedDevice = null;

        // Priority 1: Specific Locator Match
        if (!string.IsNullOrWhiteSpace(request.LocatorCode))
        {
            resolvedDevice = await _db.DeviceSpatialMappings
                .AsNoTracking()
                .FirstOrDefaultAsync(m => m.DeviceType == "PRINTER"
                                       && m.LocatorCode == request.LocatorCode
                                       && m.Status == "Active"
                                       && (m.IsDeleted == null || m.IsDeleted == false));
        }

        // Priority 2: Subinventory Default Match
        if (resolvedDevice == null && !string.IsNullOrWhiteSpace(request.SubinventoryCode))
        {
            resolvedDevice = await _db.DeviceSpatialMappings
                .AsNoTracking()
                .FirstOrDefaultAsync(m => m.DeviceType == "PRINTER"
                                       && m.SubinventoryCode == request.SubinventoryCode
                                       && m.IsDefault
                                       && m.Status == "Active"
                                       && (m.IsDeleted == null || m.IsDeleted == false));

            // Priority 3: Any active printer in this subinventory
            resolvedDevice ??= await _db.DeviceSpatialMappings
                .AsNoTracking()
                .FirstOrDefaultAsync(m => m.DeviceType == "PRINTER"
                                       && m.SubinventoryCode == request.SubinventoryCode
                                       && m.Status == "Active"
                                       && (m.IsDeleted == null || m.IsDeleted == false));
        }

        // Priority 4: Default Site Printer
        if (resolvedDevice == null && !string.IsNullOrWhiteSpace(request.Site))
        {
            resolvedDevice = await _db.DeviceSpatialMappings
                .AsNoTracking()
                .FirstOrDefaultAsync(m => m.DeviceType == "PRINTER"
                                       && m.Site == request.Site
                                       && m.IsDefault
                                       && m.Status == "Active"
                                       && (m.IsDeleted == null || m.IsDeleted == false));
        }

        // Step C: Apply Resolution Result or Safe Fallback
        if (resolvedDevice != null)
        {
            response.Success = true;
            response.PrinterId = resolvedDevice.DeviceId;
            response.PrinterName = resolvedDevice.DeviceName;
            response.IpAddress = !string.IsNullOrWhiteSpace(resolvedDevice.IpAddress) ? resolvedDevice.IpAddress : response.IpAddress;
            response.Port = resolvedDevice.Port ?? 9100;
            response.PrintMode = !string.IsNullOrWhiteSpace(resolvedDevice.PrintMode) ? resolvedDevice.PrintMode : response.PrintMode;
            response.SpoolerDirectory = resolvedDevice.SpoolerDirectory;
            response.IsFallback = false;
            response.Message = $"Contextually resolved printer '{resolvedDevice.DeviceName}' ({response.IpAddress}, Mode: {response.PrintMode}) bound to {request.SubinventoryCode}.";
        }
        else
        {
            response.Success = true;
            response.PrinterId = "PRN-FALLBACK-DEFAULT";
            response.PrinterName = "Zebra Default Network Gateway";
            response.IsFallback = true;
            response.Message = $"No explicit spatial printer bound to '{request.SubinventoryCode}'. Routed to global hardware gateway ({response.IpAddress}, Mode: {response.PrintMode}).";
        }

        return response;
    }

    // -----------------------------------------------------------------------------------
    // 2. Mobile Terminal & Labor Equipment Session
    // -----------------------------------------------------------------------------------
    public async Task<DeviceSessionHandshakeResponse> EstablishSessionAsync(DeviceSessionHandshakeRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == request.UserId || u.Username == request.UserId);
        var userProfile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == request.UserId || p.Username == request.UserId);

        string userName = user?.Name ?? userProfile?.Name ?? request.UserId;
        string userRole = userProfile?.Role ?? "Operator";

        var response = new DeviceSessionHandshakeResponse
        {
            UserId = request.UserId,
            TerminalIdentifier = request.TerminalIdentifier,
            EquipmentCertified = true
        };

        // Skill-Gate Evaluation if MHE Forklift equipment is requested
        if (!string.IsNullOrWhiteSpace(request.AssignedEquipmentId))
        {
            var equipment = await _db.Equipments.FirstOrDefaultAsync(e => e.Id == request.AssignedEquipmentId || e.Name == request.AssignedEquipmentId);
            response.EquipmentCode = equipment?.Name ?? request.AssignedEquipmentId;

            bool isForklift = (equipment?.Name != null && (equipment.Name.Contains("FL-", StringComparison.OrdinalIgnoreCase) || equipment.Name.Contains("Forklift", StringComparison.OrdinalIgnoreCase)))
                           || request.AssignedEquipmentId.Contains("FL-", StringComparison.OrdinalIgnoreCase);

            if (isForklift && userRole != "Administrator" && userRole != "Warehouse Manager")
            {
                // Verify user holds active forklift certification in UserSkills table
                var hasSkill = await _db.UserSkills.AnyAsync(s => (s.UserId == request.UserId || s.UserId == user!.Id)
                                                               && (s.SkillCode != null && (s.SkillCode.Contains("FL", StringComparison.OrdinalIgnoreCase) || s.SkillCode.Contains("MHE", StringComparison.OrdinalIgnoreCase))));

                if (!hasSkill)
                {
                    response.Success = false;
                    response.EquipmentCertified = false;
                    response.Message = $"Skill Gate Error: Operator '{userName}' ({userRole}) lacks certified MHE license for equipment '{response.EquipmentCode}'.";
                    return response;
                }
            }
        }

        // Deactivate existing sessions for this terminal to ensure clean session locking
        var existingSessions = await _db.UserDeviceSessions
            .Where(s => (s.TerminalIdentifier == request.TerminalIdentifier || s.UserId == request.UserId) && s.IsActive)
            .ToListAsync();

        foreach (var sess in existingSessions)
        {
            sess.IsActive = false;
            sess.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        // Create new active session record
        var newSession = new WmsUserDeviceSession
        {
            Id = Guid.NewGuid().ToString("N"),
            UserId = request.UserId,
            UserName = userName,
            UserRole = userRole,
            TerminalIdentifier = request.TerminalIdentifier,
            AssignedEquipmentId = request.AssignedEquipmentId,
            AssignedEquipmentCode = response.EquipmentCode,
            CurrentSubinventory = request.CurrentSubinventory,
            LoginTimestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            LastHeartbeatTimestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            IsActive = true,
            Site = request.Site ?? "CFS Bhiwandi",
            CreatedBy = request.UserId,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        };

        _db.UserDeviceSessions.Add(newSession);
        await _db.SaveChangesAsync();

        response.Success = true;
        response.SessionId = newSession.Id;
        response.Message = $"Session established for '{userName}' on terminal '{request.TerminalIdentifier}' with resource '{response.EquipmentCode ?? "Manual Handheld"}'.";
        return response;
    }

    public async Task<bool> ReleaseSessionAsync(string sessionId)
    {
        var session = await _db.UserDeviceSessions.FirstOrDefaultAsync(s => s.Id == sessionId);
        if (session != null)
        {
            session.IsActive = false;
            session.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            await _db.SaveChangesAsync();
            return true;
        }
        return false;
    }

    public async Task<WmsUserDeviceSession?> GetActiveSessionAsync(string userId, string terminalId)
    {
        return await _db.UserDeviceSessions
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == userId && s.TerminalIdentifier == terminalId && s.IsActive);
    }

    public async Task<List<WmsUserDeviceSession>> GetActiveSessionsAsync()
    {
        return await _db.UserDeviceSessions
            .AsNoTracking()
            .Where(s => s.IsActive)
            .OrderByDescending(s => s.LoginTimestamp)
            .ToListAsync();
    }

    // -----------------------------------------------------------------------------------
    // 3. Passive RFID Sensor Ingestion & Locator Auto-Transition
    // -----------------------------------------------------------------------------------
    public async Task<RfidIngestResponse> IngestRfidEventAsync(RfidIngestRequest request)
    {
        var response = new RfidIngestResponse
        {
            ReaderId = request.ReaderId
        };

        // Locate spatial mapping for this RFID reader antenna
        var mapping = await _db.DeviceSpatialMappings
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.DeviceType == "RFID_PORTAL"
                                   && (m.DeviceId == request.ReaderId || m.DeviceName == request.ReaderId)
                                   && m.Status == "Active"
                                   && (m.IsDeleted == null || m.IsDeleted == false));

        string subinventory = mapping?.SubinventoryCode ?? "RCV-DOCK";
        string locator = mapping?.LocatorCode ?? "BIN-CHAMBER-01-A01";

        response.MappedSubinventory = subinventory;
        response.MappedLocator = locator;

        // Record RFID portal telemetry event
        var rfidEvent = new RfidEvent
        {
            Id = $"rfid-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100, 999)}",
            Timestamp = DateTime.UtcNow.ToString("HH:mm:ss"),
            EventType = request.Direction?.ToLower() == "outbound" ? "Gate-Out Scan" : "Pallet Scan",
            FuaOrTag = request.TagCode,
            FromLocation = "Dock Portal",
            ToLocation = $"{subinventory} - {locator}",
            ReaderId = request.ReaderId,
            Direction = request.Direction ?? "Putaway"
        };
        _db.RfidEvents.Add(rfidEvent);

        // Auto-update Pallet Inventory record if Tag matches existing FUA
        var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Code == request.TagCode || f.Id == request.TagCode);
        if (fua != null)
        {
            string prevBin = fua.BinLocation;
            fua.Zone = subinventory;
            fua.BinLocation = locator;
            fua.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

            response.ActionTaken = $"Pallet '{fua.Code}' automatically moved from '{prevBin}' to '{locator}' without manual scan.";
        }
        else
        {
            response.ActionTaken = $"Telemetry logged for tag '{request.TagCode}' at reader '{request.ReaderId}'.";
        }

        await _db.SaveChangesAsync();
        response.Success = true;
        response.Message = $"RFID Portal read confirmed: Reader '{request.ReaderId}' bound to {subinventory}/{locator}.";
        return response;
    }

    // -----------------------------------------------------------------------------------
    // 4. Spatial Device Mappings CRUD
    // -----------------------------------------------------------------------------------
    public async Task<List<WmsDeviceSpatialMapping>> GetSpatialMappingsAsync(string? deviceType = null, string? subinventory = null)
    {
        var q = _db.DeviceSpatialMappings.AsNoTracking().Where(m => m.IsDeleted != true).AsQueryable();
        if (!string.IsNullOrWhiteSpace(deviceType)) q = q.Where(m => m.DeviceType.ToLower() == deviceType.ToLower());
        if (!string.IsNullOrWhiteSpace(subinventory)) q = q.Where(m => m.SubinventoryCode != null && m.SubinventoryCode.ToLower() == subinventory.ToLower());
        return await q.OrderBy(m => m.DeviceType).ThenBy(m => m.DeviceName).ToListAsync();
    }

    public async Task<WmsDeviceSpatialMapping> SaveSpatialMappingAsync(WmsDeviceSpatialMapping mapping)
    {
        if (string.IsNullOrWhiteSpace(mapping.Id))
        {
            mapping.Id = Guid.NewGuid().ToString("N");
            mapping.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            _db.DeviceSpatialMappings.Add(mapping);
        }
        else
        {
            var existing = await _db.DeviceSpatialMappings.FindAsync(mapping.Id);
            if (existing == null)
            {
                mapping.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                _db.DeviceSpatialMappings.Add(mapping);
            }
            else
            {
                _db.Entry(existing).CurrentValues.SetValues(mapping);
                existing.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            }
        }

        await _db.SaveChangesAsync();
        return mapping;
    }

    public async Task<bool> DeleteSpatialMappingAsync(string id)
    {
        var existing = await _db.DeviceSpatialMappings.FindAsync(id);
        if (existing != null)
        {
            existing.IsDeleted = true;
            existing.Status = "Deleted";
            existing.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            await _db.SaveChangesAsync();
            return true;
        }
        return false;
    }

    // -----------------------------------------------------------------------------------
    // 5. Business Flow Label Assignments CRUD
    // -----------------------------------------------------------------------------------
    public async Task<List<WmsBusinessFlowLabelAssignment>> GetFlowAssignmentsAsync(string? milestone = null)
    {
        var q = _db.BusinessFlowLabelAssignments.AsNoTracking().Where(b => b.IsDeleted != true).AsQueryable();
        if (!string.IsNullOrWhiteSpace(milestone)) q = q.Where(b => b.BusinessMilestone.ToLower() == milestone.ToLower());
        return await q.OrderBy(b => b.BusinessMilestone).ToListAsync();
    }

    public async Task<WmsBusinessFlowLabelAssignment> SaveFlowAssignmentAsync(WmsBusinessFlowLabelAssignment assignment)
    {
        if (string.IsNullOrWhiteSpace(assignment.Id))
        {
            assignment.Id = Guid.NewGuid().ToString("N");
            assignment.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            _db.BusinessFlowLabelAssignments.Add(assignment);
        }
        else
        {
            var existing = await _db.BusinessFlowLabelAssignments.FindAsync(assignment.Id);
            if (existing == null)
            {
                assignment.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                _db.BusinessFlowLabelAssignments.Add(assignment);
            }
            else
            {
                _db.Entry(existing).CurrentValues.SetValues(assignment);
                existing.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            }
        }

        await _db.SaveChangesAsync();
        return assignment;
    }

    public async Task<bool> DeleteFlowAssignmentAsync(string id)
    {
        var existing = await _db.BusinessFlowLabelAssignments.FindAsync(id);
        if (existing != null)
        {
            existing.IsDeleted = true;
            existing.IsActive = false;
            existing.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            await _db.SaveChangesAsync();
            return true;
        }
        return false;
    }

    // -----------------------------------------------------------------------------------
    // 6. Multi-Mode Device Print Execution (Mode A, Mode B, Mode C)
    // -----------------------------------------------------------------------------------
    public async Task<PrintJobResult> ExecutePrintJobAsync(PrintJobRequest request)
    {
        // Step 1: Resolve Printer (Contextually or by requested ID)
        WmsDeviceSpatialMapping? targetPrinter = null;
        if (!string.IsNullOrWhiteSpace(request.PrinterId))
        {
            targetPrinter = await _db.DeviceSpatialMappings
                .AsNoTracking()
                .FirstOrDefaultAsync(m => (m.DeviceId == request.PrinterId || m.Id == request.PrinterId)
                                       && (m.IsDeleted == null || m.IsDeleted == false));
        }

        if (targetPrinter == null)
        {
            var resolveReq = new ResolvePrinterRequest
            {
                SubinventoryCode = request.SubinventoryCode,
                LocatorCode = request.LocatorCode,
                BusinessMilestone = request.BusinessMilestone,
                Site = request.Site
            };
            var resolved = await ResolveFlowPrinterAsync(resolveReq);

            targetPrinter = new WmsDeviceSpatialMapping
            {
                DeviceId = resolved.PrinterId ?? "PRN-FALLBACK",
                DeviceName = resolved.PrinterName ?? "Zebra Gateway",
                IpAddress = resolved.IpAddress,
                Port = resolved.Port,
                PrintMode = resolved.PrintMode,
                SpoolerDirectory = resolved.SpoolerDirectory,
                Status = "Active"
            };
        }

        // Step 2: Fetch Milestone Label Assignment
        var flowAssignment = await _db.BusinessFlowLabelAssignments
            .AsNoTracking()
            .Where(b => b.BusinessMilestone.ToLower() == request.BusinessMilestone.ToLower() && b.IsActive && b.IsDeleted != true)
            .OrderByDescending(b => b.CreatedAt)
            .FirstOrDefaultAsync();

        string templateZpl = flowAssignment?.RawZplTemplate ?? GetDefaultZplTemplate(flowAssignment?.FormatCode ?? "COLD-LPN-01");
        string formatName = flowAssignment?.XmlRootFormatName ?? flowAssignment?.FormatCode ?? "COLD_LPN_FORMAT";

        // Step 3: Determine Effective Mode
        // Priority: Request Override -> Printer Specific Mode -> Milestone Preferred Mode -> System Default Mode A (RAW_SOCKET)
        string effectiveMode = !string.IsNullOrWhiteSpace(request.OverridePrintMode)
            ? request.OverridePrintMode
            : !string.IsNullOrWhiteSpace(targetPrinter.PrintMode)
                ? targetPrinter.PrintMode
                : !string.IsNullOrWhiteSpace(flowAssignment?.PreferredPrintMode)
                    ? flowAssignment.PreferredPrintMode
                    : "RAW_SOCKET";

        // Step 4: Format Payload based on Effective Mode
        string formattedPayload;
        if (effectiveMode.Equals("XML_FILE_DROP", StringComparison.OrdinalIgnoreCase) ||
            effectiveMode.Equals("XML_DIRECT_SOCKET", StringComparison.OrdinalIgnoreCase))
        {
            formattedPayload = _xmlFormatter.Format(formatName, targetPrinter.DeviceName, request.VariableData, request.Copies);
        }
        else
        {
            formattedPayload = _zplFormatter.Format(templateZpl, request.VariableData, request.Copies);
        }

        // Step 5: Route and Dispatch via Strategy Pattern
        return await _router.RouteAndDispatchAsync(request, targetPrinter, formattedPayload, effectiveMode);
    }

    private static string GetDefaultZplTemplate(string formatCode)
    {
        return "^XA\n"
             + "^FO50,50^ADN,36,20^FDCOLD STORAGE WMS PALLET LPN^FS\n"
             + "^FO50,100^BY3^BCN,100,Y,N,N^FD>:#LPN_NUMBER#^FS\n"
             + "^FO50,230^ADN,18,10^FDSKU: #SKU_CODE#  LOT: #LOT_NO#^FS\n"
             + "^FO50,260^ADN,18,10^FDEXP: #EXPIRY#  TEMP: #TEMP_ZONE#^FS\n"
             + "^FO50,290^ADN,18,10^FDQTY: #QTY# #UOM#^FS\n"
             + "^XZ";
    }
}
