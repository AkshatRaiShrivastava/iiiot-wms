using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/superuser")]
[Route("api/v1/superuser")]
public class SuperuserController : ControllerBase
{
    private readonly WmsDbContext _context;

    public SuperuserController(WmsDbContext context)
    {
        _context = context;
    }

    // --- 0. SINGLETON ROOT SUPERUSER (ONE TIME SETUP ONLY) ---
    [HttpGet("root-superuser")]
    public async Task<ActionResult<RootSuperuser>> GetRootSuperuser()
    {
        var root = await _context.RootSuperusers.FirstOrDefaultAsync();
        if (root == null)
        {
            // Seed default singleton if not yet present
            root = new RootSuperuser
            {
                Id = "ROOT-SUPERUSER",
                Username = "root.superuser",
                FullName = "Vikram Sharma (Root Superuser)",
                Email = "superuser@cfslogistics.com",
                Phone = "+91 98200 88990",
                Role = "Root Global Superuser (Singleton)",
                IsConfigured = true,
                ConfiguredAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                LastLoginAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
                SecurityTokenId = "SEC-ROOT-001",
                Status = "Active"
            };
            _context.RootSuperusers.Add(root);
            await _context.SaveChangesAsync();
        }
        return Ok(root);
    }

    [HttpPost("setup-root-superuser")]
    public async Task<ActionResult<RootSuperuser>> SetupRootSuperuser([FromBody] RootSuperuser request)
    {
        var existingConfigured = await _context.RootSuperusers.FirstOrDefaultAsync(r => r.IsConfigured);
        if (existingConfigured != null)
        {
            return BadRequest(new
            {
                message = "CRITICAL: The Superuser has already been set up. The system allows only ONE Superuser and it can be configured one-time only.",
                rootSuperuser = existingConfigured
            });
        }

        var root = await _context.RootSuperusers.FirstOrDefaultAsync() ?? new RootSuperuser();
        root.Id = "ROOT-SUPERUSER";
        root.Username = !string.IsNullOrWhiteSpace(request.Username) ? request.Username : "root.superuser";
        root.FullName = !string.IsNullOrWhiteSpace(request.FullName) ? request.FullName : "Vikram Sharma (Super Root)";
        root.Email = !string.IsNullOrWhiteSpace(request.Email) ? request.Email : "superuser@cfslogistics.com";
        root.Phone = request.Phone ?? "+91 98200 88990";
        root.Role = "Root Global Superuser (Singleton)";
        root.IsConfigured = true;
        root.ConfiguredAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        root.SecurityTokenId = $"SEC-ROOT-{Guid.NewGuid().ToString("N")[..6].ToUpper()}";
        root.Status = "Active";

        if (await _context.RootSuperusers.AnyAsync(r => r.Id == root.Id))
        {
            _context.Entry(root).State = EntityState.Modified;
        }
        else
        {
            _context.RootSuperusers.Add(root);
        }

        // Keep Users and UserProfiles in sync
        var rootUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == "usr-00" || u.Username == "root.superuser");
        if (rootUser != null)
        {
            rootUser.Name = root.FullName;
            rootUser.Email = root.Email;
            rootUser.Phone = root.Phone;
            rootUser.CompanyId = "ALL";
            rootUser.WarehouseId = "ALL";
            _context.Entry(rootUser).State = EntityState.Modified;
        }

        var rootProfile = await _context.UserProfiles.FirstOrDefaultAsync(p => p.Id == "prof-00" || p.Username == "root.superuser");
        if (rootProfile != null)
        {
            rootProfile.Name = root.FullName;
            rootProfile.Email = root.Email;
            rootProfile.Phone = root.Phone;
            rootProfile.CompanyId = "ALL";
            rootProfile.CompanyName = "All Holding Companies (Global Apex)";
            rootProfile.WarehouseId = "ALL";
            _context.Entry(rootProfile).State = EntityState.Modified;
        }

