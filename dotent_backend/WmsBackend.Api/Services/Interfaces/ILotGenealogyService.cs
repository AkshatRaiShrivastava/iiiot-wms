using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface ILotGenealogyService
{
    Task<List<WmsLotGenealogy>> SplitLotAsync(LotSplitRequestDto dto, string userId, string userName, string userRole);
    Task<WmsLotGenealogy> MergeLotsAsync(LotMergeRequestDto dto, string userId, string userName, string userRole);
    Task<LotGenealogyTraceResultDto> TraceLotAsync(string lotNumber);
    Task<List<WmsLotGenealogy>> GetGenealogyHistoryAsync(string? lotNumber, string? skuCode, string? type, int page = 1, int pageSize = 50);
}
