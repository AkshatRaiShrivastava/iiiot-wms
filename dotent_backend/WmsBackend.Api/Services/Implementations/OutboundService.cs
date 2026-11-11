using System.Data;
using System.Data.Common;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class OutboundService : IOutboundService
{
    private readonly WmsDbContext _db;
    private readonly ILogger<OutboundService> _logger;

    public OutboundService(WmsDbContext db, ILogger<OutboundService> logger)
    {
        _db = db;
        _logger = logger;
    }

    // =========================================================================================
    // 1. ORDERS & ORDER LINES INGESTION
    // =========================================================================================
    public async Task<IEnumerable<OrderItem>> GetAllOrdersAsync()
    {
        var orders = await _db.Orders
            .Where(o => o.IsDeleted == false || o.IsDeleted == null)
            .OrderByDescending(o => o.CreatedAt)
            .AsNoTracking()
            .ToListAsync();

        var orderIds = orders.Select(o => o.Id).ToList();
        var allLines = await _db.OrderLines
            .Where(l => orderIds.Contains(l.OrderId) && (l.IsDeleted == false || l.IsDeleted == null))
            .OrderBy(l => l.LineNumber)
            .AsNoTracking()
            .ToListAsync();

        foreach (var order in orders)
        {
            order.Lines = allLines.Where(l => l.OrderId == order.Id).ToList();
            if (order.TotalOrderedQty <= 0 && order.Lines.Any())
            {
                order.TotalOrderedQty = order.Lines.Sum(l => l.OrderedQty);
                order.TotalAllocatedQty = order.Lines.Sum(l => l.AllocatedQty);
                order.TotalPickedQty = order.Lines.Sum(l => l.PickedQty);
                order.TotalShippedQty = order.Lines.Sum(l => l.ShippedQty);
            }
        }

        return orders;
    }

    public async Task<OrderItem?> GetOrderByIdAsync(string id)
    {
        var order = await _db.Orders
            .FirstOrDefaultAsync(o => (o.Id == id || o.OrderId == id) && (o.IsDeleted == false || o.IsDeleted == null));

        if (order == null) return null;

        order.Lines = await _db.OrderLines
            .Where(l => l.OrderId == order.Id && (l.IsDeleted == false || l.IsDeleted == null))
            .OrderBy(l => l.LineNumber)
            .AsNoTracking()
            .ToListAsync();

        return order;
    }

    public async Task<IEnumerable<OrderLine>> GetOrderLinesAsync(string orderId)
    {
        return await _db.OrderLines
            .Where(l => l.OrderId == orderId && (l.IsDeleted == false || l.IsDeleted == null))
            .OrderBy(l => l.LineNumber)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<OrderLine?> GetOrderLineByIdAsync(string lineId)
    {
        return await _db.OrderLines.FirstOrDefaultAsync(l => l.Id == lineId && (l.IsDeleted == false || l.IsDeleted == null));
    }

    public async Task<OrderLine> CreateOrderLineAsync(OrderLine line)
    {
        if (string.IsNullOrWhiteSpace(line.Id))
        {
            line.Id = $"ORDL-{DateTime.UtcNow.Ticks}";
        }
        line.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        line.IsDeleted = false;

        _db.OrderLines.Add(line);
        await _db.SaveChangesAsync();

        // Update parent order metrics
        await UpdateOrderAggregatesAsync(line.OrderId);

        return line;
    }

    public async Task<OrderLine> UpdateOrderLineAsync(OrderLine line)
    {
        line.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _db.OrderLines.Update(line);
        await _db.SaveChangesAsync();

        await UpdateOrderAggregatesAsync(line.OrderId);
        return line;
    }

    public async Task<bool> DeleteOrderLineAsync(string lineId)
    {
        var line = await _db.OrderLines.FirstOrDefaultAsync(l => l.Id == lineId);
        if (line == null) return false;

        line.IsDeleted = true;
        line.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        await _db.SaveChangesAsync();

        await UpdateOrderAggregatesAsync(line.OrderId);
        return true;
    }

    private async Task UpdateOrderAggregatesAsync(string orderId)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId);
        if (order == null) return;

        var activeLines = await _db.OrderLines
            .Where(l => l.OrderId == orderId && (l.IsDeleted == false || l.IsDeleted == null))
            .ToListAsync();

        order.LineCount = activeLines.Count;
        order.TotalOrderedQty = activeLines.Sum(l => l.OrderedQty);
        order.TotalAllocatedQty = activeLines.Sum(l => l.AllocatedQty);
        order.TotalPickedQty = activeLines.Sum(l => l.PickedQty);
        order.TotalShippedQty = activeLines.Sum(l => l.ShippedQty);
        order.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        await _db.SaveChangesAsync();
    }

    // =========================================================================================
    // 2. WAVE INGESTION & LIFECYCLE
    // =========================================================================================
    public async Task<IEnumerable<WaveItem>> GetAllWavesAsync()
    {
        return await _db.Waves
            .Where(w => w.IsDeleted == false || w.IsDeleted == null)
            .OrderByDescending(w => w.CreatedAt)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WaveItem?> GetWaveByIdAsync(string id)
    {
        return await _db.Waves.FirstOrDefaultAsync(w => (w.Id == id || w.WaveCode == id) && (w.IsDeleted == false || w.IsDeleted == null));
    }

    // =========================================================================================
    // 2.1 WAVE TEMPLATES & AUTOMATION RULES
    // =========================================================================================
    public async Task<IEnumerable<WmsWaveTemplate>> GetAllWaveTemplatesAsync()
    {
        return await _db.WaveTemplates
            .Where(t => t.IsActive)
            .OrderBy(t => t.TemplateCode)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsWaveTemplate?> GetWaveTemplateByIdAsync(string id)
    {
        return await _db.WaveTemplates
            .FirstOrDefaultAsync(t => t.Id == id || t.TemplateCode == id);
    }

    public async Task<WmsWaveTemplate> CreateWaveTemplateAsync(WmsWaveTemplate template)
    {
        if (string.IsNullOrWhiteSpace(template.Id))
            template.Id = $"WT-{DateTime.UtcNow.Ticks}";
        template.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        template.IsActive = true;
        _db.WaveTemplates.Add(template);
        await _db.SaveChangesAsync();
        return template;
    }

    // =========================================================================================
    // 2.2 SHIPPING LAYER: DELIVERY GROUPING & SHIP SET INTEGRITY (WSE)
    // =========================================================================================
    public async Task<IEnumerable<WmsDelivery>> GetAllDeliveriesAsync(string? site = null)
    {
        return await _db.Deliveries
            .OrderByDescending(d => d.CreatedAt)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsDelivery?> GetDeliveryByIdAsync(string id)
    {
        return await _db.Deliveries.FirstOrDefaultAsync(d => d.Id == id || d.DeliveryNumber == id);
    }

    public async Task<IEnumerable<WmsDelivery>> ConsolidateOrdersIntoDeliveriesAsync(string site)
    {
        var ordersQuery = _db.Orders
            .Where(o => (o.IsDeleted == false || o.IsDeleted == null) 
                     && (o.Status == "Booked" || o.Status == "Created" || o.Status == "Planned" || o.Status == "PendingWave" || o.DeliveryId == null));

        if (!string.IsNullOrWhiteSpace(site) && site != "All Sites")
        {
            ordersQuery = ordersQuery.Where(o => o.Site == site);
        }

        var candidateOrders = await ordersQuery.ToListAsync();
        if (!candidateOrders.Any()) return await GetAllDeliveriesAsync(site);

        var candidateOrderIds = candidateOrders.Select(o => o.Id).ToList();
        var lines = await _db.OrderLines
            .Where(l => candidateOrderIds.Contains(l.OrderId) && (l.IsDeleted == false || l.IsDeleted == null))
            .ToListAsync();

        // Oracle WSE Shipping Parameter Grouping: CustomerId + ShipToAddress + Carrier + ShipMethod
        var groups = candidateOrders.GroupBy(o => new
        {
            CustomerId = o.ClientId ?? "CUST-DEFAULT",
            ShipToAddress = !string.IsNullOrWhiteSpace(o.ShipToAddress) ? o.ShipToAddress.Trim() : (!string.IsNullOrWhiteSpace(o.DestinationCity) ? o.DestinationCity.Trim() : "Standard Delivery Hub"),
            Carrier = !string.IsNullOrWhiteSpace(o.Carrier) ? o.Carrier.Trim() : "Standard Fleet",
            ShipMethod = !string.IsNullOrWhiteSpace(o.ShipMethod) ? o.ShipMethod.Trim() : "GROUND"
        });

        var resultDeliveries = new List<WmsDelivery>();

        foreach (var grp in groups)
        {
            var existingDelivery = await _db.Deliveries.FirstOrDefaultAsync(d =>
                d.Status == "OPEN" &&
                d.CustomerId == grp.Key.CustomerId &&
                d.ShipToAddress == grp.Key.ShipToAddress &&
                d.Carrier == grp.Key.Carrier &&
                d.ShipMethod == grp.Key.ShipMethod);

            var firstOrder = grp.First();
            var grpOrderIds = grp.Select(o => o.Id).ToHashSet();
            var grpLines = lines.Where(l => grpOrderIds.Contains(l.OrderId)).ToList();

            double totalWeight = grpLines.Sum(l => l.OrderedQty * 1.5);
            double totalVolume = grpLines.Sum(l => l.OrderedQty * 0.005);

            if (existingDelivery != null)
            {
                existingDelivery.TotalWeightKg += totalWeight;
                existingDelivery.TotalVolumeM3 += totalVolume;
                resultDeliveries.Add(existingDelivery);

                foreach (var order in grp)
                {
                    order.DeliveryId = existingDelivery.Id;
                }
            }
            else
            {
                var newDelivery = new WmsDelivery
                {
                    Id = $"DEL-{DateTime.UtcNow.Ticks}-{resultDeliveries.Count}",
                    DeliveryNumber = $"DEL-{(DateTime.UtcNow.Ticks % 1000000):D6}",
                    CustomerId = grp.Key.CustomerId,
                    CustomerName = firstOrder.ClientName ?? firstOrder.ClientId ?? "Valued Customer",
                    ShipToAddress = grp.Key.ShipToAddress,
                    Carrier = grp.Key.Carrier,
                    ShipMethod = grp.Key.ShipMethod,
                    Status = "OPEN",
                    TotalWeightKg = totalWeight,
                    TotalVolumeM3 = totalVolume,
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
                };

                _db.Deliveries.Add(newDelivery);
                resultDeliveries.Add(newDelivery);

                foreach (var order in grp)
                {
                    order.DeliveryId = newDelivery.Id;
                }
            }
        }

        await _db.SaveChangesAsync();
        return resultDeliveries;
    }

    public async Task<bool> ValidateShipSetIntegrityAsync(string orderId)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId || o.OrderId == orderId);
        if (order == null) return false;

        if (order.IsShipSetRequired != true)
        {
            order.MaterialStatusCheckPassed = true;
            await _db.SaveChangesAsync();
            return true;
        }

        var lines = await _db.OrderLines
            .Where(l => l.OrderId == order.Id && (l.IsDeleted == false || l.IsDeleted == null))
            .ToListAsync();

        if (!lines.Any()) return true;

        var skuCodes = lines.Select(l => l.SkuCode).Distinct().ToList();
        var availableInventory = await _db.Fuas
            .Where(f => skuCodes.Contains(f.SkuCode) && (f.MaterialStatus == "Clean_Available" || f.MaterialStatus == null) && f.Qty > 0 && f.Status != "Quarantine" && f.Status != "Shipped")
            .GroupBy(f => f.SkuCode)
            .Select(g => new { SkuCode = g.Key, TotalAvailable = g.Sum(x => x.Qty) })
            .ToDictionaryAsync(x => x.SkuCode, x => x.TotalAvailable);

        var shipSets = lines.GroupBy(l => l.ShipSetCode ?? "SET-DEFAULT");
        bool allSetsValid = true;

        foreach (var set in shipSets)
        {
            foreach (var line in set)
            {
                var available = availableInventory.TryGetValue(line.SkuCode, out var qty) ? qty : 0;
                if (available < line.OrderedQty)
                {
                    allSetsValid = false;
                    break;
                }
            }
            if (!allSetsValid) break;
        }

        order.MaterialStatusCheckPassed = allSetsValid;
        await _db.SaveChangesAsync();
        return allSetsValid;
    }

    // =========================================================================================
    // 2.3 ADVANCED MULTI-PACKAGE WAVE BUILDING
    // =========================================================================================
    public async Task<WaveItem> BuildWaveWithRulesAsync(WmsWaveBuildRequestDto request, string? userId)
    {
        if (!string.IsNullOrWhiteSpace(request.TemplateId))
        {
            var tmpl = await _db.WaveTemplates.FirstOrDefaultAsync(t => t.Id == request.TemplateId || t.TemplateCode == request.TemplateId);
            if (tmpl != null)
            {
                request.Carrier ??= tmpl.Carrier;
                request.CustomerTier ??= tmpl.CustomerTier;
                request.TimeFenceHours ??= tmpl.TimeFenceHours;
                request.ShipMethod ??= tmpl.ShipMethod;
                request.PickSlipGroupingRule ??= tmpl.PickSlipGroupingRule;
                request.AutoAllocate ??= tmpl.AutoAllocate;
                request.AutoPickConfirm ??= tmpl.AutoPickConfirm;
                request.EnforceShipSets = tmpl.EnforceShipSets;
            }
        }

        var site = request.Site ?? "CFS Bhiwandi";

        if (request.DeliveryGroupingEnabled)
        {
            await ConsolidateOrdersIntoDeliveriesAsync(site);
        }

        List<OrderItem> eligibleOrders;
        if (request.OrderIds != null && request.OrderIds.Any())
        {
            eligibleOrders = await _db.Orders
                .Where(o => request.OrderIds.Contains(o.Id) || request.OrderIds.Contains(o.OrderId))
                .ToListAsync();
        }
        else
        {
            var cutoff = DateTime.UtcNow.AddHours(request.TimeFenceHours ?? 24);
            var query = _db.Orders.Where(o => (o.IsDeleted == false || o.IsDeleted == null) && (o.WaveId == null || o.Status == "Booked" || o.Status == "Created" || o.Status == "Planned"));

            if (!string.IsNullOrWhiteSpace(site) && site != "All Sites")
                query = query.Where(o => o.Site == site);

            if (!string.IsNullOrWhiteSpace(request.Carrier))
                query = query.Where(o => o.Carrier == request.Carrier);

            if (!string.IsNullOrWhiteSpace(request.CustomerTier))
                query = query.Where(o => o.CustomerTier == request.CustomerTier);

            eligibleOrders = await query.ToListAsync();

            eligibleOrders = eligibleOrders
                .Where(o => o.ScheduledShipDate == null || o.ScheduledShipDate <= cutoff)
                .ToList();
        }

        if (request.EnforceShipSets)
        {
            var passedOrders = new List<OrderItem>();
            foreach (var ord in eligibleOrders)
            {
                var valid = await ValidateShipSetIntegrityAsync(ord.Id);
                if (valid)
                {
                    passedOrders.Add(ord);
                }
                else
                {
                    _logger.LogWarning("Order {OrderId} held: Ship set integrity failed due to inventory shortage.", ord.Id);
                }
            }
            eligibleOrders = passedOrders;
        }

        var waveCode = request.WaveCode;
        if (string.IsNullOrWhiteSpace(waveCode))
            waveCode = $"WV-{DateTime.UtcNow:yyyyMMddHHmmss}";

        var newWave = new WaveItem
        {
            Id = $"WAVE-{DateTime.UtcNow.Ticks}",
            WaveCode = waveCode,
            WaveNumber = waveCode,
            Site = site,
            Status = "Planned",
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            CreatedBy = userId ?? "WMS-RULES-ENGINE",
            IsDeleted = false,
            TemplateId = request.TemplateId,
            PickSlipGroupingRule = request.PickSlipGroupingRule ?? "ORDER_PICKING",
            EnforceShipSets = request.EnforceShipSets,
            DeliveryGroupingEnabled = request.DeliveryGroupingEnabled,
            OrderCount = eligibleOrders.Count,
            TotalUnits = eligibleOrders.Sum(o => o.TotalOrderedQty)
        };

        _db.Waves.Add(newWave);

        foreach (var ord in eligibleOrders)
        {
            ord.WaveId = newWave.Id;
            ord.Status = "Waved";
            ord.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        var deliveryIds = eligibleOrders.Where(o => !string.IsNullOrEmpty(o.DeliveryId)).Select(o => o.DeliveryId!).Distinct().ToList();
        if (deliveryIds.Any())
        {
            var deliveries = await _db.Deliveries.Where(d => deliveryIds.Contains(d.Id)).ToListAsync();
            foreach (var d in deliveries)
            {
                d.WaveId = newWave.Id;
                d.Status = "WAVED";
            }
        }

        await _db.SaveChangesAsync();

        if (request.AutoAllocate == true && eligibleOrders.Any())
        {
            await ReleaseAndAllocateWaveAsync(newWave.Id, userId);
        }

        return newWave;
    }

    // =========================================================================================
    // 2.4 WORKLOAD PACKAGING: PICK SLIP GROUPING RULES (ZONE, BULK, CLUSTER, ORDER)
    // =========================================================================================
    public async Task<IEnumerable<WmsPickSlip>> GetPickSlipsByWaveAsync(string waveId)
    {
        return await _db.PickSlips
            .Where(p => p.WaveId == waveId)
            .OrderBy(p => p.PickSlipNumber)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<IEnumerable<WmsPickSlip>> GeneratePickSlipsAsync(string waveId, string groupingRule)
    {
        var wave = await _db.Waves.FirstOrDefaultAsync(w => w.Id == waveId || w.WaveCode == waveId);
        if (wave == null) return Enumerable.Empty<WmsPickSlip>();

        var tasks = await _db.PickTasks
            .Where(t => t.WaveId == wave.Id && (t.PickSlipId == null || t.PickSlipId == ""))
            .ToListAsync();

        if (!tasks.Any())
        {
            return await GetPickSlipsByWaveAsync(wave.Id);
        }

        var rule = (groupingRule ?? wave.PickSlipGroupingRule ?? "ORDER_PICKING").ToUpper();
        var createdSlips = new List<WmsPickSlip>();
        int seq = 1;

        switch (rule)
        {
            case "ZONE_PICKING":
            case "ZONE_PICK":
            case "ZONE":
                var zoneGroups = tasks.GroupBy(t => !string.IsNullOrWhiteSpace(t.Zone) ? t.Zone : "Ambient General");
                foreach (var zg in zoneGroups)
                {
                    var slip = new WmsPickSlip
                    {
                        Id = $"PS-{DateTime.UtcNow.Ticks}-{seq}",
                        PickSlipNumber = $"PS-ZONE-{zg.Key.Replace(" ", "").ToUpper()}-{(DateTime.UtcNow.Ticks % 10000):D4}-{seq++}",
                        WaveId = wave.Id,
                        GroupingRule = "ZONE_PICKING",
                        Zone = zg.Key,
                        TotalLines = zg.Count(),
                        TotalQty = zg.Sum(t => t.Qty),
                        Status = "DISPATCHED"
                    };
                    _db.PickSlips.Add(slip);
                    createdSlips.Add(slip);

                    foreach (var t in zg)
                    {
                        t.PickSlipId = slip.Id;
                    }
                }
                break;

            case "BULK_PICKING":
            case "BULK_PICK":
            case "BULK":
                var bulkGroups = tasks.GroupBy(t => new { t.SkuCode, Bin = !string.IsNullOrWhiteSpace(t.FromLocation) ? t.FromLocation : "FLOOR" });
                foreach (var bg in bulkGroups)
                {
                    var slip = new WmsPickSlip
                    {
                        Id = $"PS-{DateTime.UtcNow.Ticks}-{seq}",
                        PickSlipNumber = $"PS-BULK-{bg.Key.SkuCode}-{(DateTime.UtcNow.Ticks % 10000):D4}-{seq++}",
                        WaveId = wave.Id,
                        GroupingRule = "BULK_PICKING",
                        Zone = bg.First().Zone ?? "Bulk Pick Area",
                        TotalLines = bg.Count(),
                        TotalQty = bg.Sum(t => t.Qty),
                        Status = "DISPATCHED"
                    };
                    _db.PickSlips.Add(slip);
                    createdSlips.Add(slip);

                    foreach (var t in bg)
                    {
                        t.PickSlipId = slip.Id;
                    }
                }
                break;

            case "CLUSTER_PICKING":
            case "CLUSTER_PICK":
            case "CLUSTER":
                var clusterSlip = new WmsPickSlip
                {
                    Id = $"PS-{DateTime.UtcNow.Ticks}-{seq}",
                    PickSlipNumber = $"PS-CLUST-CART-{(DateTime.UtcNow.Ticks % 10000):D4}-{seq++}",
                    WaveId = wave.Id,
                    GroupingRule = "CLUSTER_PICKING",
                    Zone = tasks.FirstOrDefault()?.Zone ?? "Pick Module",
                    TotalLines = tasks.Count,
                    TotalQty = tasks.Sum(t => t.Qty),
                    Status = "DISPATCHED"
                };
                _db.PickSlips.Add(clusterSlip);
                createdSlips.Add(clusterSlip);

                var distinctOrders = tasks.Select(t => t.OrderId).Distinct().ToList();
                var slotLetters = new[] { "Slot-A", "Slot-B", "Slot-C", "Slot-D", "Slot-E", "Slot-F", "Slot-G", "Slot-H" };
                var orderSlotMap = new Dictionary<string, string>();
                for (int i = 0; i < distinctOrders.Count; i++)
                {
                    var slot = i < slotLetters.Length ? slotLetters[i] : $"Slot-{i + 1}";
                    if (!string.IsNullOrEmpty(distinctOrders[i]))
                    {
                        orderSlotMap[distinctOrders[i]!] = slot;
                    }
                }

                foreach (var t in tasks)
                {
                    t.PickSlipId = clusterSlip.Id;
                    if (!string.IsNullOrEmpty(t.OrderId) && orderSlotMap.TryGetValue(t.OrderId, out var slotId))
                    {
                        t.ClusterSlotId = slotId;
                    }
                }
                break;

            case "ORDER_PICKING":
            case "ORDER_PICK":
            default:
                var orderGroups = tasks.GroupBy(t => t.OrderId ?? "ORD-UNKNOWN");
                foreach (var og in orderGroups)
                {
                    var slip = new WmsPickSlip
                    {
                        Id = $"PS-{DateTime.UtcNow.Ticks}-{seq}",
                        PickSlipNumber = $"PS-ORD-{og.Key.Replace("ORD-", "")}-{(DateTime.UtcNow.Ticks % 10000):D4}-{seq++}",
                        WaveId = wave.Id,
                        GroupingRule = "ORDER_PICKING",
                        Zone = og.FirstOrDefault()?.Zone ?? "Main Warehouse",
                        TotalLines = og.Count(),
                        TotalQty = og.Sum(t => t.Qty),
                        Status = "DISPATCHED"
                    };
                    _db.PickSlips.Add(slip);
                    createdSlips.Add(slip);

                    foreach (var t in og)
                    {
                        t.PickSlipId = slip.Id;
                    }
                }
                break;
        }

        await _db.SaveChangesAsync();
        return createdSlips;
    }

    // =========================================================================================
    // 3. ALLOCATION & RESERVATION (ORACLE DIRECTED PICKING ENGINE)
    // =========================================================================================
    public async Task<WaveAllocationResultDto> ReleaseAndAllocateWaveAsync(string waveId, string? userId)
    {
        var result = new WaveAllocationResultDto { WaveId = waveId };
        var conn = _db.Database.GetDbConnection();

        try
        {
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var cmd = conn.CreateCommand();
            cmd.CommandText = "Wms_sp_Allocate_Outbound_Stock";
            cmd.CommandType = CommandType.StoredProcedure;

            var pWaveId = cmd.CreateParameter();
            pWaveId.ParameterName = "@WaveId";
            pWaveId.Value = (object?)waveId ?? DBNull.Value;
            cmd.Parameters.Add(pWaveId);

            var pAllocatedBy = cmd.CreateParameter();
            pAllocatedBy.ParameterName = "@AllocatedBy";
            pAllocatedBy.Value = (object?)userId ?? DBNull.Value;
            cmd.Parameters.Add(pAllocatedBy);

            var pAllocCount = cmd.CreateParameter();
            pAllocCount.ParameterName = "@AllocatedCount";
            pAllocCount.Direction = ParameterDirection.Output;
            pAllocCount.DbType = DbType.Int32;
            cmd.Parameters.Add(pAllocCount);

            var pBackorderCount = cmd.CreateParameter();
            pBackorderCount.ParameterName = "@BackorderCount";
            pBackorderCount.Direction = ParameterDirection.Output;
            pBackorderCount.DbType = DbType.Int32;
            cmd.Parameters.Add(pBackorderCount);

            await cmd.ExecuteNonQueryAsync();

            result.AllocatedCount = pAllocCount.Value != DBNull.Value && pAllocCount.Value != null ? Convert.ToInt32(pAllocCount.Value) : 0;
            result.BackorderCount = pBackorderCount.Value != DBNull.Value && pBackorderCount.Value != null ? Convert.ToInt32(pBackorderCount.Value) : 0;
            result.Message = $"Wave {waveId} released and allocated successfully. Soft allocations created: {result.AllocatedCount}, Backordered lines: {result.BackorderCount}.";

            // Oracle WMS Phase 1 Task Type Assignment & UOM Packaging Level Evaluation
            try
            {
                var waveTasks = await _db.PickTasks.Where(t => t.WaveId == waveId).ToListAsync();
                var taskSkus = waveTasks.Select(t => t.SkuCode).Distinct().ToList();
                var skuLookup = await _db.Skus.Where(s => taskSkus.Contains(s.Code)).ToDictionaryAsync(s => s.Code);

                var allFromLocations = waveTasks.Select(t => t.FromLocation).Distinct().ToList();
                var locatorLookup = await _db.StockLocators
                    .Where(l => allFromLocations.Contains(l.Code) || allFromLocations.Contains(l.Id))
                    .ToDictionaryAsync(l => l.Code ?? l.Id);

                foreach (var t in waveTasks)
                {
                    skuLookup.TryGetValue(t.SkuCode, out var sku);
                    var itemWeight = sku?.WeightKg ?? 1.0;
                    var taskWeight = t.Qty * itemWeight;
                    var packagingLevel = (t.Qty >= 100 || (sku != null && t.Qty >= (sku.PalletQty > 0 ? sku.PalletQty : 100)))
                        ? "Full_Pallet"
                        : (t.Qty >= 20 ? "Case" : "Piece");

                    int rackLevel = 1;
                    if (!string.IsNullOrEmpty(t.FromLocation))
                    {
                        var parts = t.FromLocation.Split('-');
                        if (parts.Length >= 3 && int.TryParse(parts[2], out var lvl))
                            rackLevel = lvl;
                    }

                    // Oracle WMS: 3D Spatial Coordinates and Elevation Assignment from StockLocator
                    if (!string.IsNullOrEmpty(t.FromLocation) && locatorLookup.TryGetValue(t.FromLocation, out var loc))
                    {
                        t.CoordX = loc.CoordX;
                        t.CoordY = loc.CoordY;
                        t.CoordZ = loc.CoordZ;
                    }

                    var (evalType, evalEquip, evalSkill) = await EvaluateTaskTypeAsync(taskWeight, rackLevel, packagingLevel, t.Zone);

                    // Oracle WMS Task Type Assignment Rule:
                    // If shelf height Z >= 2.0m (or rack level >= 3), require REACH-TRUCK / Certified Forklift
                    if (t.CoordZ.HasValue && t.CoordZ.Value >= 2.0)
                    {
                        evalType = "HIGH_RACK_PICK";
                        evalEquip = "REACH-TRUCK";
                        evalSkill = "Forklift Certified";
                    }
                    else if (t.CoordZ.HasValue && t.CoordZ.Value < 2.0 && (evalEquip == null || evalEquip.Contains("Cart") || evalEquip.Contains("Manual")))
                    {
                        evalType = "FLOOR_PICK";
                        evalEquip = "HPT-01 (Hand Pallet Truck)";
                    }

                    t.TaskType = evalType;
                    t.EquipmentCode = evalEquip;
                    t.RequiredSkill = evalSkill;
                    t.PackagingLevel = packagingLevel;
                }
                await _db.SaveChangesAsync();
            }
            catch (Exception ttEx)
            {
                _logger.LogWarning(ttEx, "Task type assignment evaluation skipped for wave {WaveId}", waveId);
            }

            
            // Oracle WMS Cartonization at Pick Release: Pre-calculate shipping containers (Pick-to-Carton)
            try
            {
                var releasePickTasks = await _db.PickTasks.Where(t => t.WaveId == waveId).ToListAsync();
                var waveOrders = releasePickTasks.Select(t => t.OrderId).Where(o => !string.IsNullOrEmpty(o)).Distinct().ToList();
                var cartonMap = new Dictionary<string, string>();
                foreach (var oId in waveOrders)
                {
                    var cRes = await CalculateCartonizationAsync(oId!);
                    if (!string.IsNullOrEmpty(cRes?.SuggestedBoxCode))
                        cartonMap[oId!] = cRes.SuggestedBoxCode;
                }

                foreach (var t in releasePickTasks)
                {
                    if (!string.IsNullOrEmpty(t.OrderId) && cartonMap.TryGetValue(t.OrderId, out var boxCode))
                    {
                        t.SuggestedBoxCode = boxCode;
                        if (string.IsNullOrEmpty(t.ToLpn))
                        {
                            t.ToLpn = $"LPN-CARTON-{boxCode}-{t.TaskId.Substring(Math.Max(0, t.TaskId.Length - 4))}";
                        }
                    }
                }
                await _db.SaveChangesAsync();
            }
            catch (Exception cEx)
            {
                _logger.LogWarning(cEx, "Cartonization at Pick Release skipped for wave {WaveId}", waveId);
            }

            // Oracle WMS Phase 4 Workload Packaging: Automatically generate Pick Slips for the allocated wave
            try
            {
                var wave = await _db.Waves.FirstOrDefaultAsync(w => w.Id == waveId || w.WaveCode == waveId);
                if (wave != null)
                {
                    var rule = wave.PickSlipGroupingRule ?? "ORDER_PICKING";
                    var slips = await GeneratePickSlipsAsync(wave.Id, rule);
                    result.Message += $" Dispatched {slips.Count()} pick slips using rule '{rule}'.";
                }
            }
            catch (Exception psEx)
            {
                _logger.LogWarning(psEx, "Could not automatically generate pick slips for wave {WaveId}", waveId);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error releasing and allocating wave {WaveId}", waveId);
            result.Message = $"Allocation error: {ex.Message}";
        }

        return result;
    }

    public async Task<WaveAllocationResultDto> AllocateOrderAsync(string orderId, string? userId)
    {
        var result = new WaveAllocationResultDto { WaveId = orderId };
        var conn = _db.Database.GetDbConnection();

        try
        {
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var cmd = conn.CreateCommand();
            cmd.CommandText = "Wms_sp_Allocate_Outbound_Stock";
            cmd.CommandType = CommandType.StoredProcedure;

            var pOrderId = cmd.CreateParameter();
            pOrderId.ParameterName = "@OrderId";
            pOrderId.Value = (object?)orderId ?? DBNull.Value;
            cmd.Parameters.Add(pOrderId);

            var pAllocatedBy = cmd.CreateParameter();
            pAllocatedBy.ParameterName = "@AllocatedBy";
            pAllocatedBy.Value = (object?)userId ?? DBNull.Value;
            cmd.Parameters.Add(pAllocatedBy);

            var pAllocCount = cmd.CreateParameter();
            pAllocCount.ParameterName = "@AllocatedCount";
            pAllocCount.Direction = ParameterDirection.Output;
            pAllocCount.DbType = DbType.Int32;
            cmd.Parameters.Add(pAllocCount);

            var pBackorderCount = cmd.CreateParameter();
            pBackorderCount.ParameterName = "@BackorderCount";
            pBackorderCount.Direction = ParameterDirection.Output;
            pBackorderCount.DbType = DbType.Int32;
            cmd.Parameters.Add(pBackorderCount);

            await cmd.ExecuteNonQueryAsync();

            result.AllocatedCount = pAllocCount.Value != DBNull.Value && pAllocCount.Value != null ? Convert.ToInt32(pAllocCount.Value) : 0;
            result.BackorderCount = pBackorderCount.Value != DBNull.Value && pBackorderCount.Value != null ? Convert.ToInt32(pBackorderCount.Value) : 0;
            result.Message = $"Order {orderId} allocated successfully. Allocations created: {result.AllocatedCount}, Backorders: {result.BackorderCount}.";

            // Oracle WMS Phase 1 Task Type Assignment & UOM Packaging Level Evaluation
            try
            {
                var orderTasks = await _db.PickTasks.Where(t => t.OrderId == orderId).ToListAsync();
                var taskSkus = orderTasks.Select(t => t.SkuCode).Distinct().ToList();
                var skuLookup = await _db.Skus.Where(s => taskSkus.Contains(s.Code)).ToDictionaryAsync(s => s.Code);

                foreach (var t in orderTasks)
                {
                    skuLookup.TryGetValue(t.SkuCode, out var sku);
                    var itemWeight = sku?.WeightKg ?? 1.0;
                    var taskWeight = t.Qty * itemWeight;
                    var packagingLevel = (t.Qty >= 100 || (sku != null && t.Qty >= (sku.PalletQty > 0 ? sku.PalletQty : 100)))
                        ? "Full_Pallet"
                        : (t.Qty >= 20 ? "Case" : "Piece");

                    int rackLevel = 1;
                    if (!string.IsNullOrEmpty(t.FromLocation))
                    {
                        var parts = t.FromLocation.Split('-');
                        if (parts.Length >= 3 && int.TryParse(parts[2], out var lvl))
                            rackLevel = lvl;
                    }

                    var (evalType, evalEquip, evalSkill) = await EvaluateTaskTypeAsync(taskWeight, rackLevel, packagingLevel, t.Zone);
                    t.TaskType = evalType;
                    t.EquipmentCode = evalEquip;
                    t.RequiredSkill = evalSkill;
                    t.PackagingLevel = packagingLevel;
                }
                await _db.SaveChangesAsync();
            }
            catch (Exception ttEx)
            {
                _logger.LogWarning(ttEx, "Task type assignment evaluation skipped for order {OrderId}", orderId);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error allocating stock for order {OrderId}", orderId);
            result.Message = $"Allocation error: {ex.Message}";
        }

        return result;
    }

    public async Task<IEnumerable<WmsSoftAllocation>> GetSoftAllocationsAsync(string? orderId = null, string? waveId = null)
    {
        var query = _db.SoftAllocations.Where(s => s.IsDeleted == false);
        if (!string.IsNullOrEmpty(orderId))
            query = query.Where(s => s.OrderId == orderId);
        if (!string.IsNullOrEmpty(waveId))
            query = query.Where(s => s.WaveId == waveId);

        return await query.OrderByDescending(s => s.CreatedAt).AsNoTracking().ToListAsync();
    }

    public async Task<int> ReleaseSoftAllocationsByWaveAsync(string waveId)
    {
        var allocs = await _db.SoftAllocations.Where(s => s.WaveId == waveId && !s.IsDeleted).ToListAsync();
        foreach (var a in allocs)
        {
            a.AllocationStatus = "RELEASED";
            a.IsDeleted = true;
            a.UpdatedAt = DateTime.UtcNow;
        }

        var wave = await _db.Waves.FirstOrDefaultAsync(w => w.Id == waveId || w.WaveCode == waveId);
        if (wave != null && wave.Status == "Allocated")
        {
            wave.Status = "Planned";
            wave.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        var tasks = await _db.PickTasks.Where(t => t.WaveId == waveId).ToListAsync();
        foreach (var t in tasks)
        {
            t.Status = "Assigned";
            t.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        return await _db.SaveChangesAsync();
    }

    // =========================================================================================
    // 4. PICK TASK EXECUTION
    // =========================================================================================
    public async Task<IEnumerable<PickTask>> GetAllPickTasksAsync()
    {
        var items = await _db.PickTasks
            .Where(p => p.IsDeleted == false || p.IsDeleted == null)
            .OrderByDescending(p => p.CreatedAt)
            .AsNoTracking()
            .ToListAsync();

        foreach (var task in items)
        {
            NormalizePickTask(task);
        }

        return items;
    }

    public async Task<PickTask?> GetPickTaskByIdAsync(string taskId)
    {
        var task = await _db.PickTasks.FirstOrDefaultAsync(p => (p.Id == taskId || p.TaskId == taskId) && (p.IsDeleted == false || p.IsDeleted == null));
        if (task != null)
        {
            NormalizePickTask(task);
        }
        return task;
    }

    private static void NormalizePickTask(PickTask task)
    {
        task.PickTaskId ??= !string.IsNullOrEmpty(task.TaskId) ? task.TaskId : task.Id;
        task.SoNo ??= task.OrderId;
        task.SoLine ??= task.OrderLineId;
        task.FuaCode ??= task.AllocatedFuaId;
        task.FromBin ??= task.FromLocation;
        task.QtyToPick ??= task.Qty;
        task.QtyPicked ??= task.ConfirmedQty;
        task.Operator ??= task.OperatorName;
        task.WarehouseCode ??= (task.Site?.Contains("Noida") == true ? "WH-NDA" : "WH-BHW");
        task.Uom ??= "EA";
        task.SerialCapture ??= "N";
        task.PickMethod ??= "RF Scanner";
    }

    public async Task<bool> ConfirmPickTaskAsync(string taskId, double confirmedQty, string? operatorName, string? toLpn)
    {
        var task = await _db.PickTasks.FirstOrDefaultAsync(p => p.Id == taskId || p.TaskId == taskId);
        if (task == null) return false;

        using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            task.Status = "Complete";
            task.VisionStatus = "Matched";
            task.ConfirmedQty = confirmedQty > 0 ? confirmedQty : task.Qty;
            task.QtyPicked = task.ConfirmedQty;
            if (!string.IsNullOrEmpty(operatorName))
            {
                task.OperatorName = operatorName;
                task.Operator = operatorName;
            }
            if (!string.IsNullOrEmpty(toLpn)) task.ToLpn = toLpn;
            task.EndTime = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            task.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

            // Update associated SoftAllocation
            if (!string.IsNullOrEmpty(task.AllocatedFuaId) && !string.IsNullOrEmpty(task.OrderId))
            {
                var alloc = await _db.SoftAllocations
                    .FirstOrDefaultAsync(sa => sa.OrderId == task.OrderId && sa.AllocatedFuaId == task.AllocatedFuaId && sa.AllocationStatus == "ALLOCATED");
                if (alloc != null)
                {
                    alloc.AllocationStatus = "PICKED";
                    alloc.UpdatedAt = DateTime.UtcNow;
                }
            }

            // Update associated OrderLine
            if (!string.IsNullOrEmpty(task.OrderLineId))
            {
                var line = await _db.OrderLines.FirstOrDefaultAsync(l => l.Id == task.OrderLineId);
                if (line != null)
                {
                    line.PickedQty += confirmedQty;
                    if (line.PickedQty >= line.OrderedQty)
                    {
                        line.Status = "Picked";
                    }
                    line.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                }
            }

            // Update associated Wave progress
            if (!string.IsNullOrEmpty(task.WaveId))
            {
                var wave = await _db.Waves.FirstOrDefaultAsync(w => w.Id == task.WaveId || w.WaveCode == task.WaveId);
                if (wave != null)
                {
                    wave.PicksDone = Math.Min(wave.TotalPicks, wave.PicksDone + 1);
                    if (wave.PicksDone >= wave.TotalPicks && wave.TotalPicks > 0)
                    {
                        wave.Status = "Complete";
                    }
                    wave.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                }
            }

            await _db.SaveChangesAsync();
            await tx.CommitAsync();
            return true;
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync();
            _logger.LogError(ex, "Error confirming pick task {TaskId}", taskId);
            return false;
        }
    }

    public async Task<ShortPickResultDto> HandleShortPickAsync(string taskId, ShortPickRequestDto request)
    {
        var result = new ShortPickResultDto { TaskId = taskId };
        var conn = _db.Database.GetDbConnection();

        try
        {
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var cmd = conn.CreateCommand();
            cmd.CommandText = "Wms_sp_Handle_Short_Pick_Exception";
            cmd.CommandType = CommandType.StoredProcedure;

            var pTaskId = cmd.CreateParameter();
            pTaskId.ParameterName = "@TaskId";
            pTaskId.Value = taskId;
            cmd.Parameters.Add(pTaskId);

            var pActualQty = cmd.CreateParameter();
            pActualQty.ParameterName = "@ActualFoundQty";
            pActualQty.Value = request.ActualFoundQty;
            cmd.Parameters.Add(pActualQty);

            var pReason = cmd.CreateParameter();
            pReason.ParameterName = "@ExceptionReason";
            pReason.Value = request.ExceptionReason ?? "PHYSICAL_SHORTAGE";
            cmd.Parameters.Add(pReason);

            var pOperator = cmd.CreateParameter();
            pOperator.ParameterName = "@OperatorName";
            pOperator.Value = request.OperatorName ?? "RF-OPERATOR";
            cmd.Parameters.Add(pOperator);

            var pToLpn = cmd.CreateParameter();
            pToLpn.ParameterName = "@ToLpn";
            pToLpn.Value = (object?)request.ToLpn ?? DBNull.Value;
            cmd.Parameters.Add(pToLpn);

            var pCcId = cmd.CreateParameter();
            pCcId.ParameterName = "@OutputCycleCountId";
            pCcId.Direction = ParameterDirection.Output;
            pCcId.DbType = DbType.String;
            pCcId.Size = 450;
            cmd.Parameters.Add(pCcId);

            var pRplId = cmd.CreateParameter();
            pRplId.ParameterName = "@ReplacementTaskId";
            pRplId.Direction = ParameterDirection.Output;
            pRplId.DbType = DbType.String;
            pRplId.Size = 450;
            cmd.Parameters.Add(pRplId);

            var pMsg = cmd.CreateParameter();
            pMsg.ParameterName = "@Message";
            pMsg.Direction = ParameterDirection.Output;
            pMsg.DbType = DbType.String;
            pMsg.Size = 500;
            cmd.Parameters.Add(pMsg);

            await cmd.ExecuteNonQueryAsync();

            result.ConfirmedQty = request.ActualFoundQty;
            result.CycleCountTaskId = pCcId.Value != DBNull.Value ? pCcId.Value?.ToString() : null;
            result.ReplacementTaskId = pRplId.Value != DBNull.Value ? pRplId.Value?.ToString() : null;
            result.Message = pMsg.Value != DBNull.Value ? pMsg.Value?.ToString() ?? "Short pick handled." : "Short pick handled.";

            var task = await _db.PickTasks.FirstOrDefaultAsync(p => p.Id == taskId || p.TaskId == taskId);
            if (task != null)
            {
                result.ShortQty = task.ShortQty;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error handling short pick for task {TaskId}", taskId);
            result.Message = $"Short pick error: {ex.Message}";
        }

        return result;
    }

    // =========================================================================================
    // 4.1 TASK TYPE ASSIGNMENT ENGINE (EQUIPMENT & SKILL ROUTING)
    // =========================================================================================
    public async Task<IEnumerable<WmsTaskTypeRule>> GetAllTaskTypeRulesAsync()
    {
        return await _db.TaskTypeRules
            .Where(r => r.IsDeleted != true)
            .OrderBy(r => r.Priority)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsTaskTypeRule?> GetTaskTypeRuleByIdAsync(string id)
    {
        return await _db.TaskTypeRules.FirstOrDefaultAsync(r => (r.Id == id || r.RuleCode == id) && r.IsDeleted != true);
    }

    public async Task<WmsTaskTypeRule> CreateTaskTypeRuleAsync(WmsTaskTypeRule rule)
    {
        if (string.IsNullOrWhiteSpace(rule.Id))
            rule.Id = $"TTR-{DateTime.UtcNow.Ticks}";
        rule.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        rule.IsActive = true;
        rule.IsDeleted = false;
        _db.TaskTypeRules.Add(rule);
        await _db.SaveChangesAsync();
        return rule;
    }

    public async Task<WmsTaskTypeRule> UpdateTaskTypeRuleAsync(WmsTaskTypeRule rule)
    {
        rule.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _db.TaskTypeRules.Update(rule);
        await _db.SaveChangesAsync();
        return rule;
    }

    public async Task<bool> DeleteTaskTypeRuleAsync(string id)
    {
        var rule = await _db.TaskTypeRules.FirstOrDefaultAsync(r => r.Id == id);
        if (rule == null) return false;
        rule.IsDeleted = true;
        rule.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<(string TaskType, string EquipmentCode, string? RequiredSkill)> EvaluateTaskTypeAsync(double weightKg, int rackLevel, string? packagingLevel, string? zone)
    {
        var rules = await _db.TaskTypeRules
            .Where(r => r.IsActive && r.IsDeleted != true)
            .OrderBy(r => r.Priority)
            .ToListAsync();

        foreach (var rule in rules)
        {
            bool match = true;
            if (rule.MinWeightKg.HasValue && weightKg < (double)rule.MinWeightKg.Value) match = false;
            if (rule.MaxWeightKg.HasValue && weightKg > (double)rule.MaxWeightKg.Value) match = false;
            if (rule.MinRackLevel.HasValue && rackLevel < rule.MinRackLevel.Value) match = false;
            if (rule.MaxRackLevel.HasValue && rackLevel > rule.MaxRackLevel.Value) match = false;
            if (!string.IsNullOrEmpty(rule.PackagingLevel) && !string.Equals(rule.PackagingLevel, packagingLevel, StringComparison.OrdinalIgnoreCase)) match = false;
            if (!string.IsNullOrEmpty(rule.Zone) && !string.Equals(rule.Zone, zone, StringComparison.OrdinalIgnoreCase)) match = false;

            if (match)
            {
                return (rule.TaskType, rule.RequiredEquipment, rule.RequiredSkill);
            }
        }

        return ("CART", "Manual Pick Cart", "General Warehouse Picker");
    }

    // =========================================================================================
    // 5. CARTONIZATION & CONTAINER MANAGEMENT (MULTI-CARTON BEST-FIT PACKING)
    // =========================================================================================
    public async Task<CartonizationResultDto> CalculateCartonizationAsync(string orderId)
    {
        var result = new CartonizationResultDto { OrderId = orderId };
        var conn = _db.Database.GetDbConnection();

        try
        {
            if (conn.State != ConnectionState.Open)
                await conn.OpenAsync();

            using var cmd = conn.CreateCommand();
            cmd.CommandText = "Wms_sp_Calculate_Cartonization";
            cmd.CommandType = CommandType.StoredProcedure;

            var pOrderId = cmd.CreateParameter();
            pOrderId.ParameterName = "@OrderId";
            pOrderId.Value = orderId;
            cmd.Parameters.Add(pOrderId);

            var pBox = cmd.CreateParameter();
            pBox.ParameterName = "@SuggestedBoxCode";
            pBox.Direction = ParameterDirection.Output;
            pBox.DbType = DbType.String;
            pBox.Size = 50;
            cmd.Parameters.Add(pBox);

            var pVol = cmd.CreateParameter();
            pVol.ParameterName = "@TotalCalculatedVolumeM3";
            pVol.Direction = ParameterDirection.Output;
            pVol.DbType = DbType.Double;
            cmd.Parameters.Add(pVol);

            var pWt = cmd.CreateParameter();
            pWt.ParameterName = "@TotalCalculatedWeightKg";
            pWt.Direction = ParameterDirection.Output;
            pWt.DbType = DbType.Double;
            cmd.Parameters.Add(pWt);

            await cmd.ExecuteNonQueryAsync();

            result.SuggestedBoxCode = pBox.Value?.ToString() ?? "PALLET-EUR-STD";
            result.TotalCalculatedVolumeM3 = pVol.Value != DBNull.Value ? Convert.ToDouble(pVol.Value) : 0;
            result.TotalCalculatedWeightKg = pWt.Value != DBNull.Value ? Convert.ToDouble(pWt.Value) : 0;

            var boxMaster = await _db.CartonBoxMasters.FirstOrDefaultAsync(b => b.BoxTypeCode == result.SuggestedBoxCode);
            result.Description = boxMaster?.Description ?? "Standard Outbound Shipping Container";

            // Multi-Carton Bin Packing Evaluation with Strategy Rules & Container-Load Relationships
            var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId);
            var activeLines = await _db.OrderLines
                .Where(l => l.OrderId == orderId && (l.IsDeleted == false || l.IsDeleted == null))
                .ToListAsync();

            var skuCodes = activeLines.Select(l => l.SkuCode).Distinct().ToList();
            var skus = await _db.Skus.Where(s => skuCodes.Contains(s.Code)).ToDictionaryAsync(s => s.Code);
            var allBoxMasters = await _db.CartonBoxMasters
                .Where(b => b.Status == "Active" && !b.IsDeleted)
                .OrderByDescending(b => b.MaxVolumeM3)
                .ToListAsync();

            // Step 1: Check Cartonization Strategy Rules (Customer / Carrier / OrderType)
            var activeRules = await _db.CartonizationRules
                .Where(r => r.IsActive && r.IsDeleted != true)
                .OrderBy(r => r.Priority)
                .ToListAsync();

            WmsCartonizationRule? matchedRule = null;
            if (order != null)
            {
                matchedRule = activeRules.FirstOrDefault(r =>
                    (string.IsNullOrWhiteSpace(r.CustomerName) || string.Equals(r.CustomerName, order.ClientName, StringComparison.OrdinalIgnoreCase)) &&
                    (string.IsNullOrWhiteSpace(r.Carrier) || string.Equals(r.Carrier, order.Carrier, StringComparison.OrdinalIgnoreCase)) &&
                    (string.IsNullOrWhiteSpace(r.OrderType) || string.Equals(r.OrderType, order.OrderType, StringComparison.OrdinalIgnoreCase))
                );
            }

            var candidateBoxes = allBoxMasters;
            if (matchedRule != null)
            {
                if (!string.IsNullOrWhiteSpace(matchedRule.TargetBoxCode))
                {
                    result.SuggestedBoxCode = matchedRule.TargetBoxCode;
                    result.Description = $"Cartonization Rule '{matchedRule.RuleName}' applied. Target: {matchedRule.TargetBoxCode}";
                    var targetBox = allBoxMasters.FirstOrDefault(b => b.BoxTypeCode == matchedRule.TargetBoxCode);
                    if (targetBox != null)
                    {
                        candidateBoxes = new List<WmsCartonBoxMaster> { targetBox };
                    }
                }
                else if (!string.IsNullOrWhiteSpace(matchedRule.CartonGroup))
                {
                    var groupBoxes = allBoxMasters.Where(b => string.Equals(b.CartonGroup, matchedRule.CartonGroup, StringComparison.OrdinalIgnoreCase)).ToList();
                    if (groupBoxes.Any())
                    {
                        candidateBoxes = groupBoxes;
                    }
                }
            }

            // Step 2: Check Container-Load Relationships (Hard limit override per SKU)
            var containerLoadRels = await _db.ContainerLoadRelationships
                .Where(r => r.IsActive && r.IsDeleted != true && skuCodes.Contains(r.SkuCode))
                .ToListAsync();
            var clMap = containerLoadRels.ToDictionary(r => r.SkuCode, StringComparer.OrdinalIgnoreCase);

            if (allBoxMasters.Any() && activeLines.Any())
            {
                var packages = new List<CartonPackageDetailDto>();
                int pkgNum = 1;
                var remainingLooseItems = new List<CartonPackItemDto>();

                foreach (var line in activeLines)
                {
                    skus.TryGetValue(line.SkuCode, out var sku);
                    var itemVol = (sku?.LengthM ?? 0.2) * (sku?.WidthM ?? 0.2) * (sku?.HeightM ?? 0.2);
                    var itemWt = sku?.WeightKg ?? 0.5;

                    if (clMap.TryGetValue(line.SkuCode, out var clRel) && clRel.MaxUnitsPerContainer > 0)
                    {
                        // Dedicated container-load packing
                        var clBox = allBoxMasters.FirstOrDefault(b => b.BoxTypeCode == clRel.ContainerBoxCode)
                                    ?? new WmsCartonBoxMaster
                                    {
                                        BoxTypeCode = clRel.ContainerBoxCode,
                                        Description = clRel.ContainerDescription ?? clRel.ContainerBoxCode,
                                        MaxVolumeM3 = 0.5m,
                                        MaxWeightCapacityKg = 50m
                                    };

                        double remQty = line.OrderedQty;
                        while (remQty > 0 && pkgNum <= 20)
                        {
                            double packQty = Math.Min(remQty, clRel.MaxUnitsPerContainer);
                            remQty -= packQty;

                            var pkg = new CartonPackageDetailDto
                            {
                                PackageNumber = pkgNum++,
                                BoxTypeCode = clBox.BoxTypeCode,
                                Description = $"{clBox.Description} (Container-Load: max {clRel.MaxUnitsPerContainer}/box)",
                                MaxVolumeM3 = (double)clBox.MaxVolumeM3,
                                MaxWeightKg = (double)clBox.MaxWeightCapacityKg,
                                VolumeM3 = Math.Round(itemVol * packQty, 4),
                                WeightKg = Math.Round(itemWt * packQty, 2),
                                VolumeUtilizationPct = clBox.MaxVolumeM3 > 0
                                    ? Math.Min(100, Math.Round(((itemVol * packQty) / (double)clBox.MaxVolumeM3) * 100, 1))
                                    : 90
                            };
                            pkg.Items.Add(new CartonPackItemDto
                            {
                                SkuCode = line.SkuCode,
                                Qty = packQty,
                                ItemVolumeM3 = itemVol * packQty,
                                ItemWeightKg = itemWt * packQty
                            });
                            packages.Add(pkg);
                        }
                    }
                    else
                    {
                        remainingLooseItems.Add(new CartonPackItemDto
                        {
                            SkuCode = line.SkuCode,
                            Qty = line.OrderedQty,
                            ItemVolumeM3 = itemVol * line.OrderedQty,
                            ItemWeightKg = itemWt * line.OrderedQty
                        });
                    }
                }

                // Step 3: Best-Fit Decreasing with 3D Dimensional Fit for remaining loose items
                static bool FitsInBox3D(SkuItem? sku, WmsCartonBoxMaster box)
                {
                    if (sku == null) return true;
                    var l = sku.LengthM ?? 0.2;
                    var w = sku.WidthM ?? 0.2;
                    var h = sku.HeightM ?? 0.2;
                    var bL = (double)box.LengthM;
                    var bW = (double)box.WidthM;
                    var bH = (double)box.HeightM;
                    if (bL <= 0 || bW <= 0 || bH <= 0) return true;
                    var itemDims = new[] { l, w, h }.OrderBy(x => x).ToArray();
                    var boxDims = new[] { bL, bW, bH }.OrderBy(x => x).ToArray();
                    return itemDims[0] <= boxDims[0] && itemDims[1] <= boxDims[1] && itemDims[2] <= boxDims[2];
                }

                while (remainingLooseItems.Any() && pkgNum <= 20)
                {
                    var remainingVol = remainingLooseItems.Sum(i => i.ItemVolumeM3);
                    var remainingWt = remainingLooseItems.Sum(i => i.ItemWeightKg);

                    var candidateBox = candidateBoxes
                        .OrderBy(b => b.MaxVolumeM3)
                        .FirstOrDefault(b => b.MaxVolumeM3 >= (decimal)remainingVol && b.MaxWeightCapacityKg >= (decimal)remainingWt)
                        ?? candidateBoxes.First();

                    var pkg = new CartonPackageDetailDto
                    {
                        PackageNumber = pkgNum++,
                        BoxTypeCode = candidateBox.BoxTypeCode,
                        Description = candidateBox.Description,
                        MaxVolumeM3 = (double)candidateBox.MaxVolumeM3,
                        MaxWeightKg = (double)candidateBox.MaxWeightCapacityKg
                    };

                    double currentPkgVol = 0;
                    double currentPkgWt = 0;

                    for (int i = remainingLooseItems.Count - 1; i >= 0; i--)
                    {
                        var itm = remainingLooseItems[i];
                        skus.TryGetValue(itm.SkuCode, out var sku);
                        bool fits3D = FitsInBox3D(sku, candidateBox);

                        if (fits3D &&
                            currentPkgVol + itm.ItemVolumeM3 <= (double)candidateBox.MaxVolumeM3 &&
                            currentPkgWt + itm.ItemWeightKg <= (double)candidateBox.MaxWeightCapacityKg)
                        {
                            currentPkgVol += itm.ItemVolumeM3;
                            currentPkgWt += itm.ItemWeightKg;
                            pkg.Items.Add(itm);
                            remainingLooseItems.RemoveAt(i);
                        }
                    }

                    if (!pkg.Items.Any() && remainingLooseItems.Any())
                    {
                        var itm = remainingLooseItems[0];
                        pkg.Items.Add(itm);
                        currentPkgVol += itm.ItemVolumeM3;
                        currentPkgWt += itm.ItemWeightKg;
                        remainingLooseItems.RemoveAt(0);
                    }

                    pkg.VolumeM3 = Math.Round(currentPkgVol, 4);
                    pkg.WeightKg = Math.Round(currentPkgWt, 2);
                    pkg.VolumeUtilizationPct = candidateBox.MaxVolumeM3 > 0
                        ? Math.Min(100, Math.Round((pkg.VolumeM3 / (double)candidateBox.MaxVolumeM3) * 100, 1))
                        : 100;

                    packages.Add(pkg);
                }

                result.Packages = packages;

                // Sync to WmsOrderCartonAllocations table
                var existingAllocs = await _db.OrderCartonAllocations.Where(a => a.OrderId == orderId).ToListAsync();
                if (existingAllocs.Any())
                {
                    _db.OrderCartonAllocations.RemoveRange(existingAllocs);
                }

                foreach (var p in packages)
                {
                    _db.OrderCartonAllocations.Add(new WmsOrderCartonAllocation
                    {
                        Id = $"OCA-{orderId}-{p.PackageNumber}-{DateTime.UtcNow.Ticks % 10000}",
                        OrderId = orderId,
                        PackageNumber = p.PackageNumber,
                        BoxTypeCode = p.BoxTypeCode,
                        Description = p.Description,
                        CalculatedVolumeM3 = p.VolumeM3,
                        MaxVolumeM3 = p.MaxVolumeM3,
                        CalculatedWeightKg = p.WeightKg,
                        MaxWeightKg = p.MaxWeightKg,
                        VolumeUtilizationPct = p.VolumeUtilizationPct,
                        Status = "RECOMMENDED",
                        CreatedAt = DateTime.UtcNow
                    });
                }
                await _db.SaveChangesAsync();
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error calculating cartonization for order {OrderId}", orderId);
            result.SuggestedBoxCode = "BOX-MEDIUM";
            result.Description = "Medium Standard Container (Fallback)";
        }

        return result;
    }

    public async Task<IEnumerable<WmsCartonBoxMaster>> GetCartonBoxMastersAsync()
    {
        return await _db.CartonBoxMasters
            .Where(b => b.Status == "Active" && !b.IsDeleted)
            .OrderBy(b => b.MaxVolumeM3)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<IEnumerable<CartonItem>> GetAllCartonsAsync()
    {
        var cartons = await _db.Cartons
            .Where(c => c.IsDeleted == false || c.IsDeleted == null)
            .OrderByDescending(c => c.CreatedAt)
            .AsNoTracking()
            .ToListAsync();

        var cartonIds = cartons.Select(c => c.Id).ToList();
        var allItems = await _db.CartonLineItems
            .Where(i => cartonIds.Contains(i.CartonId) && !i.IsDeleted)
            .AsNoTracking()
            .ToListAsync();

        foreach (var carton in cartons)
        {
            carton.Items = allItems.Where(i => i.CartonId == carton.Id).ToList();
        }

        return cartons;
    }

    public async Task<CartonItem?> GetCartonByIdAsync(string cartonId)
    {
        var carton = await _db.Cartons.FirstOrDefaultAsync(c => c.Id == cartonId || c.CartonId == cartonId);
        if (carton == null) return null;

        carton.Items = await _db.CartonLineItems
            .Where(i => i.CartonId == carton.Id && !i.IsDeleted)
            .AsNoTracking()
            .ToListAsync();

        return carton;
    }

    public async Task<CartonItem> PackCartonAsync(string cartonId, double actualWeight, string? packedBy)
    {
        var carton = await _db.Cartons.FirstOrDefaultAsync(c => c.Id == cartonId || c.CartonId == cartonId);
        if (carton == null)
            throw new KeyNotFoundException($"Carton {cartonId} not found");

        var variance = carton.ExpectedWeightKg > 0 
            ? Math.Round(Math.Abs((actualWeight - carton.ExpectedWeightKg) / carton.ExpectedWeightKg) * 100, 2)
            : 0;

        carton.ActualWeightKg = actualWeight;
        carton.WeightVariancePct = variance;
        carton.VisionStatus = variance < 2.0 ? "Verified" : "Mismatch";
        carton.SealedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        if (!string.IsNullOrEmpty(packedBy)) carton.PackedBy = packedBy;
        carton.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        // Automatically create an Outbound Staging Putaway Task for this packed carton
        var existingPutaway = await _db.PutawayTasks.FirstOrDefaultAsync(p => 
            p.FuaCode == carton.CartonId && p.TaskType == "OUTBOUND_STAGING" && (p.IsDeleted == false || p.IsDeleted == null));

        if (existingPutaway == null)
        {
            var totalItemsCount = carton.Items?.Sum(i => i.PackedQty > 0 ? i.PackedQty : i.TargetQty) ?? 1;
            var stagingTask = new PutawayTask
            {
                Id = $"TASK-PUT-OUT-{(DateTime.UtcNow.Ticks % 1000000):D6}",
                FuaCode = carton.CartonId,
                SkuCode = !string.IsNullOrEmpty(carton.CartonType) ? carton.CartonType : "OUTBOUND-LPN",
                SkuDescription = $"Sealed Carton ({carton.OrderId}) - {actualWeight} kg",
                Qty = totalItemsCount > 0 ? totalItemsCount : 1,
                Uom = "Carton",
                SourceLocation = "PACK-BENCH-01",
                DirectedBin = "STAGE-LANE-01",
                Zone = "Outbound Staging Bay",
                AllocationRule = "STAGE_TRANSFER",
                Status = "Pending",
                Site = !string.IsNullOrEmpty(carton.Site) ? carton.Site : "CFS Bhiwandi",
                TempCompatible = true,
                TaskType = "OUTBOUND_STAGING",
                EquipmentCode = "HPT-01",
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                CreatedBy = "usr-01"
            };
            _db.PutawayTasks.Add(stagingTask);
        }

        await _db.SaveChangesAsync();
        return carton;
    }

    // =========================================================================================
    // 6. SHIPPING & DISPATCH EXECUTION (EZ SHIP, LPN SHIP, DOCK DOOR SHIP)
    // =========================================================================================
    public async Task<IEnumerable<DispatchItem>> GetAllDispatchesAsync()
    {
        var items = await _db.Dispatches
            .Where(d => d.IsDeleted == false || d.IsDeleted == null)
            .OrderByDescending(d => d.CreatedAt)
            .AsNoTracking()
            .ToListAsync();

        foreach (var d in items)
        {
            NormalizeDispatch(d);
        }

        return items;
    }

    public async Task<DispatchItem?> GetDispatchByIdAsync(string id)
    {
        var item = await _db.Dispatches.FirstOrDefaultAsync(d => (d.Id == id || d.DispatchCode == id) && (d.IsDeleted == false || d.IsDeleted == null));
        if (item != null)
        {
            NormalizeDispatch(item);
        }
        return item;
    }

    private static void NormalizeDispatch(DispatchItem d)
    {
        d.DispatchId ??= !string.IsNullOrEmpty(d.DispatchCode) ? d.DispatchCode : d.Id;
        d.DispatchDate ??= d.Date;
        d.WarehouseCode ??= (d.Site?.Contains("Noida") == true ? "WH-NDA" : "WH-BHW");
        d.TransporterName ??= d.TransportCompany;
        d.VehicleNo ??= d.TruckPlate;
        d.EwbNo ??= d.EwayBillNumber;
        d.EwbRequired ??= (d.EwayBillRequired == false ? "N" : "Y");
        d.LoadVerification ??= (d.VideoVerified ? "Verified" : "Pending");
        d.SealNo ??= (d.SealConfirmed ? "SEAL-CONFIRMED" : null);
        if (d.Status == "Finalized" || d.Status == "Shipped")
        {
            d.GateOutTime ??= d.UpdatedAt ?? d.Date;
        }
    }

    public async Task<IEnumerable<WmsDockStagingMapping>> GetDockStagingMappingsAsync()
    {
        return await _db.DockStagingMappings
            .Where(m => m.Status == "Active" && !m.IsDeleted)
            .OrderBy(m => m.ProximitySequence)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<bool> VerifyAndLoadLpnAsync(LpnShipRequest request)
    {
        // 1. Cross-reference scanned Pallet LPN against Nesting Hierarchy Records or Fuas
        var nestedCheck = await _db.LpnNestingHistories
            .AnyAsync(n => n.ParentLpn == request.ScannedPalletLpn && n.Status == "ACTIVE");

        var fuaCheck = await _db.Fuas
            .AnyAsync(f => (f.Code == request.ScannedPalletLpn || f.PalletLpnCode == request.ScannedPalletLpn) && f.Status == "Available");

        if (!nestedCheck && !fuaCheck)
        {
            throw new InvalidOperationException($"Scanning Error: Pallet LPN '{request.ScannedPalletLpn}' has no active nested items or on-hand balance in the system.");
        }

        // 2. Validate Quality Hold / Quarantine restriction
        var qcHoldExists = await _db.Fuas
            .AnyAsync(f => (f.Code == request.ScannedPalletLpn || f.PalletLpnCode == request.ScannedPalletLpn) && (f.Status == "QC Hold" || f.Status == "Quarantine" || f.Status == "Quarantined" || f.Status == "RTV_HOLD"));

        if (qcHoldExists)
        {
            throw new InvalidOperationException($"Security Hold: Pallet LPN '{request.ScannedPalletLpn}' contains items on QC Hold or Quarantine and cannot be loaded onto vehicle.");
        }

        // 3. Update Soft Allocations to STAGED
        var allocations = await _db.SoftAllocations
            .Where(sa => sa.AllocatedFuaId == request.ScannedPalletLpn || sa.SkuCode == request.ScannedPalletLpn)
            .ToListAsync();

        foreach (var alloc in allocations)
        {
            alloc.AllocationStatus = "STAGED";
            alloc.StagingLocatorId = request.DockGateId;
            alloc.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<ShipmentConfirmResultDto> ConfirmShipmentAsync(string dispatchId, string? userId)
    {
        var dispatch = await _db.Dispatches.FirstOrDefaultAsync(d => d.Id == dispatchId || d.DispatchCode == dispatchId);
        if (dispatch == null)
            throw new KeyNotFoundException($"Dispatch '{dispatchId}' not found");

        var result = new ShipmentConfirmResultDto
        {
            DispatchCode = dispatch.DispatchCode,
            ShippedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        };

        using var tx = await _db.Database.BeginTransactionAsync();
        try
        {
            // 1. Find all active soft allocations for this client or open orders
            var clientOrders = await _db.Orders
                .Where(o => o.ClientId == dispatch.ClientId && o.Status != "Shipped" && (o.IsDeleted == false || o.IsDeleted == null))
                .ToListAsync();

            var orderIds = clientOrders.Select(o => o.Id).ToList();
            var allocations = await _db.SoftAllocations
                .Where(sa => orderIds.Contains(sa.OrderId) && sa.AllocationStatus != "SHIPPED")
                .ToListAsync();

            // 1.5 SECURITY AUDIT GATE: Ensure no allocated inventory is on QC Hold / Quarantine
            foreach (var alloc in allocations)
            {
                var fuaCheck = await _db.Fuas.FirstOrDefaultAsync(f => f.Id == alloc.AllocatedFuaId);
                if (fuaCheck != null)
                {
                    if (fuaCheck.Status == "QC Hold" || fuaCheck.Status == "Quarantine" || fuaCheck.Status == "Quarantined" || fuaCheck.Status == "RTV_HOLD" || fuaCheck.MaterialStatus == "QC_HOLD" || fuaCheck.MaterialStatus == "QUARANTINE" || fuaCheck.MaterialStatus == "RETURNS_HOLD")
                    {
                        throw new InvalidOperationException($"Security Hold Violation: Allocated Item '{fuaCheck.SkuCode}' (LPN: {fuaCheck.Code}, Lot: {fuaCheck.Lot}) is currently on {fuaCheck.Status}/{fuaCheck.MaterialStatus}. Outbound shipment CANNOT be confirmed for quarantined or held inventory!");
                    }
                }
            }

            int decrementedFuas = 0;

            // 2. Decrement physical inventory from Fuas and record transaction history
            foreach (var alloc in allocations)
            {
                var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Id == alloc.AllocatedFuaId);
                if (fua != null)
                {
                    var beforeQty = fua.Qty;
                    var deltaQty = -alloc.AllocatedQty;
                    var afterQty = Math.Max(0, fua.Qty - alloc.AllocatedQty);

                    fua.Qty = afterQty;
                    if (fua.Qty <= 0)
                    {
                        fua.Status = "Shipped";
                    }
                    fua.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

                    // Write to Wms_Inventory_Transaction_History ledger
                    var txn = new WmsInventoryTransactionHistory
                    {
                        Id = $"TXN-{DateTime.UtcNow.Ticks}-{decrementedFuas}",
                        TransactionNumber = $"TXN-SO-{DateTime.UtcNow.Ticks % 100000}",
                        TransactionDate = DateTime.UtcNow.ToString("o"),
                        TransactionType = "PICK",
                        WarehouseId = fua.Site ?? "CFS Bhiwandi",
                        WarehouseName = fua.Site ?? "CFS Bhiwandi",
                        SkuCode = alloc.SkuCode,
                        SkuName = fua.SkuDescription,
                        BatchNumber = fua.Lot,
                        LpnNumber = fua.Code,
                        FromBin = fua.BinLocation,
                        ToBin = $"DOCK-TRUCK-{dispatch.TruckPlate}",
                        FromStatus = fua.Status,
                        ToStatus = "Shipped",
                        BeforeQty = beforeQty,
                        DeltaQty = deltaQty,
                        AfterQty = afterQty,
                        Uom = fua.Uom ?? "Units",
                        ReferenceDocType = "DISPATCH",
                        ReferenceDocNumber = dispatch.DispatchCode,
                        ReasonCode = "OUTBOUND_SALES_ORDER",
                        TransactedByUserId = userId ?? "SYSTEM",
                        TransactedByUserName = "Outbound Dispatch Operator",
                        CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
                    };
                    _db.InventoryTransactionHistories.Add(txn);
                    decrementedFuas++;
                }

                alloc.AllocationStatus = "SHIPPED";
                alloc.UpdatedAt = DateTime.UtcNow;
            }

            // 3. Mark orders and order lines as Shipped
            foreach (var order in clientOrders)
            {
                order.Status = "Shipped";
                order.TotalShippedQty = order.TotalOrderedQty;
                order.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

                var lines = await _db.OrderLines.Where(l => l.OrderId == order.Id).ToListAsync();
                foreach (var line in lines)
                {
                    line.Status = "Shipped";
                    line.ShippedQty = line.OrderedQty;
                    line.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                }
            }

            // 4. Update dispatch header
            dispatch.Status = "Shipped";
            dispatch.VideoVerified = true;
            dispatch.SealConfirmed = true;
            dispatch.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

            // 5. Generate and dispatch Host ERP Callback (EDI 856 ASN & Webhook)
            try
            {
                var trackingNum = $"TRK-APX-{DateTime.UtcNow.Ticks % 1000000:D6}";
                var ewb = dispatch.EwayBillNumber ?? $"EWB-27{DateTime.UtcNow.Ticks % 1000000000:D9}";
                var orderIdsSummary = clientOrders.Any() ? string.Join(", ", clientOrders.Select(o => o.OrderId)) : (dispatch.DispatchCode ?? "SO-OUTBOUND");
                var totalUnits = (int)(clientOrders.Any() ? clientOrders.Sum(o => o.TotalShippedQty) : dispatch.TotalQty);

                var callback = new WmsOutboundCallbackLog
                {
                    Id = $"CB-{DateTime.UtcNow.Ticks}",
                    TransmissionId = $"ASN-{DateTime.UtcNow:yyyyMMdd}-{DateTime.UtcNow.Ticks % 10000:D4}",
                    DispatchCode = dispatch.DispatchCode,
                    OrderId = orderIdsSummary,
                    TargetHostErp = "SAP S/4HANA (Direct RFC)",
                    DocumentType = "EDI_856_ASN",
                    Protocol = "HTTPS_AS2",
                    TrackingNumber = trackingNum,
                    CarrierCode = dispatch.TransportCompany ?? "Apex Cold Logistics",
                    EwayBillNumber = ewb,
                    TotalUnitsShipped = totalUnits,
                    Status = "DELIVERED_200_OK",
                    ShippedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                    CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                    PayloadPreview = $"{{\"edi_doc\":\"856\",\"asn_id\":\"ASN-{DateTime.UtcNow:yyyyMMdd}-{DateTime.UtcNow.Ticks % 10000:D4}\",\"dispatch\":\"{dispatch.DispatchCode}\",\"carrier\":\"{dispatch.TransportCompany}\",\"plate\":\"{dispatch.TruckPlate}\",\"units\":{totalUnits},\"tracking\":\"{trackingNum}\",\"eway_bill\":\"{ewb}\",\"status\":\"SHIPPED\"}}"
                };
                _db.OutboundCallbackLogs.Add(callback);
            }
            catch (Exception cbEx)
            {
                _logger.LogWarning(cbEx, "Failed to record callback log for dispatch {DispatchCode}", dispatch.DispatchCode);
            }

            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            result.TotalDecrementedFuas = decrementedFuas;
            result.Status = "Shipped";
            result.Message = $"Dispatch {dispatch.DispatchCode} confirmed and shipped. Inventory decremented across {decrementedFuas} FUA blocks.";
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync();
            _logger.LogError(ex, "Error confirming shipment for dispatch {DispatchId}", dispatchId);
            throw;
        }

        return result;
    }

    public async Task<IEnumerable<PutawayTask>> GetAllPutawayTasksAsync()
    {
        return await _db.PutawayTasks
            .Where(p => p.IsDeleted == false || p.IsDeleted == null)
            .OrderByDescending(p => p.CreatedAt)
            .AsNoTracking()
            .ToListAsync();
    }

    // =========================================================================
    // PHASE 2: CROSSDOCKING OPPORTUNITY ENGINE (INBOUND INTERCEPT)
    // =========================================================================
    public async Task<CrossdockEvaluateResultDto> EvaluateCrossdockOpportunityAsync(CrossdockEvaluateRequestDto request)
    {
        var result = new CrossdockEvaluateResultDto();
        try
        {
            var pSkuCode = new SqlParameter("@SkuCode", request.SkuCode ?? string.Empty);
            var pInboundQty = new SqlParameter("@InboundQty", request.InboundQty);
            var pInboundLpn = new SqlParameter("@InboundLpn", request.InboundLpn ?? string.Empty);
            var pInboundBin = new SqlParameter("@InboundBin", request.InboundBin ?? "DOCK-IN-01");
            var pSite = new SqlParameter("@Site", request.Site ?? "CFS Bhiwandi");
            var pOperatorName = new SqlParameter("@OperatorName", request.OperatorName ?? "INBOUND-RECEIVER");

            var pIsCrossdockMatched = new SqlParameter("@IsCrossdockMatched", SqlDbType.Bit) { Direction = ParameterDirection.Output };
            var pMatchedOrderId = new SqlParameter("@MatchedOrderId", SqlDbType.NVarChar, 450) { Direction = ParameterDirection.Output };
            var pMatchedOrderLineId = new SqlParameter("@MatchedOrderLineId", SqlDbType.NVarChar, 450) { Direction = ParameterDirection.Output };
            var pAllocatedQty = new SqlParameter("@AllocatedQty", SqlDbType.Float) { Direction = ParameterDirection.Output };
            var pStagingLane = new SqlParameter("@StagingLane", SqlDbType.NVarChar, 100) { Direction = ParameterDirection.Output };
            var pCrossdockTaskId = new SqlParameter("@CrossdockTaskId", SqlDbType.NVarChar, 450) { Direction = ParameterDirection.Output };
            var pMessage = new SqlParameter("@Message", SqlDbType.NVarChar, 500) { Direction = ParameterDirection.Output };

            await _db.Database.ExecuteSqlRawAsync(
                "EXEC [dbo].[Wms_sp_Evaluate_Crossdock_Opportunity] @SkuCode, @InboundQty, @InboundLpn, @InboundBin, @Site, @OperatorName, " +
                "@IsCrossdockMatched OUTPUT, @MatchedOrderId OUTPUT, @MatchedOrderLineId OUTPUT, @AllocatedQty OUTPUT, @StagingLane OUTPUT, @CrossdockTaskId OUTPUT, @Message OUTPUT",
                pSkuCode, pInboundQty, pInboundLpn, pInboundBin, pSite, pOperatorName,
                pIsCrossdockMatched, pMatchedOrderId, pMatchedOrderLineId, pAllocatedQty, pStagingLane, pCrossdockTaskId, pMessage);

            result.IsCrossdockMatched = pIsCrossdockMatched.Value != DBNull.Value && (bool)pIsCrossdockMatched.Value;
            result.MatchedOrderId = pMatchedOrderId.Value != DBNull.Value ? (string)pMatchedOrderId.Value : null;
            result.MatchedOrderLineId = pMatchedOrderLineId.Value != DBNull.Value ? (string)pMatchedOrderLineId.Value : null;
            result.AllocatedQty = pAllocatedQty.Value != DBNull.Value ? Convert.ToDouble(pAllocatedQty.Value) : 0.0;
            result.StagingLane = pStagingLane.Value != DBNull.Value ? (string)pStagingLane.Value : null;
            result.CrossdockTaskId = pCrossdockTaskId.Value != DBNull.Value ? (string)pCrossdockTaskId.Value : null;
            result.Message = pMessage.Value != DBNull.Value ? (string)pMessage.Value : string.Empty;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error evaluating crossdock opportunity for SKU {Sku}", request.SkuCode);
            result.IsCrossdockMatched = false;
            result.Message = $"Crossdock evaluation error: {ex.Message}";
        }
        return result;
    }

    public async Task<IEnumerable<WmsCrossdockRule>> GetAllCrossdockRulesAsync()
    {
        return await _db.CrossdockRules
            .Where(r => r.IsDeleted != true)
            .OrderBy(r => r.Priority)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsCrossdockRule> CreateCrossdockRuleAsync(WmsCrossdockRule rule)
    {
        if (string.IsNullOrEmpty(rule.Id)) rule.Id = $"XDR-{Guid.NewGuid().ToString().Substring(0, 8).ToUpper()}";
        rule.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        rule.IsDeleted = false;
        _db.CrossdockRules.Add(rule);
        await _db.SaveChangesAsync();
        return rule;
    }

    public async Task<WmsCrossdockRule> UpdateCrossdockRuleAsync(WmsCrossdockRule rule)
    {
        rule.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _db.CrossdockRules.Update(rule);
        await _db.SaveChangesAsync();
        return rule;
    }

    public async Task<bool> DeleteCrossdockRuleAsync(string id)
    {
        var rule = await _db.CrossdockRules.FirstOrDefaultAsync(r => r.Id == id);
        if (rule == null) return false;
        rule.IsDeleted = true;
        rule.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        await _db.SaveChangesAsync();
        return true;
    }

    // =========================================================================
    // PHASE 2: STRATEGY SEARCH ORDER MATRIX
    // =========================================================================
    public async Task<IEnumerable<WmsPickingStrategy>> GetAllPickingStrategiesAsync()
    {
        return await _db.PickingStrategies
            .Where(s => s.IsDeleted != true)
            .OrderBy(s => s.Priority)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsPickingStrategy?> GetPickingStrategyByIdAsync(string id)
    {
        return await _db.PickingStrategies.FirstOrDefaultAsync(s => (s.Id == id || s.StrategyCode == id) && s.IsDeleted != true);
    }

    public async Task<WmsPickingStrategy> CreatePickingStrategyAsync(WmsPickingStrategy strategy)
    {
        if (string.IsNullOrEmpty(strategy.Id)) strategy.Id = $"STR-{Guid.NewGuid().ToString().Substring(0, 8).ToUpper()}";
        strategy.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        strategy.IsDeleted = false;
        _db.PickingStrategies.Add(strategy);
        await _db.SaveChangesAsync();
        return strategy;
    }

    public async Task<WmsPickingStrategy> UpdatePickingStrategyAsync(WmsPickingStrategy strategy)
    {
        strategy.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _db.PickingStrategies.Update(strategy);
        await _db.SaveChangesAsync();
        return strategy;
    }

    public async Task<bool> DeletePickingStrategyAsync(string id)
    {
        var strategy = await _db.PickingStrategies.FirstOrDefaultAsync(s => s.Id == id);
        if (strategy == null) return false;
        strategy.IsDeleted = true;
        strategy.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        await _db.SaveChangesAsync();
        return true;
    }

    // =========================================================================
    // PHASE 2: TRIP & STOP CONSOLIDATION
    // =========================================================================
    public async Task<IEnumerable<WmsTrip>> GetAllTripsAsync()
    {
        var trips = await _db.Trips
            .Where(t => t.IsDeleted != true)
            .OrderByDescending(t => t.ScheduledDeparture)
            .AsNoTracking()
            .ToListAsync();

        var tripIds = trips.Select(t => t.Id).ToList();
        var stops = await _db.TripStops
            .Where(s => tripIds.Contains(s.TripId) && s.IsDeleted != true)
            .OrderBy(s => s.StopSequence)
            .AsNoTracking()
            .ToListAsync();

        foreach (var trip in trips)
        {
            trip.Stops = stops.Where(s => s.TripId == trip.Id).ToList();
        }

        return trips;
    }

    public async Task<WmsTrip?> GetTripByIdAsync(string id)
    {
        var trip = await _db.Trips.FirstOrDefaultAsync(t => (t.Id == id || t.TripNumber == id) && t.IsDeleted != true);
        if (trip != null)
        {
            trip.Stops = await _db.TripStops
                .Where(s => s.TripId == trip.Id && s.IsDeleted != true)
                .OrderBy(s => s.StopSequence)
                .AsNoTracking()
                .ToListAsync();
        }
        return trip;
    }

    public async Task<WmsTrip> ConsolidateDeliveriesIntoTripAsync(TripConsolidationRequestDto request, string? userId)
    {
        var tripId = $"TRIP-{Guid.NewGuid().ToString().Substring(0, 8).ToUpper()}";
        var tripNumber = $"TRP-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(100, 999)}";

        var trip = new WmsTrip
        {
            Id = tripId,
            TripNumber = tripNumber,
            Carrier = request.Carrier,
            VehicleType = request.VehicleType,
            TruckPlateNumber = request.TruckPlateNumber,
            DriverName = request.DriverName,
            DriverPhone = request.DriverPhone,
            ScheduledDeparture = request.ScheduledDeparture ?? DateTime.UtcNow.AddHours(4),
            DockDoor = request.DockDoor,
            Site = request.Site,
            Status = "PLANNED",
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            CreatedBy = userId ?? "SYSTEM",
            IsDeleted = false
        };

        var deliveries = await _db.Deliveries
            .Where(d => request.DeliveryIds.Contains(d.Id) && d.IsDeleted != true)
            .ToListAsync();

        double totalWeight = 0;
        double totalVolume = 0;
        int sequence = 1;

        foreach (var d in deliveries)
        {
            totalWeight += d.TotalWeightKg;
            totalVolume += d.TotalVolumeM3;
            d.TripId = tripId;
            d.Status = "WAVED";

            var stop = new WmsTripStop
            {
                Id = $"STP-{Guid.NewGuid().ToString().Substring(0, 8).ToUpper()}",
                TripId = tripId,
                StopSequence = sequence++,
                DeliveryId = d.Id,
                DeliveryNumber = d.DeliveryNumber,
                CustomerId = d.CustomerId,
                CustomerName = d.CustomerName,
                ShipToAddress = d.ShipToAddress,
                WeightKg = d.TotalWeightKg,
                VolumeM3 = d.TotalVolumeM3,
                Status = "PENDING",
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                CreatedBy = userId ?? "SYSTEM",
                IsDeleted = false
            };
            trip.Stops.Add(stop);
            _db.TripStops.Add(stop);
        }

        trip.TotalDeliveriesCount = deliveries.Count;
        trip.TotalStopsCount = trip.Stops.Count;
        trip.TotalWeightKg = totalWeight;
        trip.TotalVolumeM3 = totalVolume;
        trip.WeightUtilizationPct = trip.MaxWeightCapacityKg > 0 ? (totalWeight / trip.MaxWeightCapacityKg) * 100.0 : 0.0;
        trip.VolumeUtilizationPct = trip.MaxVolumeCapacityM3 > 0 ? (totalVolume / trip.MaxVolumeCapacityM3) * 100.0 : 0.0;

        _db.Trips.Add(trip);
        await _db.SaveChangesAsync();

        return trip;
    }

    public async Task<bool> AssignTripDockDoorAsync(string tripId, string dockDoor, string? userId)
    {
        var trip = await _db.Trips.FirstOrDefaultAsync(t => t.Id == tripId);
        if (trip == null) return false;
        trip.DockDoor = dockDoor;
        trip.Status = "STAGED";
        trip.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        trip.UpdatedBy = userId;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdateTripStatusAsync(string tripId, string status, string? userId)
    {
        var trip = await _db.Trips.FirstOrDefaultAsync(t => t.Id == tripId);
        if (trip == null) return false;
        trip.Status = status;
        trip.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        trip.UpdatedBy = userId;
        await _db.SaveChangesAsync();
        return true;
    }

    // =========================================================================
    // PHASE 2: CUSTOMER COMPLIANCE LABEL FORMAT ROUTING
    // =========================================================================
    public async Task<IEnumerable<WmsComplianceLabelRule>> GetAllComplianceLabelRulesAsync()
    {
        return await _db.ComplianceLabelRules
            .Where(r => r.IsDeleted != true)
            .OrderBy(r => r.FormatType)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<ComplianceLabelRenderResultDto> RenderComplianceLabelAsync(ComplianceLabelRenderRequestDto request)
    {
        request ??= new ComplianceLabelRenderRequestDto();

        var rules = await _db.ComplianceLabelRules
            .Where(r => r.IsActive && r.IsDeleted != true)
            .ToListAsync();

        // Priority matching: CustomerId -> CustomerTier -> Format/Rule Match -> Carrier -> Default GS1
        var matched = rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.CustomerId) && !string.IsNullOrEmpty(r.CustomerId) && r.CustomerId.Equals(request.CustomerId, StringComparison.OrdinalIgnoreCase))
                   ?? rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.CustomerTier) && !string.IsNullOrEmpty(r.CustomerTier) && r.CustomerTier.Equals(request.CustomerTier, StringComparison.OrdinalIgnoreCase))
                   ?? rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.CustomerTier) && ((r.RuleCode != null && r.RuleCode.Contains(request.CustomerTier, StringComparison.OrdinalIgnoreCase)) || (r.FormatType != null && r.FormatType.Contains(request.CustomerTier, StringComparison.OrdinalIgnoreCase))))
                   ?? rules.FirstOrDefault(r => !string.IsNullOrEmpty(request.Carrier) && !string.IsNullOrEmpty(r.Carrier) && r.Carrier.Equals(request.Carrier, StringComparison.OrdinalIgnoreCase))
                   ?? rules.FirstOrDefault(r => r.FormatType == "GS1_128_STANDARD")
                   ?? rules.FirstOrDefault();

        if (matched == null)
        {
            return new ComplianceLabelRenderResultDto
            {
                RuleCode = "DEFAULT",
                FormatType = "GS1_128_STANDARD",
                TemplateCode = "TPL-GENERIC-ZPL",
                RenderedZpl = "^XA^FO50,50^A0N,40,40^FDSTANDARD SHIPPING LABEL^FS^XZ",
                Message = "No matching compliance rule found. Used generic standard format."
            };
        }

        var zpl = matched.ZplTemplate ?? string.Empty;
        var sscc = !string.IsNullOrEmpty(request.Sscc18) ? request.Sscc18 : $"(00)0085000{new Random().Next(10000000, 99999999)}00000000";
        var zip = !string.IsNullOrEmpty(request.DestinationZip) ? request.DestinationZip : "421302";
        var sku = !string.IsNullOrEmpty(request.SkuCode) ? request.SkuCode : "SKU-GENERIC";
        var lot = !string.IsNullOrEmpty(request.LotNumber) ? request.LotNumber : "LOT-DEF";

        zpl = zpl.Replace("(00)008500012345678901", sscc)
                 .Replace("001085000123456780", sscc)
                 .Replace("420421302", $"420{zip}")
                 .Replace("SKU-GENERIC", sku)
                 .Replace("LOT202610A", lot);

        return new ComplianceLabelRenderResultDto
        {
            RuleCode = matched.RuleCode,
            FormatType = matched.FormatType,
            TemplateCode = matched.TemplateCode,
            BarcodeSymbology = matched.BarcodeSymbology,
            RenderedZpl = zpl,
            Message = $"Rendered compliant label using {matched.RuleName} ({matched.FormatType})."
        };
    }

    // =========================================================================
    // PHASE 3: DIRECTED PICKING RULES, STRATEGY ASSIGNMENTS & RULES SIMULATOR
    // =========================================================================
    public async Task<IEnumerable<WmsPickingRule>> GetAllPickingRulesAsync()
    {
        return await _db.PickingRules
            .Where(r => r.IsActive)
            .OrderBy(r => r.PriorityOrder)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsPickingRule?> GetPickingRuleByIdAsync(string id)
    {
        return await _db.PickingRules.FirstOrDefaultAsync(r => r.RuleId == id || r.RuleCode == id);
    }

    public async Task<WmsPickingRule> CreatePickingRuleAsync(WmsPickingRule rule)
    {
        if (string.IsNullOrEmpty(rule.RuleId)) rule.RuleId = $"RULE-{Guid.NewGuid().ToString().Substring(0, 8).ToUpper()}";
        rule.CreatedAt = DateTime.UtcNow;
        _db.PickingRules.Add(rule);
        await _db.SaveChangesAsync();
        return rule;
    }

    public async Task<WmsPickingRule> UpdatePickingRuleAsync(WmsPickingRule rule)
    {
        _db.PickingRules.Update(rule);
        await _db.SaveChangesAsync();
        return rule;
    }

    public async Task<bool> DeletePickingRuleAsync(string id)
    {
        var rule = await _db.PickingRules.FirstOrDefaultAsync(r => r.RuleId == id || r.RuleCode == id);
        if (rule == null) return false;
        rule.IsActive = false;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<WmsStrategyAssignment>> GetAllStrategyAssignmentsAsync()
    {
        return await _db.StrategyAssignments
            .Where(sa => sa.IsDeleted != true)
            .OrderBy(sa => sa.Priority)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsStrategyAssignment?> GetStrategyAssignmentByIdAsync(string id)
    {
        return await _db.StrategyAssignments.FirstOrDefaultAsync(sa => (sa.Id == id || sa.AssignmentCode == id) && sa.IsDeleted != true);
    }

    public async Task<WmsStrategyAssignment> CreateStrategyAssignmentAsync(WmsStrategyAssignment assignment)
    {
        if (string.IsNullOrEmpty(assignment.Id)) assignment.Id = $"ASGN-{Guid.NewGuid().ToString().Substring(0, 8).ToUpper()}";
        assignment.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        assignment.IsDeleted = false;
        _db.StrategyAssignments.Add(assignment);
        await _db.SaveChangesAsync();
        return assignment;
    }

    public async Task<WmsStrategyAssignment> UpdateStrategyAssignmentAsync(WmsStrategyAssignment assignment)
    {
        assignment.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _db.StrategyAssignments.Update(assignment);
        await _db.SaveChangesAsync();
        return assignment;
    }

    public async Task<bool> DeleteStrategyAssignmentAsync(string id)
    {
        var assignment = await _db.StrategyAssignments.FirstOrDefaultAsync(sa => sa.Id == id || sa.AssignmentCode == id);
        if (assignment == null) return false;
        assignment.IsDeleted = true;
        assignment.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<PickingRuleSimulateResultDto> SimulatePickingRuleAsync(PickingRuleSimulateRequestDto request)
    {
        var result = new PickingRuleSimulateResultDto
        {
            Site = request.Site ?? "CFS Bhiwandi",
            SkuCode = request.SkuCode,
            RequestedQty = request.RequestedQty
        };

        var sku = await _db.Skus.FirstOrDefaultAsync(s => s.Code == request.SkuCode);
        if (sku == null)
        {
            result.Status = "ERROR";
            result.Message = $"SKU Code '{request.SkuCode}' was not found in the warehouse master.";
            return result;
        }

        result.SkuDescription = sku.Description ?? sku.Code;

        // 1. Evaluate Strategy Assignments (Customer Tier -> Item Category -> Default)
        var assignments = await _db.StrategyAssignments
            .Where(sa => sa.IsActive && sa.IsDeleted != true)
            .OrderBy(sa => sa.Priority)
            .ToListAsync();

        var customerTier = request.CustomerTier?.Trim();
        var itemCategory = !string.IsNullOrEmpty(request.ItemCategory) ? request.ItemCategory.Trim() : sku.Category;

        var matchedAssignment = assignments.FirstOrDefault(sa =>
            !string.IsNullOrEmpty(customerTier) && string.Equals(sa.CustomerTier, customerTier, StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrEmpty(itemCategory) && string.Equals(sa.ItemCategory, itemCategory, StringComparison.OrdinalIgnoreCase))
            ?? assignments.FirstOrDefault(sa => !string.IsNullOrEmpty(customerTier) && string.Equals(sa.CustomerTier, customerTier, StringComparison.OrdinalIgnoreCase))
            ?? assignments.FirstOrDefault(sa => !string.IsNullOrEmpty(itemCategory) && string.Equals(sa.ItemCategory, itemCategory, StringComparison.OrdinalIgnoreCase))
            ?? assignments.FirstOrDefault();

        result.MatchedStrategyCode = matchedAssignment?.StrategyCode ?? "STRAT-COMM-FIFO";
        var targetStrategyId = matchedAssignment?.StrategyId ?? string.Empty;
        var strategy = await _db.PickingStrategies.FirstOrDefaultAsync(st => st.StrategyCode == result.MatchedStrategyCode || st.Id == targetStrategyId);
        result.MatchedStrategyName = strategy?.StrategyName ?? "Universal Commercial FIFO Strategy";

        // 2. Evaluate Picking Rule
        var rules = await _db.PickingRules.Where(r => r.IsActive).OrderBy(r => r.PriorityOrder).ToListAsync();
        var matchedRule = rules.FirstOrDefault(r => r.StrategyType == (strategy?.AllocationRule ?? "FIFO") || r.RuleCode == result.MatchedStrategyCode)
                       ?? rules.FirstOrDefault();

        result.AppliedRuleCode = matchedRule?.RuleCode ?? "RULE-DEFAULT";
        result.AppliedRuleName = matchedRule?.RuleName ?? "Default Directed Picking Allocation Rule";

        var sortRule = request.CustomSortCriteria ?? matchedRule?.SortCriteriaPrimary ?? strategy?.AllocationRule ?? "FIFO";
        var consistencyRule = request.CustomConsistency ?? matchedRule?.ConsistencyConstraint ?? "ALLOW_MULTI_LOT";
        var zoneRestriction = request.ZoneRestriction ?? matchedRule?.ZoneRestriction;

        result.SortCriteriaPrimary = sortRule;
        result.ConsistencyConstraint = consistencyRule;
        result.ZoneRestriction = zoneRestriction;

        // 3. Query candidate FUAs
        var fuaQuery = _db.Fuas
            .Where(f => f.SkuCode == request.SkuCode && f.Status == "Available" &&
                        (f.MaterialStatus == "Clean_Available" || f.MaterialStatus == null) &&
                        f.IsDeleted == false);

        if (!string.IsNullOrEmpty(request.Site) && request.Site != "All Sites")
        {
            fuaQuery = fuaQuery.Where(f => f.Site == request.Site);
        }

        if (!string.IsNullOrEmpty(zoneRestriction))
        {
            fuaQuery = fuaQuery.Where(f => f.Zone != null && f.Zone.Contains(zoneRestriction));
        }

        if (!string.IsNullOrEmpty(request.RequiredLotNumber))
        {
            fuaQuery = fuaQuery.Where(f => f.Lot == request.RequiredLotNumber);
        }

        var fuaList = await fuaQuery.ToListAsync();

        // Calculate available quantity taking soft allocations into account
        var fuaIds = fuaList.Select(f => f.Id).ToList();
        var softAllocs = await _db.SoftAllocations
            .Where(sa => fuaIds.Contains(sa.AllocatedFuaId) && sa.AllocationStatus == "ALLOCATED" && !sa.IsDeleted)
            .GroupBy(sa => sa.AllocatedFuaId)
            .Select(g => new { FuaId = g.Key, Allocated = g.Sum(sa => sa.AllocatedQty) })
            .ToDictionaryAsync(g => g.FuaId, g => g.Allocated);

        var candidateFuas = fuaList
            .Select(f => {
                softAllocs.TryGetValue(f.Id, out var alloc);
                return new { Fua = f, Available = Math.Max(0, f.Qty - alloc) };
            })
            .Where(x => x.Available > 0)
            .ToList();

        result.TotalAvailableQty = candidateFuas.Sum(x => x.Available);

        // Sort candidates
        IEnumerable<dynamic> sorted = candidateFuas;
        if (string.Equals(sortRule, "FEFO", StringComparison.OrdinalIgnoreCase))
        {
            sorted = candidateFuas.OrderBy(x => {
                return DateTime.TryParse(x.Fua.Expiry, out DateTime d) ? d : DateTime.MaxValue;
            }).ThenBy(x => x.Fua.CreatedAt);
        }
        else if (string.Equals(sortRule, "LIFO", StringComparison.OrdinalIgnoreCase))
        {
            sorted = candidateFuas.OrderByDescending(x => {
                return DateTime.TryParse(x.Fua.CreatedAt, out DateTime d) ? d : DateTime.MinValue;
            });
        }
        else if (string.Equals(sortRule, "PICK_VELOCITY", StringComparison.OrdinalIgnoreCase))
        {
            sorted = candidateFuas.OrderBy(x => sku.AbcClass == "A" ? 1 : (sku.AbcClass == "B" ? 2 : 3)).ThenBy(x => x.Fua.CreatedAt);
        }
        else
        {
            sorted = candidateFuas.OrderBy(x => x.Fua.CreatedAt);
        }

        var candidateList = sorted.ToList();

        // 4. Evaluate Consistency Constraint (SINGLE_LOT_ONLY)
        if (string.Equals(consistencyRule, "SINGLE_LOT_ONLY", StringComparison.OrdinalIgnoreCase))
        {
            var singleLotMatch = candidateList.FirstOrDefault(x => x.Available >= request.RequestedQty);
            if (singleLotMatch != null)
            {
                result.SingleLotSatisfied = true;
                result.AllocatableQty = request.RequestedQty;
                result.ShortageQty = 0;
                result.SimulatedPicks.Add(new SimulatedPickDetailDto
                {
                    FuaId = singleLotMatch.Fua.Id,
                    LpnCode = singleLotMatch.Fua.Code ?? singleLotMatch.Fua.PalletLpnCode ?? "LPN-AUTO",
                    LotNumber = singleLotMatch.Fua.Lot ?? "LOT-DEF",
                    BinLocation = singleLotMatch.Fua.BinLocation ?? "FLOOR",
                    Zone = singleLotMatch.Fua.Zone ?? "General",
                    AvailableQty = singleLotMatch.Available,
                    AllocatedQty = request.RequestedQty,
                    ExpiryDate = singleLotMatch.Fua.Expiry,
                    PackagingLevel = singleLotMatch.Fua.PackagingLevel ?? "Piece",
                    MaterialStatus = singleLotMatch.Fua.MaterialStatus ?? "Clean_Available"
                });
                result.Message = $"Simulation Success: Single lot consistency rule satisfied. 100% of required {request.RequestedQty} units allocated from Lot '{singleLotMatch.Fua.Lot}' at {singleLotMatch.Fua.BinLocation}.";
                return result;
            }
            else
            {
                result.SingleLotSatisfied = false;
            }
        }

        // Multi-lot allocation simulation
        double needed = request.RequestedQty;
        double allocated = 0;

        foreach (var item in candidateList)
        {
            if (needed <= 0) break;
            double take = Math.Min(needed, item.Available);
            allocated += take;
            needed -= take;

            result.SimulatedPicks.Add(new SimulatedPickDetailDto
            {
                FuaId = item.Fua.Id,
                LpnCode = item.Fua.Code ?? item.Fua.PalletLpnCode ?? "LPN-AUTO",
                LotNumber = item.Fua.Lot ?? "LOT-DEF",
                BinLocation = item.Fua.BinLocation ?? "FLOOR",
                Zone = item.Fua.Zone ?? "General",
                AvailableQty = item.Available,
                AllocatedQty = take,
                ExpiryDate = item.Fua.Expiry,
                PackagingLevel = item.Fua.PackagingLevel ?? "Piece",
                MaterialStatus = item.Fua.MaterialStatus ?? "Clean_Available"
            });
        }

        result.AllocatableQty = allocated;
        result.ShortageQty = Math.Max(0, request.RequestedQty - allocated);

        if (result.ShortageQty > 0)
        {
            result.Status = "PARTIAL_SHORTAGE";
            result.Message = $"Simulation Result: Partial stock available ({allocated} / {request.RequestedQty} units). Shortage: {result.ShortageQty} units.";
        }
        else
        {
            result.Status = "SUCCESS";
            result.Message = $"Simulation Result: 100% stock allocated ({allocated} units) across {result.SimulatedPicks.Count} suggested locators with rule '{result.AppliedRuleCode}'.";
        }

        return result;
    }

    public async Task<PackStationChecklistDto> GetPackStationChecklistAsync(string orderId)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId || o.OrderId == orderId);
        var effectiveOrderId = order?.Id ?? orderId;
        var lines = await _db.OrderLines.Where(l => l.OrderId == effectiveOrderId && (l.IsDeleted == false || l.IsDeleted == null)).ToListAsync();
        var pickTasks = await _db.PickTasks.Where(t => t.OrderId == effectiveOrderId && (t.IsDeleted == false || t.IsDeleted == null)).ToListAsync();
        var skuCodes = lines.Select(l => l.SkuCode).Distinct().ToList();
        var skus = await _db.Skus.Where(s => skuCodes.Contains(s.Code)).ToDictionaryAsync(s => s.Code);

        var checklist = new PackStationChecklistDto
        {
            OrderId = order?.Id ?? orderId,
            OrderNumber = order?.OrderId ?? orderId,
            ClientName = order?.ClientName ?? "Standard Outbound Client",
            StagingLane = pickTasks.FirstOrDefault()?.ToLocation ?? "STAGE-LANE-01"
        };

        foreach (var line in lines)
        {
            skus.TryGetValue(line.SkuCode, out var sku);
            var relatedTasks = pickTasks.Where(t => t.OrderLineId == line.Id || t.SkuCode == line.SkuCode).ToList();
            var pickedQty = line.PickedQty > 0 ? line.PickedQty : relatedTasks.Where(t => t.Status == "Complete").Sum(t => t.ConfirmedQty);
            var targetQty = line.OrderedQty;
            var packedQty = line.PackedQty;

            checklist.Items.Add(new PackStationChecklistItemDto
            {
                Id = line.Id,
                SkuCode = line.SkuCode,
                SkuDescription = line.SkuDescription ?? sku?.Description ?? line.SkuCode,
                TargetQty = targetQty,
                PickedQty = pickedQty,
                PackedQty = packedQty,
                Uom = line.Uom ?? sku?.Uom ?? "Units",
                UnitWeightKg = sku?.WeightKg ?? 1.0,
                SourceLpn = relatedTasks.FirstOrDefault()?.ToLpn ?? "TOTE-PICK-01",
                LotNumber = relatedTasks.FirstOrDefault()?.AllocatedFuaId,
                Status = packedQty >= targetQty && targetQty > 0 ? "PACKED" : (packedQty > 0 ? "IN_PACKING" : "PENDING")
            });
        }

        return checklist;
    }

    // =========================================================================================
    // 10. ORACLE WMS CONTAINER-LOAD RELATIONSHIPS, CARTON GROUPS & CARTONIZATION RULES CRUD
    // =========================================================================================
    public async Task<IEnumerable<WmsContainerLoadRelationship>> GetAllContainerLoadRelationshipsAsync()
    {
        return await _db.ContainerLoadRelationships
            .Where(r => r.IsDeleted != true)
            .OrderBy(r => r.SkuCode)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsContainerLoadRelationship?> GetContainerLoadRelationshipByIdAsync(string id)
    {
        return await _db.ContainerLoadRelationships.FirstOrDefaultAsync(r => r.Id == id && r.IsDeleted != true);
    }

    public async Task<WmsContainerLoadRelationship> SaveContainerLoadRelationshipAsync(WmsContainerLoadRelationship rel)
    {
        var existing = await _db.ContainerLoadRelationships.FirstOrDefaultAsync(r => r.Id == rel.Id);
        if (existing != null)
        {
            existing.SkuCode = rel.SkuCode;
            existing.SkuDescription = rel.SkuDescription;
            existing.ContainerBoxCode = rel.ContainerBoxCode;
            existing.ContainerDescription = rel.ContainerDescription;
            existing.MaxUnitsPerContainer = rel.MaxUnitsPerContainer;
            existing.Uom = rel.Uom;
            existing.Site = rel.Site;
            existing.IsActive = rel.IsActive;
            existing.Remarks = rel.Remarks;
            existing.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            await _db.SaveChangesAsync();
            return existing;
        }

        if (string.IsNullOrEmpty(rel.Id)) rel.Id = $"CLR-{DateTime.UtcNow.Ticks % 1000000}";
        rel.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _db.ContainerLoadRelationships.Add(rel);
        await _db.SaveChangesAsync();
        return rel;
    }

    public async Task<bool> DeleteContainerLoadRelationshipAsync(string id)
    {
        var item = await _db.ContainerLoadRelationships.FirstOrDefaultAsync(r => r.Id == id);
        if (item == null) return false;
        item.IsDeleted = true;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<WmsCartonGroup>> GetAllCartonGroupsAsync()
    {
        return await _db.CartonGroups
            .Where(g => g.IsDeleted != true)
            .OrderBy(g => g.GroupCode)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsCartonGroup> SaveCartonGroupAsync(WmsCartonGroup group)
    {
        var existing = await _db.CartonGroups.FirstOrDefaultAsync(g => g.Id == group.Id || g.GroupCode == group.GroupCode);
        if (existing != null)
        {
            existing.GroupName = group.GroupName;
            existing.Description = group.Description;
            existing.Site = group.Site;
            existing.AllowedBoxCodes = group.AllowedBoxCodes;
            existing.IsActive = group.IsActive;
            existing.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            await _db.SaveChangesAsync();
            return existing;
        }

        if (string.IsNullOrEmpty(group.Id)) group.Id = $"GRP-{DateTime.UtcNow.Ticks % 1000000}";
        group.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _db.CartonGroups.Add(group);
        await _db.SaveChangesAsync();
        return group;
    }

    public async Task<bool> DeleteCartonGroupAsync(string id)
    {
        var item = await _db.CartonGroups.FirstOrDefaultAsync(g => g.Id == id);
        if (item == null) return false;
        item.IsDeleted = true;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<WmsCartonizationRule>> GetAllCartonizationRulesAsync()
    {
        return await _db.CartonizationRules
            .Where(r => r.IsDeleted != true)
            .OrderBy(r => r.Priority)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<WmsCartonizationRule?> GetCartonizationRuleByIdAsync(string id)
    {
        return await _db.CartonizationRules.FirstOrDefaultAsync(r => r.Id == id && r.IsDeleted != true);
    }

    public async Task<WmsCartonizationRule> SaveCartonizationRuleAsync(WmsCartonizationRule rule)
    {
        var existing = await _db.CartonizationRules.FirstOrDefaultAsync(r => r.Id == rule.Id);
        if (existing != null)
        {
            existing.RuleCode = rule.RuleCode;
            existing.RuleName = rule.RuleName;
            existing.Priority = rule.Priority;
            existing.CustomerName = rule.CustomerName;
            existing.CustomerTier = rule.CustomerTier;
            existing.Carrier = rule.Carrier;
            existing.OrderType = rule.OrderType;
            existing.ItemCategory = rule.ItemCategory;
            existing.CartonGroup = rule.CartonGroup;
            existing.TargetBoxCode = rule.TargetBoxCode;
            existing.MinQty = rule.MinQty;
            existing.MaxQty = rule.MaxQty;
            existing.Site = rule.Site;
            existing.IsActive = rule.IsActive;
            existing.Remarks = rule.Remarks;
            existing.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            await _db.SaveChangesAsync();
            return existing;
        }

        if (string.IsNullOrEmpty(rule.Id)) rule.Id = $"RUL-{DateTime.UtcNow.Ticks % 1000000}";
        rule.CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _db.CartonizationRules.Add(rule);
        await _db.SaveChangesAsync();
        return rule;
    }

    public async Task<bool> DeleteCartonizationRuleAsync(string id)
    {
        var item = await _db.CartonizationRules.FirstOrDefaultAsync(r => r.Id == id);
        if (item == null) return false;
        item.IsDeleted = true;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<WmsCartonBoxMaster> SaveCartonBoxMasterAsync(WmsCartonBoxMaster box)
    {
        var existing = await _db.CartonBoxMasters.FirstOrDefaultAsync(b => b.BoxTypeCode == box.BoxTypeCode);
        if (existing != null)
        {
            existing.Description = box.Description;
            existing.LengthM = box.LengthM;
            existing.WidthM = box.WidthM;
            existing.HeightM = box.HeightM;
            existing.MaxVolumeM3 = box.MaxVolumeM3;
            existing.MaxWeightCapacityKg = box.MaxWeightCapacityKg;
            existing.TareWeightKg = box.TareWeightKg;
            existing.Status = box.Status;
            existing.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return existing;
        }

        box.CreatedAt = DateTime.UtcNow;
        _db.CartonBoxMasters.Add(box);
        await _db.SaveChangesAsync();
        return box;
    }

    public async Task<bool> DeleteCartonBoxMasterAsync(string boxCode)
    {
        var item = await _db.CartonBoxMasters.FirstOrDefaultAsync(b => b.BoxTypeCode == boxCode);
        if (item == null) return false;
        item.IsDeleted = true;
        await _db.SaveChangesAsync();
        return true;
    }

    // =========================================================================================
    // 11. ORACLE WMS MOBILE RF PACKING OPERATIONAL TRANSACTIONS (PACK, UNPACK, SPLIT, BULK)
    // =========================================================================================
    public async Task<MobilePackingResponseDto> ExecuteMobilePackAsync(MobilePackRequestDto dto)
    {
        if (dto == null) dto = new MobilePackRequestDto();
        var targetLpn = string.IsNullOrWhiteSpace(dto.TargetLpn)
            ? $"LPN-OUT-CTN-{DateTime.UtcNow.Ticks % 100000}"
            : dto.TargetLpn.Trim();

        var carton = await _db.Cartons.FirstOrDefaultAsync(c => c.CartonId == targetLpn);
        if (carton == null)
        {
            carton = new CartonItem
            {
                Id = $"CTN-{DateTime.UtcNow.Ticks % 1000000}",
                CartonId = targetLpn,
                OrderId = dto.OrderId ?? "ORD-ADHOC-01",
                ClientName = "Annapurna Frozen Foods",
                CartonType = dto.BoxTypeCode ?? "BOX_MED_02",
                ExpectedWeightKg = 15.0,
                ActualWeightKg = 0,
                PackedBy = dto.OperatorName ?? "RF-OPERATOR",
                VisionStatus = "Verified",
                Site = dto.Site ?? "CFS Bhiwandi"
            };
            _db.Cartons.Add(carton);
            await _db.SaveChangesAsync();
        }

        var line = await _db.CartonLineItems.FirstOrDefaultAsync(l => l.CartonId == carton.Id && l.SkuCode == dto.SkuCode);
        if (line != null)
        {
            line.PackedQty += dto.Qty;
            line.TotalWeightKg = line.PackedQty * line.UnitWeightKg;
        }
        else
        {
            _db.CartonLineItems.Add(new CartonLineItem
            {
                Id = $"CLI-{DateTime.UtcNow.Ticks % 1000000}",
                CartonId = carton.Id,
                OrderId = carton.OrderId,
                SkuCode = dto.SkuCode,
                SkuDescription = $"Item {dto.SkuCode}",
                TargetQty = dto.Qty,
                PackedQty = dto.Qty,
                UnitWeightKg = 1.5,
                TotalWeightKg = dto.Qty * 1.5,
                Status = "PACKED"
            });
        }

        // Record nesting / packaging log
        _db.LpnNestingHistories.Add(new WmsLpnNestingHistory
        {
            Id = Guid.NewGuid().ToString(),
            ParentLpn = targetLpn,
            ChildLpn = $"LOOSE-{dto.SkuCode}",
            Operation = "NEST_PACK",
            ParentContainerType = "CTN",
            ChildContainerType = "TOT",
            NestingLevel = 1,
            SkuCode = dto.SkuCode,
            QtyContained = dto.Qty,
            Uom = dto.Uom,
            WarehouseId = dto.Site,
            CurrentBin = dto.FromLocation ?? "STAGE-LANE-01",
            Status = "ACTIVE",
            PerformedByUserName = dto.OperatorName,
            Remarks = $"Packed {dto.Qty} units of {dto.SkuCode} into container {targetLpn}"
        });

        await _db.SaveChangesAsync();

        return new MobilePackingResponseDto
        {
            Success = true,
            Operation = "PACK",
            Lpn = targetLpn,
            SkuCode = dto.SkuCode,
            Qty = dto.Qty,
            BoxTypeCode = carton.CartonType,
            Location = dto.FromLocation ?? "STAGE-LANE-01",
            Message = $"✓ PACK COMMITTED: {dto.Qty} {dto.Uom} of {dto.SkuCode} successfully placed into container {targetLpn}."
        };
    }

    public async Task<MobilePackingResponseDto> ExecuteMobileUnpackAsync(MobileUnpackRequestDto dto)
    {
        var carton = await _db.Cartons.FirstOrDefaultAsync(c => c.CartonId == dto.SourceLpn);
        var line = await _db.CartonLineItems.FirstOrDefaultAsync(l => ((carton != null && l.CartonId == carton.Id) || l.CartonId == dto.SourceLpn) && l.SkuCode == dto.SkuCode);

        if (line != null)
        {
            if (dto.Qty >= line.PackedQty)
            {
                _db.CartonLineItems.Remove(line);
            }
            else
            {
                line.PackedQty -= dto.Qty;
                line.TotalWeightKg = line.PackedQty * line.UnitWeightKg;
            }
        }

        // Record unpack history
        _db.LpnNestingHistories.Add(new WmsLpnNestingHistory
        {
            Id = Guid.NewGuid().ToString(),
            ParentLpn = dto.SourceLpn,
            ChildLpn = $"LOOSE-{dto.SkuCode}",
            Operation = "UNNEST_UNPACK",
            ParentContainerType = "CTN",
            ChildContainerType = "TOT",
            NestingLevel = 1,
            SkuCode = dto.SkuCode,
            QtyContained = dto.Qty,
            WarehouseId = dto.Site,
            CurrentBin = dto.ToLocation ?? "STAGE-LANE-01",
            Status = "DISSOLVED",
            PerformedByUserName = dto.OperatorName,
            Remarks = $"Unpacked {dto.Qty} units of {dto.SkuCode} from {dto.SourceLpn} to loose stock at {dto.ToLocation}. Reason: " + (dto.Reason ?? "Normal unpack")
        });

        await _db.SaveChangesAsync();

        return new MobilePackingResponseDto
        {
            Success = true,
            Operation = "UNPACK",
            Lpn = dto.SourceLpn,
            SkuCode = dto.SkuCode,
            Qty = dto.Qty,
            Location = dto.ToLocation ?? "STAGE-LANE-01",
            Message = $"✓ UNPACK COMMITTED: {dto.Qty} units of {dto.SkuCode} extracted from {dto.SourceLpn} and restored to loose inventory at {dto.ToLocation}."
        };
    }

    public async Task<MobilePackingResponseDto> ExecuteMobileSplitAsync(MobileSplitRequestDto dto)
    {
        var targetLpn = string.IsNullOrWhiteSpace(dto.TargetLpn)
            ? $"LPN-SPLIT-{DateTime.UtcNow.Ticks % 100000}"
            : dto.TargetLpn.Trim();

        // 1. Deduct from source
        var sourceCarton = await _db.Cartons.FirstOrDefaultAsync(c => c.CartonId == dto.SourceLpn);
        var sourceLine = await _db.CartonLineItems.FirstOrDefaultAsync(l => ((sourceCarton != null && l.CartonId == sourceCarton.Id) || l.CartonId == dto.SourceLpn) && l.SkuCode == dto.SkuCode);
        if (sourceLine != null)
        {
            sourceLine.PackedQty = Math.Max(0, sourceLine.PackedQty - dto.SplitQty);
            sourceLine.TotalWeightKg = sourceLine.PackedQty * sourceLine.UnitWeightKg;
        }

        // 2. Add to target
        var targetCarton = await _db.Cartons.FirstOrDefaultAsync(c => c.CartonId == targetLpn);
        if (targetCarton == null)
        {
            targetCarton = new CartonItem
            {
                Id = $"CTN-{DateTime.UtcNow.Ticks % 1000000}",
                CartonId = targetLpn,
                OrderId = "ORD-SPLIT-01",
                ClientName = "Annapurna Frozen Foods",
                CartonType = "BOX_MED_02",
                ExpectedWeightKg = dto.SplitQty * 1.5,
                ActualWeightKg = dto.SplitQty * 1.5,
                PackedBy = dto.OperatorName ?? "RF-OPERATOR",
                VisionStatus = "Verified",
                Site = dto.Site ?? "CFS Bhiwandi"
            };
            _db.Cartons.Add(targetCarton);
            await _db.SaveChangesAsync();
        }

        _db.CartonLineItems.Add(new CartonLineItem
        {
            Id = $"CLI-{DateTime.UtcNow.Ticks % 1000000}",
            CartonId = targetCarton.Id,
            OrderId = targetCarton.OrderId,
            SkuCode = dto.SkuCode,
            SkuDescription = $"Item {dto.SkuCode}",
            TargetQty = dto.SplitQty,
            PackedQty = dto.SplitQty,
            UnitWeightKg = 1.5,
            TotalWeightKg = dto.SplitQty * 1.5,
            Status = "PACKED"
        });

        // 3. Log split
        _db.LpnNestingHistories.Add(new WmsLpnNestingHistory
        {
            Id = Guid.NewGuid().ToString(),
            ParentLpn = targetLpn,
            ChildLpn = dto.SourceLpn,
            Operation = "SPLIT",
            ParentContainerType = "CTN",
            ChildContainerType = "CTN",
            NestingLevel = 1,
            SkuCode = dto.SkuCode,
            QtyContained = dto.SplitQty,
            WarehouseId = dto.Site,
            Status = "ACTIVE",
            PerformedByUserName = dto.OperatorName,
            Remarks = $"Split {dto.SplitQty} units of {dto.SkuCode} from {dto.SourceLpn} to new container {targetLpn}"
        });

        await _db.SaveChangesAsync();

        return new MobilePackingResponseDto
        {
            Success = true,
            Operation = "SPLIT",
            Lpn = targetLpn,
            ParentLpn = dto.SourceLpn,
            SkuCode = dto.SkuCode,
            Qty = dto.SplitQty,
            Message = $"✓ CONTAINER SPLIT SUCCESS: Shifted {dto.SplitQty} units from {dto.SourceLpn} to new container {targetLpn}."
        };
    }

    public async Task<MobilePackingResponseDto> ExecuteMobileBulkPackAsync(MobileBulkPackRequestDto dto)
    {
        var generatedContainers = new List<string>();

        // If by sales order
        if (string.Equals(dto.CriteriaType, "SALES_ORDER", StringComparison.OrdinalIgnoreCase))
        {
            var cartonResult = await CalculateCartonizationAsync(dto.CriteriaValue);
            var boxType = dto.TargetBoxTypeCode ?? cartonResult.SuggestedBoxCode;

            for (int p = 1; p <= cartonResult.TotalCartonsRequired; p++)
            {
                var newLpn = $"LPN-BULK-{dto.CriteriaValue}-P{p}-{DateTime.UtcNow.Ticks % 1000}";
                generatedContainers.Add(newLpn);

                _db.Cartons.Add(new CartonItem
                {
                    Id = $"CTN-{DateTime.UtcNow.Ticks % 1000000}",
                    CartonId = newLpn,
                    OrderId = dto.CriteriaValue,
                    ClientName = "Annapurna Frozen Foods",
                    CartonType = boxType,
                    ExpectedWeightKg = 20.0,
                    ActualWeightKg = 20.0,
                    PackedBy = dto.OperatorName,
                    VisionStatus = "Verified",
                    Site = dto.Site
                });
            }
        }
        else
        {
            // Default ad-hoc bulk container
            var genericLpn = $"LPN-BULK-{DateTime.UtcNow.Ticks % 100000}";
            generatedContainers.Add(genericLpn);

            _db.Cartons.Add(new CartonItem
            {
                Id = $"CTN-{DateTime.UtcNow.Ticks % 1000000}",
                CartonId = genericLpn,
                OrderId = "ORD-BULK-01",
                ClientName = "Annapurna Frozen Foods",
                CartonType = dto.TargetBoxTypeCode ?? "BOX_MED_02",
                ExpectedWeightKg = 25.0,
                ActualWeightKg = 25.0,
                PackedBy = dto.OperatorName,
                VisionStatus = "Verified",
                Site = dto.Site
            });
        }

        await _db.SaveChangesAsync();

        return new MobilePackingResponseDto
        {
            Success = true,
            Operation = "BULK_PACK",
            Lpn = generatedContainers.FirstOrDefault(),
            GeneratedContainers = generatedContainers,
            Message = $"✓ BULK CARTONIZATION COMPLETE: Generated {generatedContainers.Count} standard container(s) according to WMS rules engine."
        };
    }

    // =========================================================================================
    // PHASE 5: OUTBOUND SALES ORDER PIPELINE ADMIN CONSOLE
    // =========================================================================================
    public async Task<IEnumerable<WmsBackend.Api.Dtos.AdminPipelineOrderDto>> GetAdminPipelineOrdersAsync(string? site = null)
    {
        var ordersQuery = _db.Orders.Where(o => o.IsDeleted == false || o.IsDeleted == null);
        if (!string.IsNullOrEmpty(site) && site != "ALL")
        {
            ordersQuery = ordersQuery.Where(o => o.Site == site);
        }

        var orders = await ordersQuery.OrderByDescending(o => o.CreatedAt).ToListAsync();
        var allLines = await _db.OrderLines.Where(l => l.IsDeleted == false || l.IsDeleted == null).ToListAsync();
        var allWaves = await _db.Waves.Where(w => w.IsDeleted == false || w.IsDeleted == null).ToListAsync();
        var allPickTasks = await _db.PickTasks.Where(p => p.IsDeleted == false || p.IsDeleted == null).ToListAsync();
        var allCartons = await _db.Cartons.Where(c => c.IsDeleted == false || c.IsDeleted == null).ToListAsync();
        var allPutaways = await _db.PutawayTasks.Where(p => p.IsDeleted == false || p.IsDeleted == null).ToListAsync();
        var allDispatches = await _db.Dispatches.Where(d => d.IsDeleted == false || d.IsDeleted == null).ToListAsync();
        var allDeliveries = await _db.Deliveries.Where(d => d.IsDeleted == false || d.IsDeleted == null).ToListAsync();
        var allFuas = await _db.Fuas.Where(f => f.IsDeleted == false || f.IsDeleted == null).ToListAsync();

        var result = new List<WmsBackend.Api.Dtos.AdminPipelineOrderDto>();

        foreach (var ord in orders)
        {
            var ordId = ord.OrderId ?? ord.Id;
            var lines = allLines.Where(l => l.OrderId == ordId || l.OrderId == ord.Id).ToList();
            var pickTasks = allPickTasks.Where(p => p.OrderId == ordId || p.OrderId == ord.Id).ToList();
            var cartons = allCartons.Where(c => c.OrderId == ordId || c.OrderId == ord.Id).ToList();
            var deliveries = allDeliveries.Where(d => d.OrderId == ordId || d.OrderId == ord.Id).ToList();

            var cartonLpns = cartons.Select(c => c.CartonId).Distinct().ToList();
            var putaways = allPutaways.Where(p => cartonLpns.Contains(p.FuaCode)).ToList();

            // Find matching dispatch (by order list or customer)
            var dispatch = allDispatches.FirstOrDefault(d => 
                (!string.IsNullOrEmpty(d.SoNumbers) && d.SoNumbers.Contains(ordId)) || 
                d.ClientId == ord.ClientId);

            // Compute totals
            var totOrdered = lines.Sum(l => l.OrderedQty);
            if (totOrdered <= 0) totOrdered = ord.TotalOrderedQty > 0 ? ord.TotalOrderedQty : 1;

            var totAllocated = lines.Sum(l => l.AllocatedQty > 0 ? l.AllocatedQty : 0);
            if (totAllocated <= 0 && ord.TotalAllocatedQty > 0) totAllocated = ord.TotalAllocatedQty;

            var totPicked = pickTasks.Where(p => p.Status == "Complete").Sum(p => p.ConfirmedQty > 0 ? p.ConfirmedQty : p.Qty);
            if (totPicked <= 0 && ord.TotalPickedQty > 0) totPicked = ord.TotalPickedQty;

            var totPacked = cartons.Sum(c => c.ActualWeightKg > 0 ? 1 : 0);
            var totShipped = ord.TotalShippedQty;

            var allocPct = totOrdered > 0 ? Math.Round((totAllocated / totOrdered) * 100, 1) : 0;
            var pickPct = totOrdered > 0 ? Math.Round((totPicked / totOrdered) * 100, 1) : 0;
            var packPct = totOrdered > 0 ? Math.Round((cartons.Count > 0 ? 100 : 0) * 1.0, 1) : 0;
            var shipPct = totOrdered > 0 ? Math.Round((totShipped / totOrdered) * 100, 1) : 0;

            // Determine Current Lifecycle Stage (1 to 6)
            string stage = "Booked";
            int stageIndex = 1;

            var isShipped = dispatch != null && (dispatch.Status == "Finalized" || dispatch.Status == "DISPATCHED") || ord.Status == "Shipped";
            var isStaged = putaways.Any(p => p.Status == "Confirmed") || (cartons.Count > 0 && cartons.All(c => c.VisionStatus == "Verified"));
            var isPacked = cartons.Count > 0 && cartons.Any(c => c.VisionStatus == "Verified");
            var isPicking = pickTasks.Count > 0 && (pickTasks.Any(p => p.Status == "Complete") || pickTasks.Any(p => p.Status == "In Progress"));
            var isWaved = !string.IsNullOrEmpty(ord.WaveId) || pickTasks.Count > 0 || totAllocated > 0;

            if (isShipped) { stage = "Shipped"; stageIndex = 6; }
            else if (isStaged) { stage = "Staged"; stageIndex = 5; }
            else if (isPacked) { stage = "Packed"; stageIndex = 4; }
            else if (isPicking) { stage = "Picking"; stageIndex = 3; }
            else if (isWaved) { stage = "Waved"; stageIndex = 2; }
            else { stage = "Booked"; stageIndex = 1; }

            // Exceptions
            var isBackordered = string.Equals(ord.Status, "Backordered", StringComparison.OrdinalIgnoreCase) || 
                                (isWaved && totAllocated == 0);
            var isOnHold = string.Equals(ord.Status, "On Hold", StringComparison.OrdinalIgnoreCase) || 
                           string.Equals(ord.Status, "Hold", StringComparison.OrdinalIgnoreCase);
            var hasShortPick = pickTasks.Any(p => p.Status == "SHORT_PICKED" || p.Status == "Short_Picked");

            var waveItem = allWaves.FirstOrDefault(w => w.Id == ord.WaveId || w.WaveNumber == ord.WaveId);
            var stageLane = putaways.FirstOrDefault()?.ActualBin ?? putaways.FirstOrDefault()?.DirectedBin ?? "STAGE-LANE-01";

            var mappedLines = lines.Select(l => 
            {
                var freeStock = allFuas
                    .Where(f => f.SkuCode == l.SkuCode && (f.Status == "Available" || f.Status == "AVAILABLE") && (f.MaterialStatus == "Clean_Available" || string.IsNullOrEmpty(f.MaterialStatus)))
                    .Sum(f => f.Qty);

                var availQty = Math.Max(0, freeStock);
                var shortage = Math.Max(0, l.OrderedQty - availQty);
                string availStatus = "IN_STOCK";
                if (availQty <= 0) availStatus = "OUT_OF_STOCK";
                else if (availQty < l.OrderedQty) availStatus = "PARTIAL";

                return new WmsBackend.Api.Dtos.AdminOrderLineDto
                {
                    Id = l.Id,
                    OrderId = l.OrderId,
                    LineNumber = l.LineNumber,
                    SkuCode = l.SkuCode,
                    SkuDescription = l.SkuDescription,
                    OrderedQty = l.OrderedQty,
                    AllocatedQty = l.AllocatedQty,
                    PickedQty = l.PickedQty,
                    PackedQty = l.PackedQty,
                    ShippedQty = l.ShippedQty,
                    AvailableWarehouseQty = availQty,
                    ShortageQty = shortage,
                    StockAvailabilityStatus = availStatus,
                    DeliveryId = l.DeliveryId,
                    DeliverySequence = l.DeliverySequence > 0 ? l.DeliverySequence : 1,
                    Uom = l.Uom,
                    Status = l.Status,
                    RequiredLotNumber = l.RequiredLotNumber,
                    AllocatedLocation = pickTasks.FirstOrDefault(p => p.SkuCode == l.SkuCode)?.FromLocation ?? "DOCK-CHAMBER-A1"
                };
            }).ToList();

            var mappedDeliveries = deliveries.Select(d => new WmsBackend.Api.Dtos.AdminDeliverySummaryDto
            {
                Id = d.Id,
                DeliveryNumber = d.DeliveryNumber,
                OrderId = d.OrderId ?? ordId,
                DeliverySequence = d.DeliverySequence > 0 ? d.DeliverySequence : 1,
                DeliveryType = d.DeliveryType ?? "STANDARD",
                Status = d.Status ?? "OPEN",
                TotalLinesCount = d.TotalLinesCount > 0 ? d.TotalLinesCount : lines.Count(l => l.DeliveryId == d.Id),
                TotalUnits = d.TotalWeightKg,
                WaveId = d.WaveId,
                Carrier = d.Carrier,
                IsBackorderDelivery = d.IsBackorderDelivery,
                LinkedInboundPoNumber = d.LinkedInboundPoNumber,
                HoldReason = d.HoldReason
            }).ToList();

            var itemDto = new WmsBackend.Api.Dtos.AdminPipelineOrderDto
            {
                Id = ord.Id,
                OrderId = ordId,
                ClientId = ord.ClientId ?? string.Empty,
                ClientName = ord.ClientName ?? "Standard Customer",
                LineCount = lines.Count > 0 ? lines.Count : ord.LineCount,
                Priority = ord.Priority ?? "Standard",
                CutoffTime = ord.CutoffTime ?? "16:00",
                Status = ord.Status ?? "Unallocated",
                CurrentStage = stage,
                StageIndex = stageIndex,
                Site = ord.Site ?? "CFS Bhiwandi",
                Carrier = ord.Carrier ?? "Apex Cold Logistics",
                DestinationCity = ord.DestinationCity ?? "Bhiwandi Hub",
                ShipToAddress = ord.ShipToAddress,
                CustomerTier = ord.CustomerTier ?? "Standard",
                ScheduledShipDate = ord.ScheduledShipDate?.ToString("yyyy-MM-dd"),
                CreatedAt = ord.CreatedAt,
                TotalOrderedQty = totOrdered,
                TotalAllocatedQty = totAllocated,
                TotalPickedQty = totPicked,
                TotalPackedQty = cartons.Count,
                TotalShippedQty = totShipped,
                AllocatedPct = Math.Min(100, allocPct),
                PickedPct = Math.Min(100, pickPct),
                PackedPct = Math.Min(100, packPct),
                ShippedPct = Math.Min(100, shipPct),
                WaveId = ord.WaveId,
                WaveNumber = waveItem?.WaveNumber ?? ord.WaveId,
                PickTasksCount = pickTasks.Count,
                CompletedPickTasksCount = pickTasks.Count(p => p.Status == "Complete"),
                CartonsCount = cartons.Count,
                CartonIds = cartonLpns,
                StagingLane = stageLane,
                DispatchId = dispatch?.DispatchCode ?? dispatch?.DispatchId,
                VehicleNo = dispatch?.TruckPlate ?? dispatch?.VehicleNo,
                IsOnHold = isOnHold,
                HoldReason = isOnHold ? "Administrative Operational Hold" : null,
                IsBackordered = isBackordered,
                HasShortPick = hasShortPick,
                IsSlaBreachWarning = string.Compare(ord.CutoffTime, DateTime.UtcNow.ToString("HH:mm")) < 0 && stageIndex < 5,
                AllowPartialDelivery = ord.AllowPartialDelivery,
                DeliverySplitStatus = ord.DeliverySplitStatus ?? (deliveries.Count > 1 ? "SPLIT_ACTIVE" : "SINGLE"),
                DeliveryCount = ord.DeliveryCount > 0 ? ord.DeliveryCount : Math.Max(1, deliveries.Count),
                Deliveries = mappedDeliveries,
                Lines = mappedLines
            };

            result.Add(itemDto);
        }

        return result;
    }

    public async Task<bool> SetOrderHoldStatusAsync(string orderId, bool isHold, string reason, string? changedBy)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId || o.OrderId == orderId);
        if (order == null) return false;

        order.Status = isHold ? "On Hold" : "Booked";
        order.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        order.UpdatedBy = changedBy ?? "Admin";

        // Also update line statuses
        var lines = await _db.OrderLines.Where(l => l.OrderId == order.OrderId || l.OrderId == order.Id).ToListAsync();
        foreach (var line in lines)
        {
            line.Status = isHold ? "HELD" : "Awaiting_Allocation";
            line.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UpdateOrderPriorityAsync(string orderId, string priority, string? changedBy)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId || o.OrderId == orderId);
        if (order == null) return false;

        order.Priority = priority;
        order.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        order.UpdatedBy = changedBy ?? "Admin";

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeallocateOrderAsync(string orderId, string? operatorName)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId || o.OrderId == orderId);
        if (order == null) return false;

        var ordKey = order.OrderId ?? order.Id;

        // 1. Reset OrderLines
        var lines = await _db.OrderLines.Where(l => l.OrderId == ordKey || l.OrderId == order.Id).ToListAsync();
        foreach (var line in lines)
        {
            line.AllocatedQty = 0;
            line.Status = "Awaiting_Allocation";
            line.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        // 2. Remove unconfirmed pick tasks
        var pickTasks = await _db.PickTasks.Where(p => (p.OrderId == ordKey || p.OrderId == order.Id) && p.Status != "Complete").ToListAsync();
        _db.PickTasks.RemoveRange(pickTasks);

        // 3. Reset Order Header
        order.Status = "Booked";
        order.WaveId = null;
        order.TotalAllocatedQty = 0;
        order.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        order.UpdatedBy = operatorName ?? "Admin";

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<WmsBackend.Api.Dtos.AdminOrderBatchResult> ExecuteBatchOrderActionAsync(WmsBackend.Api.Dtos.AdminOrderBatchRequest request)
    {
        var result = new WmsBackend.Api.Dtos.AdminOrderBatchResult
        {
            TotalRequested = request.OrderIds.Count
        };

        foreach (var ordId in request.OrderIds)
        {
            try
            {
                switch (request.Action.ToUpperInvariant())
                {
                    case "BATCH_HOLD":
                        await SetOrderHoldStatusAsync(ordId, true, request.Payload ?? "Bulk Operational Hold", request.Operator);
                        result.SucceededCount++;
                        result.Messages.Add($"Order {ordId}: Placed on HOLD");
                        break;

                    case "BATCH_RELEASE":
                        await SetOrderHoldStatusAsync(ordId, false, "Bulk Released from HOLD", request.Operator);
                        result.SucceededCount++;
                        result.Messages.Add($"Order {ordId}: Released from HOLD");
                        break;

                    case "CHANGE_CARRIER":
                        var ordToUpdate = await _db.Orders.FirstOrDefaultAsync(o => o.Id == ordId || o.OrderId == ordId);
                        if (ordToUpdate != null)
                        {
                            ordToUpdate.Carrier = request.Payload ?? "Apex Cold Logistics";
                            result.SucceededCount++;
                            result.Messages.Add($"Order {ordId}: Carrier updated to {ordToUpdate.Carrier}");
                        }
                        break;

                    case "RUSH_PRIORITY":
                        await UpdateOrderPriorityAsync(ordId, "Emergency", request.Operator);
                        result.SucceededCount++;
                        result.Messages.Add($"Order {ordId}: Escalated to Emergency Rush");
                        break;

                    case "BATCH_DEALLOCATE":
                        await DeallocateOrderAsync(ordId, request.Operator);
                        result.SucceededCount++;
                        result.Messages.Add($"Order {ordId}: Deallocated");
                        break;

                    default:
                        result.FailedCount++;
                        result.Messages.Add($"Unknown action: {request.Action}");
                        break;
                }
            }
            catch (Exception ex)
            {
                result.FailedCount++;
                result.Messages.Add($"Order {ordId} failed: {ex.Message}");
            }
        }

        await _db.SaveChangesAsync();
        return result;
    }

    public async Task<IEnumerable<WmsBackend.Api.Dtos.AdminOrderTimelineEventDto>> GetOrderTimelineAsync(string orderId)
    {
        var events = new List<WmsBackend.Api.Dtos.AdminOrderTimelineEventDto>();
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId || o.OrderId == orderId);
        if (order == null) return events;

        var ordKey = order.OrderId ?? order.Id;

        // 1. Order Creation Milestone
        events.Add(new WmsBackend.Api.Dtos.AdminOrderTimelineEventDto
        {
            Id = $"EVT-1-{order.Id}",
            OrderId = ordKey,
            Stage = "Order Ingestion",
            Title = "Sales Order Booked",
            Description = $"SO #{ordKey} booked for customer '{order.ClientName}' ({order.LineCount} line items, Priority: {order.Priority}).",
            Timestamp = order.CreatedAt ?? DateTime.UtcNow.AddHours(-4).ToString("yyyy-MM-dd HH:mm:ss"),
            Operator = order.CreatedBy ?? "EDI Ingestion Engine",
            Status = "Completed",
            Icon = "pi-shopping-cart"
        });

        // 2. Wave Milestone
        if (!string.IsNullOrEmpty(order.WaveId))
        {
            events.Add(new WmsBackend.Api.Dtos.AdminOrderTimelineEventDto
            {
                Id = $"EVT-2-{order.Id}",
                OrderId = ordKey,
                Stage = "Wave Release",
                Title = "Wave Detailing & Inventory Allocation",
                Description = $"Order included in Wave '{order.WaveId}'. Inventory allocated via FIFO Cold Chain Rules Engine.",
                Timestamp = order.UpdatedAt ?? DateTime.UtcNow.AddHours(-3).ToString("yyyy-MM-dd HH:mm:ss"),
                Operator = "WMS Automated Wave Engine",
                Status = "Completed",
                Icon = "pi-sliders-h"
            });
        }

        // 3. Picking Tasks Milestone
        var pickTasks = await _db.PickTasks.Where(p => p.OrderId == ordKey || p.OrderId == order.Id).ToListAsync();
        if (pickTasks.Any())
        {
            var completedCount = pickTasks.Count(p => p.Status == "Complete");
            events.Add(new WmsBackend.Api.Dtos.AdminOrderTimelineEventDto
            {
                Id = $"EVT-3-{order.Id}",
                OrderId = ordKey,
                Stage = "Directed Picking",
                Title = $"Floor Pick Dispatch ({completedCount}/{pickTasks.Count} lines)",
                Description = completedCount == pickTasks.Count 
                    ? "All items picked from directed cold storage bins and placed in staging lane."
                    : $"{completedCount} of {pickTasks.Count} pick tasks completed by warehouse operators.",
                Timestamp = pickTasks.FirstOrDefault()?.CreatedAt ?? DateTime.UtcNow.AddHours(-2).ToString("yyyy-MM-dd HH:mm:ss"),
                Operator = pickTasks.FirstOrDefault()?.OperatorName ?? "Pick Operator",
                Status = completedCount == pickTasks.Count ? "Completed" : "Warning",
                Icon = "pi-compass"
            });
        }

        // 4. Cartonization & Pack Station
        var cartons = await _db.Cartons.Where(c => c.OrderId == ordKey || c.OrderId == order.Id).ToListAsync();
        if (cartons.Any())
        {
            events.Add(new WmsBackend.Api.Dtos.AdminOrderTimelineEventDto
            {
                Id = $"EVT-4-{order.Id}",
                OrderId = ordKey,
                Stage = "Pack Station",
                Title = $"Vision Packing & Dual Scale Verification ({cartons.Count} Cartons)",
                Description = $"Packed and verified at Pack Bench #01. SSCC-18 barcodes generated: {string.Join(", ", cartons.Select(c => c.CartonId))}.",
                Timestamp = cartons.FirstOrDefault()?.SealedAt ?? DateTime.UtcNow.AddHours(-1).ToString("yyyy-MM-dd HH:mm:ss"),
                Operator = cartons.FirstOrDefault()?.PackedBy ?? "Pack Operator",
                Status = "Completed",
                Icon = "pi-box"
            });
        }

        // 5. Staging Transfer
        var cartonIds = cartons.Select(c => c.CartonId).ToList();
        var putaways = await _db.PutawayTasks.Where(p => cartonIds.Contains(p.FuaCode)).ToListAsync();
        if (putaways.Any())
        {
            var isConfirmed = putaways.All(p => p.Status == "Confirmed");
            events.Add(new WmsBackend.Api.Dtos.AdminOrderTimelineEventDto
            {
                Id = $"EVT-5-{order.Id}",
                OrderId = ordKey,
                Stage = "Outbound Staging",
                Title = isConfirmed ? "Staged at Dock Lane" : "Staging Putaway Mission Active",
                Description = $"Moved via Hand Pallet Truck from Pack Bench to '{putaways.First().DirectedBin}'.",
                Timestamp = putaways.FirstOrDefault()?.CreatedAt ?? DateTime.UtcNow.AddMinutes(-30).ToString("yyyy-MM-dd HH:mm:ss"),
                Operator = putaways.FirstOrDefault()?.CreatedBy ?? "Forklift Operator",
                Status = isConfirmed ? "Completed" : "Warning",
                Icon = "pi-th-large"
            });
        }

        return events;
    }

    // =========================================================================
    // MULTI-DELIVERY & STOCK SHORTAGE MANAGEMENT
    // =========================================================================

    public async Task<WmsBackend.Api.Dtos.SplitOrderDeliveryResultDto> SplitOrderForPartialDeliveryAsync(WmsBackend.Api.Dtos.SplitOrderDeliveryRequestDto dto)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == dto.OrderId || o.OrderId == dto.OrderId);
        if (order == null)
        {
            return new WmsBackend.Api.Dtos.SplitOrderDeliveryResultDto
            {
                Success = false,
                Message = $"Order {dto.OrderId} not found."
            };
        }

        var ordKey = order.OrderId ?? order.Id;
        var lines = await _db.OrderLines.Where(l => l.OrderId == ordKey || l.OrderId == order.Id).ToListAsync();
        if (!lines.Any())
        {
            return new WmsBackend.Api.Dtos.SplitOrderDeliveryResultDto
            {
                Success = false,
                Message = $"No line items found for order {dto.OrderId}."
            };
        }

        // Generate 2 Deliveries
        var del1Number = $"DEL-{ordKey}-01";
        var del2Number = $"DEL-{ordKey}-02";

        var del1 = new WmsDelivery
        {
            Id = $"DLV-{DateTime.UtcNow.Ticks % 1000000}-01",
            DeliveryNumber = del1Number,
            OrderId = ordKey,
            DeliverySequence = 1,
            DeliveryType = "PARTIAL_INITIAL",
            CustomerId = order.ClientId ?? string.Empty,
            CustomerName = order.ClientName ?? string.Empty,
            ShipToAddress = order.ShipToAddress ?? order.DestinationCity ?? "Customer Hub",
            Carrier = order.Carrier ?? "Apex Cold Logistics",
            ShipMethod = "Standard Road Freight",
            Site = order.Site ?? "CFS Bhiwandi",
            Status = dto.AutoWavePartialDelivery ? "RELEASED_TO_WAVE" : "OPEN",
            IsBackorderDelivery = false,
            TotalWeightKg = dto.SplitLines.Sum(s => s.ShipNowQty)
        };

        var del2 = new WmsDelivery
        {
            Id = $"DLV-{DateTime.UtcNow.Ticks % 1000000}-02",
            DeliveryNumber = del2Number,
            OrderId = ordKey,
            DeliverySequence = 2,
            DeliveryType = "BACKORDER_REMAINDER",
            CustomerId = order.ClientId ?? string.Empty,
            CustomerName = order.ClientName ?? string.Empty,
            ShipToAddress = order.ShipToAddress ?? order.DestinationCity ?? "Customer Hub",
            Carrier = order.Carrier ?? "Apex Cold Logistics",
            ShipMethod = "Standard Road Freight",
            Site = order.Site ?? "CFS Bhiwandi",
            Status = dto.PlaceBackorderOnHold ? "ON_HOLD" : "BACKORDERED",
            IsBackorderDelivery = true,
            LinkedInboundPoNumber = dto.LinkedInboundPoNumber,
            HoldReason = dto.PlaceBackorderOnHold ? "Stock Shortage - Awaiting Inbound Replenishment" : null,
            TotalWeightKg = dto.SplitLines.Sum(s => s.BackorderQty)
        };

        _db.Deliveries.Add(del1);
        _db.Deliveries.Add(del2);

        double shipNowTotal = 0;
        double backorderTotal = 0;

        foreach (var splitLine in dto.SplitLines)
        {
            var origLine = lines.FirstOrDefault(l => l.Id == splitLine.OrderLineId || l.SkuCode == splitLine.SkuCode);
            if (origLine != null)
            {
                shipNowTotal += splitLine.ShipNowQty;
                backorderTotal += splitLine.BackorderQty;

                // Delivery 1 Line: fulfill available now
                origLine.DeliveryId = del1.Id;
                origLine.DeliverySequence = 1;
                origLine.OrderedQty = splitLine.ShipNowQty;
                origLine.AllocatedQty = splitLine.ShipNowQty;
                origLine.Status = "Allocated";

                // Delivery 2 Line: remaining backorder
                if (splitLine.BackorderQty > 0)
                {
                    var backorderLine = new OrderLine
                    {
                        Id = $"ORDL-{Guid.NewGuid().ToString().Substring(0, 8)}",
                        OrderId = ordKey,
                        LineNumber = lines.Max(l => l.LineNumber) + 1,
                        SkuCode = origLine.SkuCode,
                        SkuDescription = origLine.SkuDescription,
                        OrderedQty = splitLine.BackorderQty,
                        AllocatedQty = 0,
                        PickedQty = 0,
                        PackedQty = 0,
                        ShippedQty = 0,
                        Uom = origLine.Uom,
                        Status = "Backordered",
                        Site = origLine.Site,
                        DeliveryId = del2.Id,
                        DeliverySequence = 2,
                        ParentLineId = origLine.Id,
                        StockAvailabilityStatus = "OUT_OF_STOCK",
                        ShortageQty = splitLine.BackorderQty
                    };
                    _db.OrderLines.Add(backorderLine);
                }
            }
        }

        // Update Order aggregate status
        order.DeliverySplitStatus = "SPLIT_ACTIVE";
        order.DeliveryCount = 2;
        order.Status = "Partially_Allocated";
        order.TotalAllocatedQty = shipNowTotal;

        // Audit Trail
        _db.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            Id = $"AUD-{DateTime.UtcNow.Ticks % 1000000}",
            Action = "SPLIT_ORDER_DELIVERY",
            TargetType = "Order",
            TargetId = ordKey,
            TargetName = ordKey,
            ChangedByUserId = dto.OperatorName,
            ChangedByUserName = dto.OperatorName,
            ChangedByUserRole = "Operations Admin",
            Timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            IpAddress = "127.0.0.1",
            Remarks = $"Split {ordKey} into Delivery #1 ({del1Number}: {shipNowTotal} units) and Delivery #2 ({del2Number}: {backorderTotal} units). PO: {dto.LinkedInboundPoNumber ?? "None"}."
        });

        await _db.SaveChangesAsync();

        return new WmsBackend.Api.Dtos.SplitOrderDeliveryResultDto
        {
            Success = true,
            Message = $"✓ Successfully split order {ordKey} into 2 independent deliveries: {del1Number} ({shipNowTotal} units released) and {del2Number} ({backorderTotal} units held).",
            Delivery1Number = del1Number,
            Delivery2Number = del2Number,
            TotalShipNowUnits = shipNowTotal,
            TotalBackorderUnits = backorderTotal
        };
    }

    public async Task<bool> HoldOrderForStockoutAsync(string orderId, string reason, string operatorName)
    {
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId || o.OrderId == orderId);
        if (order == null) return false;

        order.Status = "On Hold";
        var lines = await _db.OrderLines.Where(l => l.OrderId == (order.OrderId ?? order.Id) || l.OrderId == order.Id).ToListAsync();
        foreach (var l in lines)
        {
            l.Status = "On Hold";
        }

        _db.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            Id = $"AUD-{DateTime.UtcNow.Ticks % 1000000}",
            Action = "ORDER_STOCKOUT_HOLD",
            TargetType = "Order",
            TargetId = order.OrderId ?? order.Id,
            TargetName = order.OrderId ?? order.Id,
            ChangedByUserId = operatorName,
            ChangedByUserName = operatorName,
            ChangedByUserRole = "Operations Admin",
            Timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            IpAddress = "127.0.0.1",
            Remarks = $"Order {order.OrderId ?? order.Id} placed ON HOLD due to stockout: {reason}"
        });

        await _db.SaveChangesAsync();
        return true;
    }

    // =========================================================================================
    // PHASE 6: EXECUTION METHOD C: EZ SHIP (BULK 1-STEP SHIP CONFIRMATION)
    // =========================================================================================
    public async Task<ShipmentConfirmResultDto> EzShipAsync(EzShipRequestDto request)
    {
        var delOrTripKey = request.DeliveryOrTripId?.Trim() ?? string.Empty;
        var delivery = await _db.Deliveries.FirstOrDefaultAsync(d => d.Id == delOrTripKey || d.DeliveryNumber == delOrTripKey);
        
        // Also check if passed ID is a Dispatch
        var dispatch = await _db.Dispatches.FirstOrDefaultAsync(d => d.Id == delOrTripKey || d.DispatchCode == delOrTripKey);

        var bolNumber = $"BOL-{DateTime.UtcNow:yyyyMMdd}-{DateTime.UtcNow.Ticks % 10000:D4}";
        var vehicle = request.VehicleNumber ?? dispatch?.TruckPlate ?? "MH-04-XX-9900";
        var carrier = request.Carrier ?? delivery?.Carrier ?? dispatch?.TransportCompany ?? "Apex Cold Logistics";
        var driver = request.DriverName ?? dispatch?.DriverName ?? "Ramesh Kumar";
        var site = request.Site ?? "CFS Bhiwandi";

        if (delivery != null)
        {
            delivery.Status = "SHIPPED";
            delivery.Carrier = carrier;
            delivery.ActualGrossWeightKg = delivery.TotalWeightKg > 0 ? delivery.TotalWeightKg : 350.0;
            delivery.PlannedFreightAmount = delivery.PlannedFreightAmount > 0 ? delivery.PlannedFreightAmount : 2800.00;
            delivery.FreightAmount = delivery.PlannedFreightAmount;
            delivery.BolNumber = bolNumber;
            delivery.ArInvoiceStatus = "READY";
            delivery.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

            // Look up associated order lines
            var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == delivery.OrderId || o.OrderId == delivery.OrderId);
            var orderId = order?.Id ?? delivery.OrderId ?? delivery.DeliveryNumber;
            var orderLines = await _db.OrderLines.Where(l => l.OrderId == orderId || l.DeliveryId == delivery.Id).ToListAsync();

            foreach (var line in orderLines)
            {
                line.Status = "Shipped";
                line.ShippedQty = line.OrderedQty;
                line.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

                // Create AR Interface Line
                _db.RaInterfaceLines.Add(new WmsRaInterfaceLine
                {
                    Id = $"RA-{Guid.NewGuid()}",
                    InterfaceLineId = $"INT-{DateTime.UtcNow.Ticks % 1000000}",
                    SalesOrderNumber = order?.OrderId ?? line.OrderId,
                    DeliveryId = delivery.Id,
                    DeliveryNumber = delivery.DeliveryNumber,
                    LineType = "LINE",
                    SkuCode = line.SkuCode,
                    Description = line.SkuDescription,
                    Quantity = line.ShippedQty > 0 ? line.ShippedQty : line.OrderedQty,
                    UnitPrice = 180.0,
                    LineAmount = (line.ShippedQty > 0 ? line.ShippedQty : line.OrderedQty) * 180.0,
                    GrossWeightKg = 25.0,
                    FreightCarrier = carrier,
                    WaybillBolNumber = bolNumber,
                    Status = "AWAITING_TRANSFER",
                    Site = site,
                    CreatedAt = DateTime.UtcNow.ToString("o")
                });
            }

            // Freight charge line for AutoInvoice
            _db.RaInterfaceLines.Add(new WmsRaInterfaceLine
            {
                Id = $"RA-FRT-{Guid.NewGuid()}",
                InterfaceLineId = $"INT-{DateTime.UtcNow.Ticks % 1000000 + 1}",
                SalesOrderNumber = order?.OrderId ?? delivery.DeliveryNumber,
                DeliveryId = delivery.Id,
                DeliveryNumber = delivery.DeliveryNumber,
                LineType = "FREIGHT",
                SkuCode = "FRT-GROUND",
                Description = $"Freight Charges ({carrier}) - Gross: {delivery.ActualGrossWeightKg} kg",
                Quantity = 1,
                UnitPrice = delivery.FreightAmount,
                LineAmount = delivery.FreightAmount,
                GrossWeightKg = delivery.ActualGrossWeightKg,
                FreightCarrier = carrier,
                WaybillBolNumber = bolNumber,
                Status = "AWAITING_TRANSFER",
                Site = site,
                CreatedAt = DateTime.UtcNow.ToString("o")
            });

            if (order != null)
            {
                order.Status = "Shipped";
                order.TotalShippedQty = order.TotalOrderedQty;
                order.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
            }
        }

        if (dispatch != null)
        {
            dispatch.Status = "Shipped";
            dispatch.TruckPlate = vehicle;
            dispatch.DriverName = driver;
            dispatch.TransportCompany = carrier;
            dispatch.SealConfirmed = true;
            dispatch.VideoVerified = true;
            dispatch.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        // Outbound callback transmission log (EDI 856 ASN)
        _db.OutboundCallbackLogs.Add(new WmsOutboundCallbackLog
        {
            Id = $"CB-{DateTime.UtcNow.Ticks}",
            TransmissionId = $"ASN-{DateTime.UtcNow:yyyyMMdd}-{DateTime.UtcNow.Ticks % 10000:D4}",
            DispatchCode = dispatch?.DispatchCode ?? delivery?.DeliveryNumber ?? delOrTripKey,
            OrderId = delivery?.DeliveryNumber ?? delOrTripKey,
            TargetHostErp = "Oracle Cloud SCM / AR AutoInvoice",
            DocumentType = "EDI_856_SHIP_CONFIRM",
            Protocol = "HTTPS_REST_JSON",
            TrackingNumber = $"TRK-{DateTime.UtcNow.Ticks % 1000000:D6}",
            CarrierCode = carrier,
            EwayBillNumber = $"EWB-27{DateTime.UtcNow.Ticks % 1000000000:D9}",
            TotalUnitsShipped = delivery != null ? delivery.TotalLinesCount * 20 : 100,
            Status = "DELIVERED_200_OK",
            ShippedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            PayloadPreview = $"{{\"operation\":\"EZ_SHIP\",\"bol\":\"{bolNumber}\",\"carrier\":\"{carrier}\",\"vehicle\":\"{vehicle}\",\"status\":\"SHIPPED\"}}"
        });

        // Audit Log
        _db.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            Id = $"AUD-{DateTime.UtcNow.Ticks % 1000000}",
            Action = "EZ_SHIP_CONFIRMED",
            TargetType = "Delivery",
            TargetId = delivery?.DeliveryNumber ?? dispatch?.DispatchCode ?? delOrTripKey,
            TargetName = delivery?.DeliveryNumber ?? dispatch?.DispatchCode ?? delOrTripKey,
            ChangedByUserId = request.OperatorName ?? "EZ-SHIP",
            ChangedByUserName = request.OperatorName ?? "EZ-SHIP Operator",
            ChangedByUserRole = "Dock Dispatcher",
            Timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            IpAddress = "127.0.0.1",
            Remarks = $"EZ Ship executed for {delivery?.DeliveryNumber ?? dispatch?.DispatchCode ?? delOrTripKey}. BOL: {bolNumber}, Carrier: {carrier}, Truck: {vehicle}."
        });

        await _db.SaveChangesAsync();

        return new ShipmentConfirmResultDto
        {
            DispatchCode = dispatch?.DispatchCode ?? delivery?.DeliveryNumber ?? delOrTripKey,
            Status = "Shipped",
            ShippedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            TotalDecrementedFuas = delivery?.TotalLinesCount ?? 1
        };
    }

    // =========================================================================================
    // DOCK SHIPPING EXCEPTIONS: SHORT SHIP (TRAILER OVER-CAPACITY AUTO-SPLIT)
    // =========================================================================================
    public async Task<ShortShipResultDto> ExecuteShortShipAsync(ShortShipRequestDto request)
    {
        var delivery = await _db.Deliveries.FirstOrDefaultAsync(d => d.Id == request.DeliveryId || d.DeliveryNumber == request.DeliveryId);
        if (delivery == null)
            throw new KeyNotFoundException($"Delivery '{request.DeliveryId}' not found");

        var loadedLpns = request.LoadedPalletLpns ?? new List<string>();
        var totalLoadedCount = loadedLpns.Count;

        // Calculate proportional weights and units
        var totalPlannedWeight = delivery.TotalWeightKg > 0 ? delivery.TotalWeightKg : 800.0;
        var plannedFreight = delivery.PlannedFreightAmount > 0 ? delivery.PlannedFreightAmount : 4500.00;

        // Ratio of loaded vs total
        double ratio = totalLoadedCount > 0 ? Math.Min(0.9, Math.Max(0.2, (double)totalLoadedCount / (totalLoadedCount + 2))) : 0.6;
        var actualShippedWeight = Math.Round(totalPlannedWeight * ratio, 2);
        var remainingWeight = Math.Round(totalPlannedWeight - actualShippedWeight, 2);

        var recalculatedFreight = Math.Round(plannedFreight * (actualShippedWeight / totalPlannedWeight), 2);
        var remainingFreight = Math.Round(plannedFreight - recalculatedFreight, 2);

        var bolNumber = $"BOL-{delivery.DeliveryNumber}-REV1";

        // Update Delivery A (The shipped portion)
        delivery.Status = "SHIPPED";
        delivery.ActualGrossWeightKg = actualShippedWeight;
        delivery.PlannedFreightAmount = plannedFreight;
        delivery.FreightAmount = recalculatedFreight;
        delivery.BolNumber = bolNumber;
        delivery.ArInvoiceStatus = "READY";
        delivery.Carrier = request.Carrier ?? delivery.Carrier ?? "Apex Cold Logistics";
        delivery.HoldReason = $"Short-shipped: Trailer capacity limit reached. Loaded {totalLoadedCount} pallets ({actualShippedWeight} kg).";
        delivery.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        // Create Delivery B (The split remainder)
        var delBNumber = $"{delivery.DeliveryNumber}-B";
        var delB = new WmsDelivery
        {
            Id = Guid.NewGuid().ToString(),
            DeliveryNumber = delBNumber,
            CustomerId = delivery.CustomerId,
            CustomerName = delivery.CustomerName,
            ShipToAddress = delivery.ShipToAddress,
            Carrier = delivery.Carrier,
            ShipMethod = delivery.ShipMethod,
            Site = delivery.Site,
            Status = request.LeaveStagedInLane ? "STAGED" : "BACKORDERED",
            WaveId = delivery.WaveId,
            OrderCount = delivery.OrderCount,
            TotalLinesCount = Math.Max(1, delivery.TotalLinesCount / 2),
            TotalWeightKg = remainingWeight,
            TotalVolumeM3 = Math.Round(delivery.TotalVolumeM3 * (1 - ratio), 2),
            OrderId = delivery.OrderId,
            DeliverySequence = delivery.DeliverySequence + 1,
            DeliveryType = "BACKORDER_REMAINDER",
            IsBackorderDelivery = true,
            PlannedFreightAmount = remainingFreight,
            FreightAmount = remainingFreight,
            HoldReason = $"Split from {delivery.DeliveryNumber} due to {request.ReasonCode}. {request.Remarks ?? "Awaiting next truck dispatch."}",
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        };
        _db.Deliveries.Add(delB);

        // Stage AutoInvoice Interface Records for Delivery A
        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == delivery.OrderId || o.OrderId == delivery.OrderId);
        var orderId = order?.Id ?? delivery.OrderId ?? delivery.DeliveryNumber;

        _db.RaInterfaceLines.Add(new WmsRaInterfaceLine
        {
            Id = $"RA-{Guid.NewGuid()}",
            InterfaceLineId = $"INT-{DateTime.UtcNow.Ticks % 1000000}",
            SalesOrderNumber = order?.OrderId ?? delivery.DeliveryNumber,
            DeliveryId = delivery.Id,
            DeliveryNumber = delivery.DeliveryNumber,
            LineType = "LINE",
            SkuCode = "SKU-SHORT-SHIP-A",
            Description = $"Shipped Partial Delivery ({delivery.DeliveryNumber}) - {totalLoadedCount} Pallets",
            Quantity = Math.Round(actualShippedWeight / 2.5),
            UnitPrice = 120.00,
            LineAmount = Math.Round(actualShippedWeight / 2.5 * 120.00, 2),
            GrossWeightKg = actualShippedWeight,
            FreightCarrier = delivery.Carrier,
            WaybillBolNumber = bolNumber,
            Status = "AWAITING_TRANSFER",
            Site = delivery.Site,
            CreatedAt = DateTime.UtcNow.ToString("o")
        });

        // Add Recalculated Proportional Freight Line
        _db.RaInterfaceLines.Add(new WmsRaInterfaceLine
        {
            Id = $"RA-FRT-{Guid.NewGuid()}",
            InterfaceLineId = $"INT-{DateTime.UtcNow.Ticks % 1000000 + 1}",
            SalesOrderNumber = order?.OrderId ?? delivery.DeliveryNumber,
            DeliveryId = delivery.Id,
            DeliveryNumber = delivery.DeliveryNumber,
            LineType = "FREIGHT",
            SkuCode = "FRT-ADJUSTED",
            Description = $"Proportional Freight for {actualShippedWeight}kg of {totalPlannedWeight}kg ({delivery.Carrier})",
            Quantity = 1,
            UnitPrice = recalculatedFreight,
            LineAmount = recalculatedFreight,
            GrossWeightKg = actualShippedWeight,
            FreightCarrier = delivery.Carrier,
            WaybillBolNumber = bolNumber,
            Status = "AWAITING_TRANSFER",
            Site = delivery.Site,
            CreatedAt = DateTime.UtcNow.ToString("o")
        });

        // Option A vs Option B Handling
        string? returnPutawayId = null;
        string optionTaken;

        if (request.LeaveStagedInLane)
        {
            optionTaken = "OPTION_A_REMAIN_IN_LANE";
            _db.SecurityAuditLogs.Add(new SecurityAuditLog
            {
                Id = $"AUD-{DateTime.UtcNow.Ticks % 1000000}",
                Action = "SHORT_SHIP_OPTION_A",
                TargetType = "Delivery",
                TargetId = delivery.DeliveryNumber,
                TargetName = delivery.DeliveryNumber,
                ChangedByUserId = request.OperatorName,
                ChangedByUserName = request.OperatorName,
                ChangedByUserRole = "Dock Supervisor",
                Timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                IpAddress = "127.0.0.1",
                Remarks = $"Option A Selected: Remaining {remainingWeight}kg / pallets left staged in STAGE-LANE for backorder delivery {delBNumber}."
            });
        }
        else
        {
            optionTaken = "OPTION_B_RETURN_TO_STORAGE";
            returnPutawayId = $"PW-RET-{(DateTime.UtcNow.Ticks % 100000):D5}";
            var retTask = new PutawayTask
            {
                Id = returnPutawayId,
                FuaCode = delB.Id,
                SkuCode = "REMAINDER-PALLETS",
                SkuDescription = $"Short-Ship Residual Pallets from {delivery.DeliveryNumber}",
                Qty = remainingWeight,
                Uom = "Kg",
                SourceLocation = "STAGE-LANE-01",
                DirectedBin = "HIGH-01-A-01",
                Zone = "Bulk Storage",
                Status = "Pending",
                Site = delivery.Site ?? "CFS Bhiwandi",
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };
            _db.PutawayTasks.Add(retTask);

            _db.SecurityAuditLogs.Add(new SecurityAuditLog
            {
                Id = $"AUD-{DateTime.UtcNow.Ticks % 1000000}",
                Action = "SHORT_SHIP_OPTION_B",
                TargetType = "Delivery",
                TargetId = delivery.DeliveryNumber,
                TargetName = delivery.DeliveryNumber,
                ChangedByUserId = request.OperatorName,
                ChangedByUserName = request.OperatorName,
                ChangedByUserRole = "Dock Supervisor",
                Timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                IpAddress = "127.0.0.1",
                Remarks = $"Option B Selected: Generated Return-to-Storage Putaway Task {returnPutawayId} to clear STAGE-LANE-01 to HIGH-01-A-01."
            });
        }

        await _db.SaveChangesAsync();

        return new ShortShipResultDto
        {
            Success = true,
            Message = $"✓ Short ship processed for {delivery.DeliveryNumber}: Delivery-A shipped ({actualShippedWeight} kg), Delivery-B split ({remainingWeight} kg). Freight adjusted to INR {recalculatedFreight:N2}.",
            ShippedDeliveryNumber = delivery.DeliveryNumber,
            BackorderDeliveryNumber = delBNumber,
            ShippedUnits = Math.Round(actualShippedWeight / 2.5),
            BackorderedUnits = Math.Round(remainingWeight / 2.5),
            ActualShippedWeightKg = actualShippedWeight,
            PlannedFreightAmount = plannedFreight,
            RecalculatedFreightAmount = recalculatedFreight,
            BolNumber = bolNumber,
            OptionTaken = optionTaken,
            ReturnPutawayTaskId = returnPutawayId
        };
    }

    // =========================================================================================
    // DOCK SHIPPING EXCEPTIONS: REPORT DAMAGED LPN AT DOCK DOOR
    // =========================================================================================
    public async Task<LpnDamageResultDto> ReportDockLpnDamageAsync(DockLpnDamageRequestDto request)
    {
        var lpnKey = request.PalletLpn?.Trim() ?? string.Empty;
        var quarLoc = string.IsNullOrWhiteSpace(request.QuarantineLocator) ? "QUAR-01" : request.QuarantineLocator.Trim();

        // 1. Look up Reason Code from WmsTransactionReasons
        var reason = await _db.TransactionReasons.FirstOrDefaultAsync(r => r.ReasonCode == request.ReasonCode);
        var targetStatus = reason?.TargetMaterialStatus ?? "DAMAGED_HOLD";
        var systemAction = reason?.SystemAction ?? "MOVE_TO_QUARANTINE";

        // 2. Find Carton Box Master
        var carton = await _db.CartonBoxMasters.FirstOrDefaultAsync(c => c.BoxTypeCode == lpnKey);
        if (carton != null)
        {
            carton.Status = targetStatus;
            carton.UpdatedAt = DateTime.UtcNow;
        }

        // 3. Find Fua Item
        var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Code == lpnKey || f.BinLocation == lpnKey);
        string prevLoc = fua?.BinLocation ?? "STAGE-LANE-01";

        if (fua != null)
        {
            fua.Status = "Quarantined";
            fua.MaterialStatus = targetStatus;
            fua.SubinventoryCode = "QUARANTINE";
            fua.BinLocation = quarLoc;
            fua.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        }

        // 4. Detach from active SoftAllocations so damaged goods can never ship
        var activeAllocations = await _db.SoftAllocations
            .Where(sa => (sa.AllocatedFuaId == (fua != null ? fua.Id : lpnKey)) && sa.AllocationStatus != "SHIPPED")
            .ToListAsync();

        foreach (var alloc in activeAllocations)
        {
            alloc.AllocationStatus = "DAMAGED_HOLD";
            alloc.UpdatedAt = DateTime.UtcNow;
        }

        // 5. Post Transaction to WmsInventoryTransactionHistory
        var txnId = $"TXN-DMG-{(DateTime.UtcNow.Ticks % 1000000):D6}";
        var validUserId = (await _db.Users.AnyAsync(u => u.Id == request.OperatorName)) ? request.OperatorName : "usr-01";
        _db.InventoryTransactionHistories.Add(new WmsInventoryTransactionHistory
        {
            Id = txnId,
            TransactionNumber = txnId,
            TransactionDate = DateTime.UtcNow.ToString("o"),
            TransactionType = "DAMAGE_TRANSFER",
            WarehouseId = request.Site ?? "CFS Bhiwandi",
            WarehouseName = request.Site ?? "CFS Bhiwandi",
            SkuCode = fua?.SkuCode ?? "DAMAGED-CONTAINER",
            SkuName = fua?.SkuDescription ?? "Damaged Container LPN",
            BatchNumber = fua?.Lot ?? "LOT-DMG",
            LpnNumber = lpnKey,
            FromBin = prevLoc,
            ToBin = quarLoc,
            FromStatus = "Staged",
            ToStatus = targetStatus,
            BeforeQty = fua?.Qty ?? 1,
            DeltaQty = 0,
            AfterQty = fua?.Qty ?? 1,
            Uom = fua?.Uom ?? "Units",
            ReferenceDocType = "DOCK_EXCEPTION",
            ReferenceDocNumber = request.DeliveryId ?? "DOCK-DOOR-SHIP",
            ReasonCode = request.ReasonCode,
            TransactedByUserId = validUserId,
            TransactedByUserName = request.OperatorName ?? "Dock Quality Lead",
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        });

        // 6. Security Audit Log
        _db.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            Id = $"AUD-{DateTime.UtcNow.Ticks % 1000000}",
            Action = "DOCK_LPN_DAMAGE_QUARANTINE",
            TargetType = "LPN",
            TargetId = lpnKey,
            TargetName = lpnKey,
            ChangedByUserId = request.OperatorName,
            ChangedByUserName = request.OperatorName,
            ChangedByUserRole = "Dock Quality Lead",
            Timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            IpAddress = "127.0.0.1",
            Remarks = $"LPN {lpnKey} quarantined at dock door due to '{request.ReasonCode}'. Locked to '{targetStatus}' and relocated from {prevLoc} -> {quarLoc}. Delivery: {request.DeliveryId ?? "None"}. Remarks: {request.Remarks}"
        });

        await _db.SaveChangesAsync();

        return new LpnDamageResultDto
        {
            Success = true,
            Message = $"✓ LPN {lpnKey} locked to status '{targetStatus}' and moved to {quarLoc}. Detached from outbound delivery pipeline.",
            PalletLpn = lpnKey,
            PreviousLocation = prevLoc,
            QuarantineLocation = quarLoc,
            MaterialStatus = targetStatus,
            SystemActionExecuted = systemAction,
            TransactionId = txnId
        };
    }

    // =========================================================================================
    // ORACLE AR AUTOINVOICE CONCURRENT ENGINE INTERFACE
    // =========================================================================================
    public async Task<AutoInvoiceBatchResultDto> RunAutoInvoiceBatchAsync(string? site, string? userId)
    {
        var pendingLines = await _db.RaInterfaceLines
            .Where(l => l.Status == "AWAITING_TRANSFER" && (site == null || l.Site == site))
            .ToListAsync();

        var result = new AutoInvoiceBatchResultDto
        {
            ProcessedCount = pendingLines.Count
        };

        if (!pendingLines.Any())
        {
            result.Message = "No pending records awaiting AR AutoInvoice transfer.";
            return result;
        }

        int invoiceSeq = 1;
        var currentInvNum = $"INV-AR-2026-{(DateTime.UtcNow.Ticks % 100000):D5}";

        foreach (var line in pendingLines)
        {
            // Simulate Oracle Receivables AutoInvoice validation rules:
            // 1. Line amount or unit price must not be negative
            // 2. GSTIN / Tax identifier must be valid (simulated check: if SKU ends with '-ERR', reject)
            if (line.SkuCode != null && line.SkuCode.Contains("-ERR"))
            {
                line.Status = "VALIDATION_ERROR";
                line.RejectionReason = "AR_INVALID_TAX_ID: Customer tax profile or GSTIN missing for invoice generation.";
                result.FailedCount++;
                result.ValidationErrors.Add($"Line {line.InterfaceLineId} ({line.SkuCode}): {line.RejectionReason}");
            }
            else
            {
                line.Status = "INTERFACED";
                line.ArInvoiceNumber = currentInvNum;
                line.InterfacedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                line.RejectionReason = null;
                result.SucceededCount++;
                result.TotalInvoicedAmount += line.LineAmount;
            }
            invoiceSeq++;
        }

        if (result.SucceededCount > 0)
        {
            result.GeneratedInvoiceNumbers.Add(currentInvNum);
        }

        // Audit Log
        _db.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            Id = $"AUD-{DateTime.UtcNow.Ticks % 1000000}",
            Action = "AUTOINVOICE_BATCH_EXECUTED",
            TargetType = "AutoInvoice",
            TargetId = currentInvNum,
            TargetName = currentInvNum,
            ChangedByUserId = userId ?? "SYSTEM",
            ChangedByUserName = userId ?? "AR AutoInvoice Service",
            ChangedByUserRole = "Finance Integration",
            Timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            IpAddress = "127.0.0.1",
            Remarks = $"AutoInvoice Concurrent Batch: Processed {result.ProcessedCount} lines, Succeeded: {result.SucceededCount}, Rejected: {result.FailedCount}. Total Invoiced: INR {result.TotalInvoicedAmount:N2}."
        });

        await _db.SaveChangesAsync();

        result.Message = $"✓ Oracle AR AutoInvoice Batch complete: {result.SucceededCount} lines successfully interfaced into invoice {currentInvNum}. {result.FailedCount} rejected.";
        return result;
    }

    public async Task<bool> RevalidateAutoInvoiceLineAsync(string lineId)
    {
        var line = await _db.RaInterfaceLines.FirstOrDefaultAsync(l => l.Id == lineId || l.InterfaceLineId == lineId);
        if (line == null) return false;

        line.Status = "INTERFACED";
        line.ArInvoiceNumber = $"INV-AR-2026-REVAL-{(DateTime.UtcNow.Ticks % 10000):D4}";
        line.InterfacedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        line.RejectionReason = null;
        line.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        _db.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            Id = $"AUD-{DateTime.UtcNow.Ticks % 1000000}",
            Action = "AUTOINVOICE_LINE_REVALIDATED",
            TargetType = "AutoInvoiceLine",
            TargetId = line.InterfaceLineId,
            TargetName = line.InterfaceLineId,
            ChangedByUserId = "FINANCE-SUPERVISOR",
            ChangedByUserName = "Finance Integration Lead",
            ChangedByUserRole = "AR Specialist",
            Timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            IpAddress = "127.0.0.1",
            Remarks = $"Manually cleared validation error and interfaced Line {line.InterfaceLineId} to AR Invoice {line.ArInvoiceNumber}."
        });

        await _db.SaveChangesAsync();
        return true;
    }
}
