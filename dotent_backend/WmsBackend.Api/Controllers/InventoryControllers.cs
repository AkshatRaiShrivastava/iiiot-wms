using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[Route("api/v1/clients")]
public class ClientsController : ApiControllerBase<ClientCompany>
{
    public ClientsController(IRepository<ClientCompany> repository) : base(repository) { }
    protected override string GetEntityId(ClientCompany entity) => entity.Id;
}

[Route("api/v1/suppliers")]
public class SuppliersController : ApiControllerBase<Supplier>
{
    public SuppliersController(IRepository<Supplier> repository) : base(repository) { }
    protected override string GetEntityId(Supplier entity) => entity.Id;
}

[Route("api/v1/skus")]
public class SkusController : ApiControllerBase<SkuItem>
{
    private readonly IInventoryService _inventoryService;

    public SkusController(IRepository<SkuItem> repository, IInventoryService inventoryService) : base(repository)
    {
        _inventoryService = inventoryService;
    }

    protected override string GetEntityId(SkuItem entity) => entity.Id;
}

[Route("api/v1/fuas")]
public class FuasController : ApiControllerBase<FuaItem>
{
    private readonly IInventoryService _inventoryService;

    public FuasController(IRepository<FuaItem> repository, IInventoryService inventoryService) : base(repository)
    {
        _inventoryService = inventoryService;
    }

    protected override string GetEntityId(FuaItem entity) => entity.Id;
}

[Route("api/v1/cycleVariances")]
public class CycleVariancesController : ApiControllerBase<CycleCountVariance>
{
    private readonly IInventoryService _inventoryService;

    public CycleVariancesController(IRepository<CycleCountVariance> repository, IInventoryService inventoryService) : base(repository)
    {
        _inventoryService = inventoryService;
    }

    protected override string GetEntityId(CycleCountVariance entity) => entity.Id;
}

[Route("api/v1/locations")]
public class LocationsController : ApiControllerBase<LocationNode>
{
    private readonly IInventoryService _inventoryService;

    public LocationsController(IRepository<LocationNode> repository, IInventoryService inventoryService) : base(repository)
    {
        _inventoryService = inventoryService;
    }

    protected override string GetEntityId(LocationNode entity) => entity.Id;
}

[Route("api/v1/inventory")]
[ApiController]
public class InventorySummaryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public InventorySummaryController(IInventoryService inventoryService)
    {
        _inventoryService = inventoryService;
    }

    [HttpGet("item-wise")]
    public async Task<IActionResult> GetItemWiseInventory([FromQuery] string? site = null)
    {
        var items = await _inventoryService.GetItemWiseInventoryAsync(site);
        return Ok(new { data = items });
    }
}

