using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;

namespace WmsBackend.Api.Controllers;

[ApiController]
[Route("api/location-master")]
[Route("api/v1/location-master")]
public class LocationMasterController : ControllerBase
{
    private readonly WmsDbContext _context;

    public LocationMasterController(WmsDbContext context)
    {
        _context = context;
    }

    // 1. Warehouse Organizations
    [HttpGet("organizations")]
    public async Task<ActionResult<IEnumerable<WarehouseOrganization>>> GetOrganizations()
    {
        return await _context.WarehouseOrganizations.ToListAsync();
    }

    [HttpPost("organizations")]
    public async Task<ActionResult<WarehouseOrganization>> SaveOrganization([FromBody] WarehouseOrganization org)
    {
        if (string.IsNullOrEmpty(org.Id))
        {
            org.Id = Guid.NewGuid().ToString("N")[..8];
            _context.WarehouseOrganizations.Add(org);
        }
        else
        {
            var existing = await _context.WarehouseOrganizations.FindAsync(org.Id);
            if (existing == null) _context.WarehouseOrganizations.Add(org);
            else _context.Entry(existing).CurrentValues.SetValues(org);
        }
        await _context.SaveChangesAsync();
        return Ok(org);
    }

    // 2. Subinventories
    [HttpGet("subinventories")]
    public async Task<ActionResult<IEnumerable<Subinventory>>> GetSubinventories()
    {
        return await _context.Subinventories.ToListAsync();
    }

    [HttpPost("subinventories")]
    public async Task<ActionResult<Subinventory>> SaveSubinventory([FromBody] Subinventory sub)
    {
        if (string.IsNullOrEmpty(sub.Id))
        {
            sub.Id = Guid.NewGuid().ToString("N")[..8];
            _context.Subinventories.Add(sub);
        }
        else
        {
            var existing = await _context.Subinventories.FindAsync(sub.Id);
            if (existing == null) _context.Subinventories.Add(sub);
            else _context.Entry(existing).CurrentValues.SetValues(sub);
        }
        await _context.SaveChangesAsync();
        return Ok(sub);
    }

    // 3. Zones & Storage Lines
    [HttpGet("zones")]
    public async Task<ActionResult<IEnumerable<ZoneStorageLine>>> GetZones()
    {
        return await _context.ZoneStorageLines.ToListAsync();
    }

    [HttpPost("zones")]
    public async Task<ActionResult<ZoneStorageLine>> SaveZone([FromBody] ZoneStorageLine zone)
    {
        if (string.IsNullOrEmpty(zone.Id))
        {
            zone.Id = Guid.NewGuid().ToString("N")[..8];
            _context.ZoneStorageLines.Add(zone);
        }
        else
        {
            var existing = await _context.ZoneStorageLines.FindAsync(zone.Id);
            if (existing == null) _context.ZoneStorageLines.Add(zone);
            else _context.Entry(existing).CurrentValues.SetValues(zone);
        }
        await _context.SaveChangesAsync();
        return Ok(zone);
    }

    // 4. Aisles & Racks
    [HttpGet("aisle-racks")]
    public async Task<ActionResult<IEnumerable<AisleRack>>> GetAisleRacks()
    {
        return await _context.AisleRacks.ToListAsync();
    }

    [HttpPost("aisle-racks")]
    public async Task<ActionResult<AisleRack>> SaveAisleRack([FromBody] AisleRack ar)
    {
        if (string.IsNullOrEmpty(ar.Id))
        {
            ar.Id = Guid.NewGuid().ToString("N")[..8];
            _context.AisleRacks.Add(ar);
        }
        else
        {
            var existing = await _context.AisleRacks.FindAsync(ar.Id);
            if (existing == null) _context.AisleRacks.Add(ar);
            else _context.Entry(existing).CurrentValues.SetValues(ar);
        }
        await _context.SaveChangesAsync();
        return Ok(ar);
    }

    // 5. Rack Levels & Layers
    [HttpGet("rack-layers")]
    public async Task<ActionResult<IEnumerable<RackLayer>>> GetRackLayers()
    {
        return await _context.RackLayers.ToListAsync();
    }

