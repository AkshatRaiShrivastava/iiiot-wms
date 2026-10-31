using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IRtvService
{
    // Step 1: Inventory Isolation & Subinventory Transfer
    Task<FuaItem?> TransferToQuarantineAsync(QuarantineTransferDto dto, string userId, string userName, string userRole);

    // Step 2 & 3: Authorize RTV Order & Issue Financial Debit Note
    Task<WmsRtvOrder> CreateRtvOrderAsync(CreateRtvOrderDto dto, string userId, string userName, string userRole);
    Task<List<WmsRtvOrder>> GetRtvOrdersAsync(string? status, string? supplierId, string? poNumber);
    Task<WmsRtvOrder?> GetRtvOrderByIdAsync(string id);

    // Step 3: RF Mobile RTV Picking
    Task<List<WmsRtvPickTask>> GetRtvPickTasksAsync(string? status, string? orderId);
    Task<WmsRtvPickTask?> ConfirmRtvPickAsync(RtvPickConfirmDto dto, string userId, string userName, string userRole);

    // Step 4: Staging, Packing & Shipping Confirm (Outbound Dock Dispatch)
    Task<WmsRtvOrder?> ConfirmRtvShipDispatchAsync(string rtvOrderId, RtvShipConfirmDto dto, string userId, string userName, string userRole);

    // Step 5: Financial Reconciliation (Closing with Vendor Credit Note)
    Task<WmsRtvOrder?> ReconcileCreditNoteAsync(string rtvOrderId, RtvCreditReconciliationDto dto, string userId, string userName, string userRole);
}
