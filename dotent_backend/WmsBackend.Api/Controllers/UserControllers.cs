using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Dtos;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[Route("api/v1/userAccounts")]
public class UsersController : ApiControllerBase<User>
{
    private readonly IUserService _userService;

    public UsersController(IRepository<User> repository, IUserService userService) : base(repository)
    {
        _userService = userService;
    }

    protected override string GetEntityId(User entity) => entity.Id;

    [HttpPost]
    public override async Task<IActionResult> Create([FromBody] User entity)
    {
        if (entity == null) return BadRequest(new { message = "Invalid user payload" });
        try
        {
            var created = await _userService.CreateUserAccountAsync(entity);
            return Ok(new { data = created });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public override async Task<IActionResult> Delete(string id)
    {
        var deleted = await _userService.SoftDeleteAccountAsync(id);
        if (!deleted)
        {
            return NotFound(new { message = $"User with ID {id} not found." });
        }
        return Ok(new { success = true, message = "User account deactivated (soft-deleted)." });
    }
}

[Route("api/v1/userGroups")]
public class UserGroupsController : ApiControllerBase<UserGroup>
{
    public UserGroupsController(IRepository<UserGroup> repository) : base(repository) { }
    protected override string GetEntityId(UserGroup entity) => entity.Id;
}

[Route("api/v1/users")]
public class UserProfilesController : ApiControllerBase<UserProfile>
{
    private readonly IUserService _userService;

    public UserProfilesController(IRepository<UserProfile> repository, IUserService userService) : base(repository)
    {
        _userService = userService;
    }

    protected override string GetEntityId(UserProfile entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var profiles = await _userService.GetAllProfilesAsync();
        return Ok(new { data = profiles });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var profile = await _userService.GetProfileByIdAsync(id);
        if (profile == null)
        {
            return NotFound(new { message = $"UserProfile with ID {id} not found." });
        }
        return Ok(new { data = profile });
    }

    [HttpPost]
    public override async Task<IActionResult> Create([FromBody] UserProfile entity)
    {
        if (entity == null) return BadRequest(new { message = "Invalid profile payload" });
        try
        {
            var created = await _userService.CreateUserWithProfileAsync(entity);
            return Ok(new { data = created });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("bulk")]
    public async Task<IActionResult> BulkCreate([FromBody] List<BulkUserDto> dtos)
    {
        var result = await _userService.BulkCreateUsersAsync(dtos);
        if (!result.Success)
        {
            return BadRequest(new { success = false, message = result.Message, count = 0 });
        }
        return Ok(new { success = true, count = result.Count, data = result.Data });
    }

    [HttpDelete("{id}")]
    public override async Task<IActionResult> Delete(string id)
    {
        var deleted = await _userService.SoftDeleteProfileAsync(id);
        if (!deleted)
        {
            return NotFound(new { message = $"UserProfile with ID {id} not found." });
        }
        return Ok(new { success = true, message = "User profile deactivated (soft-deleted)." });
    }
}

[Route("api/v1/roles")]
public class RolesController : ApiControllerBase<RoleMaster>
{
    private readonly ISecurityLogService _securityLogService;

    public RolesController(IRepository<RoleMaster> repository, ISecurityLogService securityLogService) : base(repository)
    {
        _securityLogService = securityLogService;
    }

    protected override string GetEntityId(RoleMaster entity) => entity.Id;

    [HttpPost]
    public override async Task<IActionResult> Create([FromBody] RoleMaster entity)
    {
        var result = await base.Create(entity);
        if (result is OkObjectResult or CreatedAtActionResult)
        {
            await _securityLogService.LogSecurityAuditAsync(
                action: "ROLE_CREATED",
                targetType: "Role",
                targetId: entity.Id,
                targetName: entity.Name,
                newValueJson: System.Text.Json.JsonSerializer.Serialize(entity),
                remarks: $"Role '{entity.Name}' created with {entity.Permissions?.Count ?? 0} module permissions",
                userId: Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01",
                userName: Request.Headers["X-User-Name"].FirstOrDefault() ?? "Administrator",
                userRole: Request.Headers["X-User-Role"].FirstOrDefault() ?? "Superuser",
                ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString()
            );
        }
        return result;
    }

    [HttpPut("{id}")]
    public override async Task<IActionResult> Update(string id, [FromBody] RoleMaster entity)
    {
        var existing = await _repository.GetByIdAsync(id);
        var oldJson = existing != null ? System.Text.Json.JsonSerializer.Serialize(existing) : null;

        var result = await base.Update(id, entity);
        if (result is OkObjectResult)
        {
            await _securityLogService.LogSecurityAuditAsync(
                action: "ROLE_PERMISSIONS_MODIFIED",
                targetType: "Role",
                targetId: id,
                targetName: entity.Name,
                oldValueJson: oldJson,
                newValueJson: System.Text.Json.JsonSerializer.Serialize(entity),
                remarks: $"Permissions modified for role '{entity.Name}'",
                userId: Request.Headers["X-User-Id"].FirstOrDefault() ?? "usr-01",
                userName: Request.Headers["X-User-Name"].FirstOrDefault() ?? "Administrator",
                userRole: Request.Headers["X-User-Role"].FirstOrDefault() ?? "Superuser",
                ipAddress: HttpContext.Connection.RemoteIpAddress?.ToString()
            );
        }
        return result;
    }
}
