using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public class AuthController : ControllerBase
{
    private readonly WmsDbContext _context;

    public AuthController(WmsDbContext context)
    {
        _context = context;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Username))
        {
            return BadRequest(new { success = false, message = "Username is required." });
        }

        var user = await _context.UserProfiles
            .FirstOrDefaultAsync(u => u.Username.ToLower() == request.Username.Trim().ToLower());

        if (user == null)
        {
            var selectedRole = !string.IsNullOrWhiteSpace(request.Role) ? request.Role : "Administrator";
            var selectedSite = !string.IsNullOrWhiteSpace(request.Site) ? request.Site : "CFS Bhiwandi";
            
            user = new UserProfile
            {
                Id = $"usr-{DateTime.UtcNow.Ticks.ToString()[^6..]}",
                Username = request.Username.Trim(),
                Name = request.Username.Contains('.') 
                    ? string.Join(" ", request.Username.Split('.').Select(s => s.Length > 0 ? char.ToUpper(s[0]) + s[1..] : s))
                    : request.Username.ToUpper(),
                Role = selectedRole,
                Site = selectedSite,
                Avatar = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
                Email = $"{request.Username}@iiotinfotech.com",
                Phone = "+91 98200 88990",
                TfaEnabled = true,
                IsActive = true,
                CreatedAt = DateTime.UtcNow.ToString("o"),
                LastLoginAt = DateTime.UtcNow.ToString("o")
            };

            _context.UserProfiles.Add(user);
            await _context.SaveChangesAsync();
        }
        else
        {
            if (!string.IsNullOrWhiteSpace(request.Role)) user.Role = request.Role;
            if (!string.IsNullOrWhiteSpace(request.Site)) user.Site = request.Site;
            user.LastLoginAt = DateTime.UtcNow.ToString("o");
            await _context.SaveChangesAsync();
        }

        var response = new LoginResponse
        {
            Success = true,
            Message = "Authentication successful.",
            Token = $"wms-jwt-token-{Guid.NewGuid():N}"[..24],
            User = user
        };

        return Ok(response);
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        return Ok(new { success = true, message = "Logout successful." });
    }

    [HttpGet("me")]
    public async Task<IActionResult> GetCurrentUser([FromQuery] string username)
    {
        if (string.IsNullOrWhiteSpace(username))
            return BadRequest(new { success = false, message = "Username parameter is required." });

        var user = await _context.UserProfiles
            .FirstOrDefaultAsync(u => u.Username.ToLower() == username.Trim().ToLower());

        if (user == null)
            return NotFound(new { success = false, message = "User not found." });

        return Ok(new { success = true, user });
    }
}
