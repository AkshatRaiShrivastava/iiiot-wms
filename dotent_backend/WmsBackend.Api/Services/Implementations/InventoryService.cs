using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class InventoryService : IInventoryService
{
    private readonly WmsDbContext _db;
    private readonly IHttpContextAccessor? _httpContextAccessor;

    public InventoryService(WmsDbContext db, IHttpContextAccessor? httpContextAccessor = null)
    {
        _db = db;
        _httpContextAccessor = httpContextAccessor;
    }

    private bool IsAdminCaller()
    {
        var httpContext = _httpContextAccessor?.HttpContext;
        if (httpContext == null) return false;
        if (httpContext.Request.Query.TryGetValue("includeDeleted", out var inc) && bool.TryParse(inc, out var b) && b) return true;
        var role = httpContext.Request.Headers["X-User-Role"].ToString();
        if (!string.IsNullOrEmpty(role))
        {
            var r = role.ToLower();
            return r.Contains("admin") || r.Contains("superuser") || r.Contains("manager") || r.Contains("lead") || r.Contains("officer") || r.Contains("director");
        }
        return false;
    }

    public async Task<IEnumerable<SkuItem>> GetAllSkusAsync()
    {
        var query = _db.Skus.AsNoTracking().AsQueryable();
        if (!IsAdminCaller())
        {
            query = query.Where(s => s.IsDeleted != true && s.Status != "Deleted");
        }
        return await query.ToListAsync();
    }

    public async Task<IEnumerable<FuaItem>> GetAllFuasAsync()
    {
        var query = _db.Fuas.AsNoTracking().AsQueryable();
        if (!IsAdminCaller())
        {
            query = query.Where(f => f.IsDeleted != true && f.Status != "Deleted");
        }
        return await query.ToListAsync();
    }

    public async Task<IEnumerable<LocationNode>> GetAllLocationsAsync()
    {
        return await _db.Locations.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<CycleCountVariance>> GetAllCycleVariancesAsync()
    {
        return await _db.CycleVariances.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<ItemWiseInventoryDto>> GetItemWiseInventoryAsync(string? site = null)
    {
        var skusQuery = _db.Skus.AsNoTracking().AsQueryable();
        if (!IsAdminCaller())
        {
            skusQuery = skusQuery.Where(s => s.IsDeleted != true && s.Status != "Deleted");
        }
        var skus = await skusQuery.ToListAsync();

        var fuasQuery = _db.Fuas.AsNoTracking().AsQueryable();
        if (!IsAdminCaller())
        {
            fuasQuery = fuasQuery.Where(f => f.IsDeleted != true && f.Status != "Deleted");
        }
        if (!string.IsNullOrWhiteSpace(site))
        {
            fuasQuery = fuasQuery.Where(f => f.Site == site);
        }
        var fuas = await fuasQuery.ToListAsync();

        var result = new List<ItemWiseInventoryDto>();
        var processedSkuCodes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var sku in skus)
        {
            var resolvedCode = !string.IsNullOrWhiteSpace(sku.Code)
                ? sku.Code
                : (!string.IsNullOrWhiteSpace(sku.Description) ? "SKU-" + sku.Description.Replace(" ", "-").ToUpper() : sku.Id);

            var resolvedName = !string.IsNullOrWhiteSpace(sku.Description)
                ? sku.Description
                : (!string.IsNullOrWhiteSpace(sku.Code) ? sku.Code : "SKU Item " + sku.Id);

            if (!string.IsNullOrWhiteSpace(resolvedCode))
            {
                processedSkuCodes.Add(resolvedCode);
            }
            if (!string.IsNullOrWhiteSpace(sku.Code))
            {
                processedSkuCodes.Add(sku.Code);
            }

            var skuFuas = fuas.Where(f =>
                (!string.IsNullOrWhiteSpace(f.SkuCode) && (f.SkuCode.Equals(sku.Code, StringComparison.OrdinalIgnoreCase) || f.SkuCode.Equals(resolvedCode, StringComparison.OrdinalIgnoreCase))) ||
                (!string.IsNullOrWhiteSpace(f.SkuId) && f.SkuId.Equals(sku.Id, StringComparison.OrdinalIgnoreCase)) ||
                (!string.IsNullOrWhiteSpace(f.SkuDescription) && f.SkuDescription.Equals(sku.Description, StringComparison.OrdinalIgnoreCase))
            ).ToList();

            var totalOnHand = skuFuas.Sum(f => (decimal)f.Qty);
            var available = skuFuas.Where(f => string.Equals(f.Status, "Available", StringComparison.OrdinalIgnoreCase)).Sum(f => (decimal)f.Qty);
            var qcHold = skuFuas.Where(f => string.Equals(f.Status, "QC Hold", StringComparison.OrdinalIgnoreCase)).Sum(f => (decimal)f.Qty);
            var quarantined = skuFuas.Where(f => string.Equals(f.Status, "Quarantined", StringComparison.OrdinalIgnoreCase)).Sum(f => (decimal)f.Qty);
            var reserved = skuFuas.Where(f => string.Equals(f.Status, "Reserved", StringComparison.OrdinalIgnoreCase)).Sum(f => (decimal)f.Qty);

            string status = totalOnHand == 0 ? "Out of Stock" : (available < 50 ? "Low Stock" : "In Stock");

            var lots = skuFuas.Select(f => new ItemLotSummaryDto
            {
                FuaCode = f.Code,
                Lot = f.Lot,
                Expiry = f.Expiry,
                Qty = (decimal)f.Qty,
                BinLocation = f.BinLocation,
                Zone = f.Zone,
                Site = f.Site,
                TempReading = f.TempReading,
                Status = f.Status,
                ClientName = f.ClientName
            }).ToList();

            result.Add(new ItemWiseInventoryDto
            {
                SkuId = sku.Id,
                SkuCode = resolvedCode,
                SkuName = resolvedName,
                Category = sku.Category ?? "Standard",
                Uom = !string.IsNullOrWhiteSpace(sku.Uom) ? sku.Uom : "Units",
                TotalOnHandQty = totalOnHand,
                AvailableQty = available,
                QcHoldQty = qcHold,
                QuarantinedQty = quarantined,
                ReservedQty = reserved,
                PalletCount = skuFuas.Count,
                StockStatus = status,
                Lots = lots
            });
        }

        var remainingFuaGroups = fuas.Where(f => !string.IsNullOrWhiteSpace(f.SkuCode) && !processedSkuCodes.Contains(f.SkuCode)).GroupBy(f => f.SkuCode);
        foreach (var group in remainingFuaGroups)
        {
            var first = group.First();
            var skuFuas = group.ToList();

            var totalOnHand = skuFuas.Sum(f => (decimal)f.Qty);
            var available = skuFuas.Where(f => string.Equals(f.Status, "Available", StringComparison.OrdinalIgnoreCase)).Sum(f => (decimal)f.Qty);
            var qcHold = skuFuas.Where(f => string.Equals(f.Status, "QC Hold", StringComparison.OrdinalIgnoreCase)).Sum(f => (decimal)f.Qty);
            var quarantined = skuFuas.Where(f => string.Equals(f.Status, "Quarantined", StringComparison.OrdinalIgnoreCase)).Sum(f => (decimal)f.Qty);
            var reserved = skuFuas.Where(f => string.Equals(f.Status, "Reserved", StringComparison.OrdinalIgnoreCase)).Sum(f => (decimal)f.Qty);

            string status = totalOnHand == 0 ? "Out of Stock" : (available < 50 ? "Low Stock" : "In Stock");

            var lots = skuFuas.Select(f => new ItemLotSummaryDto
            {
                FuaCode = f.Code,
                Lot = f.Lot,
                Expiry = f.Expiry,
                Qty = (decimal)f.Qty,
                BinLocation = f.BinLocation,
                Zone = f.Zone,
                Site = f.Site,
                TempReading = f.TempReading,
                Status = f.Status,
                ClientName = f.ClientName
            }).ToList();

            result.Add(new ItemWiseInventoryDto
            {
                SkuId = first.SkuId ?? first.SkuCode,
                SkuCode = first.SkuCode,
                SkuName = !string.IsNullOrWhiteSpace(first.SkuDescription) ? first.SkuDescription : first.SkuCode,
                Category = "Standard",
                Uom = "Units",
                TotalOnHandQty = totalOnHand,
                AvailableQty = available,
                QcHoldQty = qcHold,
                QuarantinedQty = quarantined,
                ReservedQty = reserved,
                PalletCount = skuFuas.Count,
                StockStatus = status,
                Lots = lots
            });
        }

        return result;
    }
}
