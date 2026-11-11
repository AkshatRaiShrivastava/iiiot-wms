using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[Route("api/v1/skills")]
public class SkillsController : ApiControllerBase<SkillMaster>
{
    private readonly ISkillService _skillService;

    public SkillsController(IRepository<SkillMaster> repository, ISkillService skillService) : base(repository)
    {
        _skillService = skillService;
    }

    protected override string GetEntityId(SkillMaster entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _skillService.GetAllSkillsAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/userSkills")]
public class UserSkillsController : ApiControllerBase<UserSkillMapping>
{
    private readonly ISkillService _skillService;

    public UserSkillsController(IRepository<UserSkillMapping> repository, ISkillService skillService) : base(repository)
    {
        _skillService = skillService;
    }

    protected override string GetEntityId(UserSkillMapping entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _skillService.GetAllUserSkillsAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/employee-skills")]
[Route("api/v1/employeeSkills")]
public class EmployeeSkillsController : ApiControllerBase<EmployeeSkillItem>
{
    public EmployeeSkillsController(IRepository<EmployeeSkillItem> repository) : base(repository)
    {
    }

    protected override string GetEntityId(EmployeeSkillItem entity) => entity.Id;
}