        await _context.SaveChangesAsync();
        return Ok(root);
    }

    [HttpPut("root-superuser")]
    [HttpPut("root-superuser/{id}")]
    public async Task<ActionResult<RootSuperuser>> UpdateRootSuperuser([FromBody] RootSuperuser request)
    {
        var root = await _context.RootSuperusers.FirstOrDefaultAsync();
        if (root == null)
        {
            return NotFound("Root superuser not found.");
        }

        // Only allow updating contact information; preserve singleton ID and permanent Root role
        if (!string.IsNullOrWhiteSpace(request.FullName)) root.FullName = request.FullName;
        if (!string.IsNullOrWhiteSpace(request.Email)) root.Email = request.Email;
        if (!string.IsNullOrWhiteSpace(request.Phone)) root.Phone = request.Phone;
        root.UpdatedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");

        root.Username = "root.superuser";

        // Sync to Users and UserProfiles tables
        var rootUser = await _context.Users.FirstOrDefaultAsync(u => u.Id == "usr-00" || u.Username == "root.superuser" || u.Username == "superuser");
        if (rootUser != null)
        {
            if (!string.IsNullOrWhiteSpace(request.FullName)) rootUser.Name = request.FullName;
            if (!string.IsNullOrWhiteSpace(request.Email)) rootUser.Email = request.Email;
            if (!string.IsNullOrWhiteSpace(request.Phone)) rootUser.Phone = request.Phone;
            rootUser.Username = "root.superuser";
            rootUser.CompanyId = "ALL";
            rootUser.WarehouseId = "ALL";
            _context.Entry(rootUser).State = EntityState.Modified;
        }

        var rootProfile = await _context.UserProfiles.FirstOrDefaultAsync(p => p.Id == "prof-00" || p.Username == "root.superuser" || p.Username == "superuser");
        if (rootProfile != null)
        {
            if (!string.IsNullOrWhiteSpace(request.FullName)) rootProfile.Name = request.FullName;
            if (!string.IsNullOrWhiteSpace(request.Email)) rootProfile.Email = request.Email;
            if (!string.IsNullOrWhiteSpace(request.Phone)) rootProfile.Phone = request.Phone;
            rootProfile.Username = "root.superuser";
            rootProfile.CompanyId = "ALL";
            rootProfile.CompanyName = "All Holding Companies (Global Apex)";
            rootProfile.WarehouseId = "ALL";
            _context.Entry(rootProfile).State = EntityState.Modified;
        }

        await _context.SaveChangesAsync();
        return Ok(root);
    }

    // --- 1. PARENT COMPANIES DIRECTORY ---
    [HttpGet("companies")]
    public async Task<ActionResult<IEnumerable<ParentCompany>>> GetParentCompanies()
    {
        return await _context.ParentCompanies.ToListAsync();
    }

    [HttpPost("companies")]
    public async Task<ActionResult<ParentCompany>> SaveParentCompany([FromBody] ParentCompany company)
    {
        if (string.IsNullOrEmpty(company.Id))
        {
            company.Id = Guid.NewGuid().ToString("N")[..8];
            _context.ParentCompanies.Add(company);
        }
        else
        {
            var existing = await _context.ParentCompanies.FindAsync(company.Id);
            if (existing == null)
            {
                _context.ParentCompanies.Add(company);
            }
            else
            {
                _context.Entry(existing).CurrentValues.SetValues(company);
            }
        }
        await _context.SaveChangesAsync();
        return Ok(company);
    }

    [HttpDelete("companies/{id}")]
    public async Task<IActionResult> DeleteParentCompany(string id)
    {
        var company = await _context.ParentCompanies.FindAsync(id);
        if (company == null) return NotFound("Parent company not found.");

        company.IsDeleted = true;
        company.Status = "Inactive";
        company.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _context.Entry(company).State = EntityState.Modified;
        await _context.SaveChangesAsync();
        return Ok(new { message = $"Parent company {id} deactivated (soft-deleted) successfully." });
    }

    // --- 2. ADMIN SCOPE GOVERNANCE (FACILITY-SPECIFIC DELEGATED ADMINS) ---
    [HttpGet("admin-scopes")]
    public async Task<ActionResult<IEnumerable<AdminScopeAssignment>>> GetAdminScopeAssignments()
    {
        return await _context.AdminScopeAssignments.ToListAsync();
    }

    [HttpPost("admin-scopes")]
    public async Task<ActionResult<AdminScopeAssignment>> SaveAdminScopeAssignment([FromBody] AdminScopeAssignment assignment)
    {
        // Enforce Singleton Superuser: Prevent creating multiple global superusers
        if (assignment.ScopeType == "ALL_WAREHOUSES" && !string.IsNullOrEmpty(assignment.Role) && assignment.Role.Contains("Superuser", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                message = "Superuser is a singleton (1 only). Additional administrators must be provisioned as Facility Admins (Scope: Specific Warehouse) assigned to a child warehouse."
            });
        }

        if (string.IsNullOrEmpty(assignment.Id))
        {
            assignment.Id = Guid.NewGuid().ToString("N")[..8];
            _context.AdminScopeAssignments.Add(assignment);
        }
        else
        {
            var existing = await _context.AdminScopeAssignments.FindAsync(assignment.Id);
            if (existing == null)
            {
                _context.AdminScopeAssignments.Add(assignment);
            }
            else
            {
                _context.Entry(existing).CurrentValues.SetValues(assignment);
            }
        }
        await _context.SaveChangesAsync();
        return Ok(assignment);
    }

    [HttpDelete("admin-scopes/{id}")]
    public async Task<IActionResult> DeleteAdminScopeAssignment(string id)
    {
        var assignment = await _context.AdminScopeAssignments.FindAsync(id);
        if (assignment == null) return NotFound("Admin scope assignment not found.");

        assignment.IsDeleted = true;
        assignment.Status = "Inactive";
        assignment.DeletedAt = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss");
        _context.Entry(assignment).State = EntityState.Modified;
        await _context.SaveChangesAsync();
        return Ok(new { message = $"Admin scope assignment {id} deactivated (soft-deleted) successfully." });
    }
}
