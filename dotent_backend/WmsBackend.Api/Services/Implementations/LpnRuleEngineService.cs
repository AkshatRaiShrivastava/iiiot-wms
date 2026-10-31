using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class LpnRuleEngineService : ILpnRuleEngineService
{
    private readonly WmsDbContext _context;
    private static readonly SemaphoreSlim _semaphore = new(1, 1);

    public LpnRuleEngineService(WmsDbContext context)
    {
        _context = context;
    }

    public async Task<List<string>> GenerateLpnsAsync(string? facilityCode, string? containerType, string? storageSubtype, int count)
    {
        if (count < 1) count = 1;

        var prefix = await ResolveLpnPrefixAsync(facilityCode);
        var normType = NormalizeContainerType(containerType);
        var normSubtype = NormalizeStorageSubtype(storageSubtype);
        var currentYear = DateTime.UtcNow.Year;
        var facilityKey = ExtractFacilityKey(facilityCode, prefix);

        await _semaphore.WaitAsync();
        try
        {
            var tracker = await _context.LpnSequenceTrackers
                .FirstOrDefaultAsync(t => (t.FacilityCode == facilityKey || t.FacilityCode == facilityCode) && t.Year == currentYear);

            if (tracker == null)
            {
                tracker = new LpnSequenceTracker
                {
                    Id = $"SEQ-{facilityKey}-{currentYear}",
                    FacilityCode = facilityKey,
                    Year = currentYear,
                    LastSequence = 100,
                    Status = "Active"
                };
                _context.LpnSequenceTrackers.Add(tracker);
            }

            int startSeq = tracker.LastSequence + 1;
            tracker.LastSequence += count;
            tracker.UpdatedAt = DateTime.UtcNow.ToString("o");

            await _context.SaveChangesAsync();

            var result = new List<string>();
            for (int i = 0; i < count; i++)
            {
                int currentSeq = startSeq + i;
                string lpn = $"{prefix}-{currentYear}-{currentSeq:D6}-{normType}-{normSubtype}";
                result.Add(lpn);
            }

            return result;
        }
        finally
        {
            _semaphore.Release();
        }
    }

    public async Task<string> GenerateSingleLpnAsync(string? facilityCode, string? containerType, string? storageSubtype)
    {
        var lpns = await GenerateLpnsAsync(facilityCode, containerType, storageSubtype, 1);
        return lpns.FirstOrDefault() ?? $"LPN-BHW-{DateTime.UtcNow.Year}-000101-PLT-FZ";
    }

    public async Task<LpnRulePreviewDto> PreviewLpnRuleAsync(string? facilityCode, string? containerType, string? storageSubtype)
    {
        var prefix = await ResolveLpnPrefixAsync(facilityCode);
        var normType = NormalizeContainerType(containerType);
        var normSubtype = NormalizeStorageSubtype(storageSubtype);
        var currentYear = DateTime.UtcNow.Year;
        var facilityKey = ExtractFacilityKey(facilityCode, prefix);

        var tracker = await _context.LpnSequenceTrackers
            .AsNoTracking()
            .FirstOrDefaultAsync(t => (t.FacilityCode == facilityKey || t.FacilityCode == facilityCode) && t.Year == currentYear);

        int nextSeq = (tracker?.LastSequence ?? 100) + 1;
        string sampleLpn = $"{prefix}-{currentYear}-{nextSeq:D6}-{normType}-{normSubtype}";

        return new LpnRulePreviewDto
        {
            FacilityPrefix = prefix,
            Year = currentYear,
            NextSequence = nextSeq,
            ContainerType = normType,
            StorageSubtype = normSubtype,
            SampleLpn = sampleLpn,
            PatternRule = "[Warehouse.LpnPrefix]-[CurrentYear]-[6-Digit Zero-Padded Sequence]-[ContainerType]-[StorageSubtype]"
        };
    }

    private async Task<string> ResolveLpnPrefixAsync(string? facilityCode)
    {
        if (string.IsNullOrWhiteSpace(facilityCode))
            return "LPN-BHW";

        var clean = facilityCode.Trim();

        // 1. Check database WarehouseOrganizations
        var org = await _context.WarehouseOrganizations
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == clean || o.Code == clean || o.ShortName == clean || o.LpnPrefix == clean);

        if (org != null && !string.IsNullOrWhiteSpace(org.LpnPrefix))
        {
            var p = org.LpnPrefix.Trim();
            return p.StartsWith("LPN-", StringComparison.OrdinalIgnoreCase) ? p.ToUpper() : $"LPN-{p.ToUpper()}";
        }

        // 2. Direct mapping fallbacks
        if (clean.Equals("1", StringComparison.OrdinalIgnoreCase) ||
            clean.IndexOf("BHW", StringComparison.OrdinalIgnoreCase) >= 0 ||
            clean.IndexOf("BHIWANDI", StringComparison.OrdinalIgnoreCase) >= 0)
        {
            return "LPN-BHW";
        }

        if (clean.Equals("2", StringComparison.OrdinalIgnoreCase) ||
            clean.IndexOf("NOD", StringComparison.OrdinalIgnoreCase) >= 0 ||
            clean.IndexOf("NOIDA", StringComparison.OrdinalIgnoreCase) >= 0)
        {
            return "LPN-NOD";
        }

        if (clean.StartsWith("LPN-", StringComparison.OrdinalIgnoreCase))
            return clean.ToUpper();

        return $"LPN-{clean.ToUpper()}";
    }

    private static string ExtractFacilityKey(string? facilityCode, string resolvedPrefix)
    {
        if (resolvedPrefix.StartsWith("LPN-", StringComparison.OrdinalIgnoreCase))
        {
            return resolvedPrefix.Substring(4).ToUpper();
        }
        if (!string.IsNullOrWhiteSpace(facilityCode))
        {
            return facilityCode.Trim().ToUpper();
        }
        return "BHW";
    }

    private static string NormalizeContainerType(string? containerType)
    {
        if (string.IsNullOrWhiteSpace(containerType)) return "PLT";
        var t = containerType.Trim().ToUpper();

        if (t.Contains("PALLET") || t == "PLT" || t == "STANDARD WOODEN PALLET" || t == "EURO") return "PLT";
        if (t.Contains("CARTON") || t == "CTN" || t.Contains("BOX")) return "CTN";
        if (t.Contains("TOTE") || t == "TOT") return "TOT";
        if (t.Contains("DRUM") || t == "DRM" || t.Contains("BARREL")) return "DRM";
        if (t.Contains("BAG") || t.Contains("SACK")) return "BAG";
        if (t.Contains("BIN")) return "BIN";

        return t.Length >= 3 ? t.Substring(0, 3) : "PLT";
    }

    private static string NormalizeStorageSubtype(string? storageSubtype)
    {
        if (string.IsNullOrWhiteSpace(storageSubtype)) return "FZ";
        var s = storageSubtype.Trim().ToUpper();

        if (s.Contains("FREEZER") || s.Contains("FROZEN") || s == "FZ" || s.Contains("-18")) return "FZ";
        if (s.Contains("COLD ROOM") || s.Contains("COLD_ROOM") || s == "CR" || s.Contains("2-8") || s.Contains("+2 TO +8")) return "CR";
        if (s.Contains("CHILL") || s == "CH" || s.Contains("8-15")) return "CH";
        if (s.Contains("AMBIENT") || s == "AMB" || s.Contains("DRY") || s.Contains("ROOM TEMP") || s.Contains("15-25")) return "AMB";
        if (s.Contains("HAZ") || s.Contains("HAZARDOUS") || s.Contains("CHEMICAL")) return "HAZ";
        if (s.Contains("STD") || s.Contains("STANDARD")) return "STD";

        return s.Length >= 2 ? (s.Length > 3 ? s.Substring(0, 3) : s) : "FZ";
    }
}
