using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class RtvService : IRtvService
{
    private readonly WmsDbContext _db;
    private readonly IInventoryTransactionService _txnService;
    private readonly IInAppNotificationService _notificationService;

    public RtvService(
        WmsDbContext db, 
        IInventoryTransactionService txnService, 
        IInAppNotificationService notificationService)
    {
        _db = db;
        _txnService = txnService;
        _notificationService = notificationService;
    }

    // Step 1: Inventory Isolation & Subinventory Transfer
    public async Task<FuaItem?> TransferToQuarantineAsync(QuarantineTransferDto dto, string userId, string userName, string userRole)
    {
        var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Id == dto.FuaId || f.Code == dto.LpnNumber);
        if (fua == null) return null;

        string prevZone = fua.Zone;
        string prevBin = fua.BinLocation;
        string prevStatus = fua.Status;

        fua.Zone = "ZN-QUAR";
        fua.BinLocation = dto.TargetQuarantineBin;
        fua.Status = "RTV_HOLD";

        await _db.SaveChangesAsync();

        // Immutable Ledger Entry for Subinventory Transfer
        await _txnService.LogTransactionAsync(new WmsInventoryTransactionHistory
        {
            Id = Guid.NewGuid().ToString(),
            TransactionNumber = $"TXN-QUAR-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}",
            TransactionDate = DateTime.UtcNow.ToString("o"),
            TransactionType = "SUBINVENTORY_TRANSFER",
            WarehouseId = dto.WarehouseId,
            WarehouseName = fua.Site,
            SkuCode = fua.SkuCode,
            SkuName = fua.SkuDescription,
            BatchNumber = fua.Lot,
            LpnNumber = fua.Code,
            FromZone = prevZone,
            FromBin = prevBin,
            ToZone = "ZN-QUAR",
            ToBin = dto.TargetQuarantineBin,
            FromStatus = prevStatus,
            ToStatus = "RTV_HOLD",
            BeforeQty = fua.Qty,
            DeltaQty = 0,
            AfterQty = fua.Qty,
            Uom = fua.Uom,
            ReferenceDocType = "QUARANTINE_TRANSFER",
            ReferenceDocNumber = fua.Code,
            ReasonCode = "QUARANTINE_ISOLATION",
            ReasonRemarks = $"[{dto.DefectCategory}] {dto.Reason}",
            TransactedByUserId = userId,
            TransactedByUserName = userName,
            TransactedByUserRole = userRole,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
        });

        return fua;
    }

    // Step 2 & 3: Authorize RTV Order & Issue Financial Debit Note
    public async Task<WmsRtvOrder> CreateRtvOrderAsync(CreateRtvOrderDto dto, string userId, string userName, string userRole)
    {
        string rtvId = Guid.NewGuid().ToString();
        string rtvNumber = $"RTV-{DateTime.UtcNow.Year}-{Random.Shared.Next(1000, 9999)}";

        double totalQty = dto.Lines.Sum(l => l.Quantity);
        double totalAmt = dto.Lines.Sum(l => l.Quantity * l.UnitPrice);

        var order = new WmsRtvOrder
        {
            Id = rtvId,
            RtvNumber = rtvNumber,
            VendorRmaNumber = dto.VendorRmaNumber,
            SupplierClientId = dto.SupplierClientId,
            SupplierName = dto.SupplierName,
            SupplierEmail = dto.SupplierEmail,
            PoNumber = dto.PoNumber,
            GrnNumber = dto.GrnNumber,
            WarehouseId = dto.WarehouseId,
            Site = dto.Site,
            TotalItemsCount = dto.Lines.Count,
            TotalQuantity = totalQty,
            TotalAmount = totalAmt,
            Status = "RTV_AUTHORIZED",
            CarrierName = dto.CarrierName,
            Remarks = dto.Remarks,
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            CreatedBy = userId
        };

        // 1. Generate Accounting Debit Note (Financial Lock against Supplier Balance)
        string dnId = "dn-" + Guid.NewGuid().ToString("N")[..8];
        string dnNumber = $"DN-RTV-{DateTime.UtcNow.Year}-{Random.Shared.Next(1000, 9999)}";
        double gstRate = 18.0;
        double gstAmt = totalAmt * (gstRate / 100.0);
        double totalDebit = totalAmt + gstAmt;

        var debitNote = new SupplierDebitNote
        {
            Id = dnId,
            DebitNoteNumber = dnNumber,
            PoId = dto.PoNumber ?? "PO-N/A",
            PoNumber = dto.PoNumber ?? "PO-N/A",
            GrnNumber = dto.GrnNumber,
            SupplierClientId = dto.SupplierClientId,
            SupplierName = dto.SupplierName,
            SupplierEmail = dto.SupplierEmail,
            IssueDate = DateTime.UtcNow.ToString("yyyy-MM-dd"),
            Site = dto.Site,
            TotalShortageQty = (int)Math.Round(totalQty),
            TaxableAmount = totalAmt,
            GstRatePct = gstRate,
            GstAmount = gstAmt,
            TotalDebitAmount = totalDebit,
            Status = "ISSUED",
            Remarks = $"Automated Debit Note for Return to Vendor {rtvNumber} (Vendor RMA: {dto.VendorRmaNumber})",
            CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
            CreatedBy = userId
        };

        order.DebitNoteId = dnId;
        order.DebitNoteNumber = dnNumber;

        _db.DebitNotes.Add(debitNote);
        _db.RtvOrders.Add(order);

        // 2. Add lines and generate RF Picking Tasks
        int lineIndex = 1;
        foreach (var lineDto in dto.Lines)
        {
            string lineId = Guid.NewGuid().ToString();
            var line = new WmsRtvLine
            {
                Id = lineId,
                RtvOrderId = rtvId,
                LineNumber = lineIndex++,
                FuaId = lineDto.FuaId,
                LpnNumber = lineDto.LpnNumber,
                SkuCode = lineDto.SkuCode,
                SkuName = lineDto.SkuName,
                LotNumber = lineDto.LotNumber,
                ExpiryDate = lineDto.ExpiryDate,
                Quantity = lineDto.Quantity,
                Uom = lineDto.Uom,
                UnitPrice = lineDto.UnitPrice,
                TotalAmount = lineDto.Quantity * lineDto.UnitPrice,
                SourceZone = lineDto.SourceZone,
                SourceBin = lineDto.SourceBin,
                DefectCategory = lineDto.DefectCategory,
                DefectRemarks = lineDto.DefectRemarks,
                PickStatus = "PENDING",
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };
            order.Lines.Add(line);

            // Create RF Mobile Picking Task
            var task = new WmsRtvPickTask
            {
                Id = Guid.NewGuid().ToString(),
                TaskNumber = $"TASK-RTV-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(1000, 9999)}",
                RtvOrderId = rtvId,
                RtvLineId = lineId,
                LpnNumber = lineDto.LpnNumber,
                QuarantineBin = lineDto.SourceBin,
                SkuCode = lineDto.SkuCode,
                Quantity = lineDto.Quantity,
                TargetStagingLocation = "STAGE-OUT-RTV",
                Status = "ASSIGNED",
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            };
            _db.RtvPickTasks.Add(task);
        }

        await _db.SaveChangesAsync();

        // 3. Publish Notification for Purchasing & Warehouse Floor
        try
        {
            await _notificationService.PublishAsync(
                title: $"📦 Return to Vendor {rtvNumber} Authorized",
                message: $"RTV Order {rtvNumber} authorized for {dto.SupplierName} (RMA: {dto.VendorRmaNumber}). Debit Note {dnNumber} generated.",
                category: "Outbound",
                notificationType: "RTV_AUTHORIZED",
                priority: "High",
                entityId: rtvId,
                entityType: "WmsRtvOrder",
                actionUrl: "/qc-disposition",
                targetSite: dto.Site);
        }
        catch { }

        return order;
    }

    public async Task<List<WmsRtvOrder>> GetRtvOrdersAsync(string? status, string? supplierId, string? poNumber)
    {
        var query = _db.RtvOrders
            .Include(o => o.Lines)
            .AsNoTracking()
            .Where(o => o.IsDeleted != true)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(o => o.Status == status);
        }
        if (!string.IsNullOrWhiteSpace(supplierId))
        {
            query = query.Where(o => o.SupplierClientId == supplierId);
        }
        if (!string.IsNullOrWhiteSpace(poNumber))
        {
            query = query.Where(o => o.PoNumber == poNumber);
        }

        return await query.OrderByDescending(o => o.CreatedAt).ToListAsync();
    }

    public async Task<WmsRtvOrder?> GetRtvOrderByIdAsync(string id)
    {
        return await _db.RtvOrders
            .Include(o => o.Lines)
            .FirstOrDefaultAsync(o => o.Id == id && o.IsDeleted != true);
    }

    // Step 3: RF Mobile RTV Picking
    public async Task<List<WmsRtvPickTask>> GetRtvPickTasksAsync(string? status, string? orderId)
    {
        var query = _db.RtvPickTasks.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(t => t.Status == status);
        }
        if (!string.IsNullOrWhiteSpace(orderId))
        {
            query = query.Where(t => t.RtvOrderId == orderId);
        }

        return await query.OrderByDescending(t => t.CreatedAt).ToListAsync();
    }

    public async Task<WmsRtvPickTask?> ConfirmRtvPickAsync(RtvPickConfirmDto dto, string userId, string userName, string userRole)
    {
        var task = await _db.RtvPickTasks.FirstOrDefaultAsync(t => t.Id == dto.TaskId);
        if (task == null) return null;

        // Barcode verification
        if (!string.Equals(task.LpnNumber.Trim(), dto.ScannedLpn.Trim(), StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException($"Scanned barcode '{dto.ScannedLpn}' does not match expected quarantine LPN '{task.LpnNumber}'.");
        }

        task.Status = "PICKED";
        task.TargetStagingLocation = dto.TargetStagingLocation;
        task.ConfirmedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        task.ConfirmedBy = userName;
        task.AssignedToUserId = userId;

        var line = await _db.RtvLines.FirstOrDefaultAsync(l => l.Id == task.RtvLineId);
        if (line != null)
        {
            line.PickStatus = "PICKED";
            line.PickedAt = task.ConfirmedAt;
            line.PickedBy = userName;
        }

        // Check if all lines for order are picked
        var allTasks = await _db.RtvPickTasks.Where(t => t.RtvOrderId == task.RtvOrderId).ToListAsync();
        if (allTasks.All(t => t.Status == "PICKED"))
        {
            var order = await _db.RtvOrders.FirstOrDefaultAsync(o => o.Id == task.RtvOrderId);
            if (order != null)
            {
                order.Status = "RTV_PICKED";
            }
        }

        await _db.SaveChangesAsync();
        return task;
    }

    // Step 4: Staging, Packing & Shipping Confirm (Outbound Dock Dispatch)
    public async Task<WmsRtvOrder?> ConfirmRtvShipDispatchAsync(string rtvOrderId, RtvShipConfirmDto dto, string userId, string userName, string userRole)
    {
        var order = await _db.RtvOrders.Include(o => o.Lines).FirstOrDefaultAsync(o => o.Id == rtvOrderId);
        if (order == null) return null;

        if (string.IsNullOrWhiteSpace(dto.ScannedDockDoor))
        {
            throw new ArgumentException("Dock door barcode scan is required for shipping confirmation.");
        }

        order.DockDoor = dto.ScannedDockDoor;
        order.CarrierName = dto.CarrierName ?? order.CarrierName;
        order.VehicleNumber = dto.VehicleNumber;
        order.TrackingNumber = dto.TrackingNumber;
        order.Status = "RTV_DISPATCHED";
        order.DispatchedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        order.DispatchedBy = userName;
        order.Remarks = string.IsNullOrEmpty(order.Remarks) ? dto.DispatchRemarks : $"{order.Remarks} | {dto.DispatchRemarks}";

        foreach (var line in order.Lines)
        {
            line.PickStatus = "DISPATCHED";

            // Physically decrement inventory balance in Fuas
            var fua = await _db.Fuas.FirstOrDefaultAsync(f => f.Id == line.FuaId || f.Code == line.LpnNumber);
            double prevQty = fua?.Qty ?? line.Quantity;
            double afterQty = 0;

            if (fua != null)
            {
                fua.Qty = Math.Max(0, fua.Qty - line.Quantity);
                afterQty = fua.Qty;
                if (fua.Qty <= 0)
                {
                    fua.Status = "DISPATCHED_TO_VENDOR";
                    fua.DispositionAction = "Returned to Vendor";
                    fua.DispositionDate = order.DispatchedAt;
                    fua.DispositionBy = userName;
                }
            }

            // Record RTV_DISPATCH in Transaction History Ledger
            await _txnService.LogTransactionAsync(new WmsInventoryTransactionHistory
            {
                Id = Guid.NewGuid().ToString(),
                TransactionNumber = $"TXN-DISP-{DateTime.UtcNow:yyyyMMdd}-{Random.Shared.Next(10000, 99999)}",
                TransactionDate = DateTime.UtcNow.ToString("o"),
                TransactionType = "RTV_DISPATCH",
                WarehouseId = order.WarehouseId,
                WarehouseName = order.Site,
                SkuCode = line.SkuCode,
                SkuName = line.SkuName,
                BatchNumber = line.LotNumber,
                LpnNumber = line.LpnNumber,
                FromZone = line.SourceZone,
                FromBin = line.SourceBin,
                ToZone = "OUTBOUND_DOCK",
                ToBin = dto.ScannedDockDoor,
                FromStatus = "RTV_HOLD",
                ToStatus = "DISPATCHED",
                BeforeQty = prevQty,
                DeltaQty = -line.Quantity,
                AfterQty = afterQty,
                Uom = line.Uom,
                ReferenceDocType = "RTV_ORDER",
                ReferenceDocNumber = order.RtvNumber,
                ReferenceLineId = line.Id,
                ReasonCode = "RETURN_TO_VENDOR",
                ReasonRemarks = $"RTV Dispatch to {order.SupplierName}. Vendor RMA: {order.VendorRmaNumber}. Carrier: {order.CarrierName} (Truck: {order.VehicleNumber})",
                TransactedByUserId = userId,
                TransactedByUserName = userName,
                TransactedByUserRole = userRole,
                CreatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss")
            });
        }

        // Mark associated RF pick tasks as DISPATCHED
        var tasks = await _db.RtvPickTasks.Where(t => t.RtvOrderId == rtvOrderId).ToListAsync();
        foreach (var t in tasks) t.Status = "DISPATCHED";

        await _db.SaveChangesAsync();
        return order;
    }

    // Step 5: Financial Reconciliation (Closing with Vendor Credit Note)
    public async Task<WmsRtvOrder?> ReconcileCreditNoteAsync(string rtvOrderId, RtvCreditReconciliationDto dto, string userId, string userName, string userRole)
    {
        var order = await _db.RtvOrders.FirstOrDefaultAsync(o => o.Id == rtvOrderId);
        if (order == null) return null;

        order.CreditNoteNumber = dto.CreditNoteNumber;
        order.CreditNoteAmount = dto.CreditNoteAmount;
        order.CreditNoteReceivedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        order.Status = "RTV_CLOSED";
        order.ClosedAt = order.CreditNoteReceivedAt;
        order.ClosedBy = userName;
        if (!string.IsNullOrEmpty(dto.SettlementRemarks))
        {
            order.Remarks = string.IsNullOrEmpty(order.Remarks) ? dto.SettlementRemarks : $"{order.Remarks} | {dto.SettlementRemarks}";
        }

        // Reconcile matching Debit Note
        if (!string.IsNullOrEmpty(order.DebitNoteId))
        {
            var dn = await _db.DebitNotes.FirstOrDefaultAsync(d => d.Id == order.DebitNoteId);
            if (dn != null)
            {
                dn.Status = "RECONCILED";
                dn.Remarks = $"{dn.Remarks} | Reconciled with Vendor Credit Note {dto.CreditNoteNumber} (₹{dto.CreditNoteAmount:N2}) on {order.ClosedAt}";
                dn.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
                dn.UpdatedBy = userName;
            }
        }

        await _db.SaveChangesAsync();
        return order;
    }
}
