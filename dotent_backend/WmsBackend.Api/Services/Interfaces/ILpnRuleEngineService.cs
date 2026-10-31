using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface ILpnRuleEngineService
{
    Task<List<string>> GenerateLpnsAsync(string? facilityCode, string? containerType, string? storageSubtype, int count);
    Task<string> GenerateSingleLpnAsync(string? facilityCode, string? containerType, string? storageSubtype);
    Task<LpnRulePreviewDto> PreviewLpnRuleAsync(string? facilityCode, string? containerType, string? storageSubtype);
}
