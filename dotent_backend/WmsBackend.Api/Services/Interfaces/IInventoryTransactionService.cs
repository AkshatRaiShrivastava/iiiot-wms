using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IInventoryTransactionService
{
    Task<WmsInventoryTransactionHistory> LogTransactionAsync(WmsInventoryTransactionHistory txn);
    Task<WmsInventoryTransactionHistory> RecordDesktopAdjustmentAsync(DesktopInventoryAdjustmentDto dto, string userId, string userName, string userRole);
    Task<List<WmsInventoryTransactionHistory>> GetTransactionsAsync(string? skuCode, string? docType, string? docNumber, string? warehouseId, int page = 1, int pageSize = 50);
    Task<WmsInventoryTransactionHistory?> ReverseTransactionAsync(string transactionId, string reasonRemarks, string userId, string userName, string userRole);
}
