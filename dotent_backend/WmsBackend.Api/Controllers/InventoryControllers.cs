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

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _inventoryService.GetAllSkusAsync();
        return Ok(new { data = items });
    }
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

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _inventoryService.GetAllFuasAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/cartons")]
public class CartonsController : ApiControllerBase<CartonItem>
{
    public CartonsController(IRepository<CartonItem> repository) : base(repository) { }
    protected override string GetEntityId(CartonItem entity) => entity.Id;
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

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _inventoryService.GetAllCycleVariancesAsync();
        return Ok(new { data = items });
    }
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

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _inventoryService.GetAllLocationsAsync();
        return Ok(new { data = items });
    }
}
