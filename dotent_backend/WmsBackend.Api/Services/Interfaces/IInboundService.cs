using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IInboundService
{
    Task<IEnumerable<GrnItem>> GetAllGrnsAsync();
    Task<GrnItem?> GetGrnByIdAsync(string id);
    Task<IEnumerable<PurchaseOrder>> GetAllPurchaseOrdersAsync();
    Task<PurchaseOrder?> GetPurchaseOrderByIdAsync(string id);
    Task<IEnumerable<AsnNotice>> GetAllAsnNoticesAsync();
    Task<AsnNotice?> GetAsnNoticeByIdAsync(string id);
}