    [HttpPost("rack-layers")]
    public async Task<ActionResult<RackLayer>> SaveRackLayer([FromBody] RackLayer rl)
    {
        if (string.IsNullOrEmpty(rl.Id))
        {
            rl.Id = Guid.NewGuid().ToString("N")[..8];
            _context.RackLayers.Add(rl);
        }
        else
        {
            var existing = await _context.RackLayers.FindAsync(rl.Id);
            if (existing == null) _context.RackLayers.Add(rl);
            else _context.Entry(existing).CurrentValues.SetValues(rl);
        }
        await _context.SaveChangesAsync();
        return Ok(rl);
    }

    // 6. Stock Locators
    [HttpGet("locators")]
    public async Task<ActionResult<IEnumerable<StockLocator>>> GetLocators()
    {
        return await _context.StockLocators.ToListAsync();
    }

    [HttpPost("locators")]
    public async Task<ActionResult<StockLocator>> SaveLocator([FromBody] StockLocator loc)
    {
        if (string.IsNullOrEmpty(loc.Id))
        {
            loc.Id = Guid.NewGuid().ToString("N")[..8];
            _context.StockLocators.Add(loc);
        }
        else
        {
            var existing = await _context.StockLocators.FindAsync(loc.Id);
            if (existing == null) _context.StockLocators.Add(loc);
            else _context.Entry(existing).CurrentValues.SetValues(loc);
        }
        await _context.SaveChangesAsync();
        return Ok(loc);
    }

    // 7. Location Hierarchies & Micro-Tracking
    [HttpGet("hierarchies")]
    public async Task<ActionResult<IEnumerable<LocationHierarchyRecord>>> GetHierarchies()
    {
        return await _context.LocationHierarchies.ToListAsync();
    }

    [HttpPost("hierarchies")]
    public async Task<ActionResult<LocationHierarchyRecord>> SaveHierarchy([FromBody] LocationHierarchyRecord hier)
    {
        if (string.IsNullOrEmpty(hier.Id))
        {
            hier.Id = Guid.NewGuid().ToString("N")[..8];
            _context.LocationHierarchies.Add(hier);
        }
        else
        {
            var existing = await _context.LocationHierarchies.FindAsync(hier.Id);
            if (existing == null) _context.LocationHierarchies.Add(hier);
            else _context.Entry(existing).CurrentValues.SetValues(hier);
        }
        await _context.SaveChangesAsync();
        return Ok(hier);
    }

    // Delete endpoint for any location setup record
    [HttpDelete("{type}/{id}")]
    public async Task<IActionResult> DeleteMasterRecord(string type, string id)
    {
        switch (type.ToLower())
        {
            case "organizations":
                var org = await _context.WarehouseOrganizations.FindAsync(id);
                if (org != null) _context.WarehouseOrganizations.Remove(org);
                break;
            case "subinventories":
                var sub = await _context.Subinventories.FindAsync(id);
                if (sub != null) _context.Subinventories.Remove(sub);
                break;
            case "zones":
                var z = await _context.ZoneStorageLines.FindAsync(id);
                if (z != null) _context.ZoneStorageLines.Remove(z);
                break;
            case "aisle-racks":
                var ar = await _context.AisleRacks.FindAsync(id);
                if (ar != null) _context.AisleRacks.Remove(ar);
                break;
            case "rack-layers":
                var rl = await _context.RackLayers.FindAsync(id);
                if (rl != null) _context.RackLayers.Remove(rl);
                break;
            case "locators":
                var loc = await _context.StockLocators.FindAsync(id);
                if (loc != null) _context.StockLocators.Remove(loc);
                break;
            case "hierarchies":
                var h = await _context.LocationHierarchies.FindAsync(id);
                if (h != null) _context.LocationHierarchies.Remove(h);
                break;
            default:
                return BadRequest("Invalid location master type.");
        }

        await _context.SaveChangesAsync();
        return Ok(new { message = $"Deleted {type} record {id} successfully." });
    }
}
