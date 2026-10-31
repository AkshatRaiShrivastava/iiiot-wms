using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IQaRejectionService
{
    Task<List<WmsQaRejectionDetail>> GetRejectionsAsync(string? grnId, string? skuCode, string? status);
    Task<WmsQaRejectionDetail?> GetByIdAsync(string id);
    Task<WmsQaRejectionDetail> CreateRejectionAsync(WmsQaRejectionDetail entity);
    Task<WmsQaRejectionDetail?> UpdateStatusAsync(string id, string newStatus, string? remarks);
    Task<QcDispositionRecord?> RouteToDispositionAsync(string rejectionId, string action, string reason, string site, string userId, string userName);
}
