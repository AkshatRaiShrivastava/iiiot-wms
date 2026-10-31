using WmsBackend.Api.Models;

namespace WmsBackend.Api.Services.Interfaces;

public interface ISkillService
{
    Task<IEnumerable<SkillMaster>> GetAllSkillsAsync();
    Task<IEnumerable<UserSkillMapping>> GetAllUserSkillsAsync();
}
