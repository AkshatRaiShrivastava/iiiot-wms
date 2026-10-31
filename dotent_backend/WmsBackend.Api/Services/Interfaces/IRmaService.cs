using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface IRmaService
{
    Task<List<WmsRmaHeader>> GetRmasAsync(string? status, string? clientId, string? warehouseId);
    Task<WmsRmaHeader?> GetRmaByIdAsync(string id);
    Task<WmsRmaHeader> CreateRmaAsync(WmsRmaHeader header);
    Task<WmsRmaHeader?> ApproveRmaAsync(string id, string authorizedBy);
    Task<WmsRmaHeader?> ReceiveRmaAsync(string id, RmaReceiveRequestDto dto, string userId, string userName, string userRole);
    Task<WmsRmaLine?> DispositionRmaLineAsync(string lineId, string dispositionAction, string? notes);
}
