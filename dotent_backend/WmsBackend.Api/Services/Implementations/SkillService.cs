using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Services.Implementations;

public class SkillService : ISkillService
{
    private readonly WmsDbContext _db;

    public SkillService(WmsDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<SkillMaster>> GetAllSkillsAsync()
    {
        return await _db.Skills.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<UserSkillMapping>> GetAllUserSkillsAsync()
    {
        return await _db.UserSkills.AsNoTracking().ToListAsync();
    }
}
