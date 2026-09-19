using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[Route("api/v1/transporters")]
public class TransportersController : ApiControllerBase<TransportCompany>
{
    private readonly ILogisticsService _logisticsService;

    public TransportersController(IRepository<TransportCompany> repository, ILogisticsService logisticsService) : base(repository)
    {
        _logisticsService = logisticsService;
    }

    protected override string GetEntityId(TransportCompany entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _logisticsService.GetAllTransportersAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/drivers")]
public class DriversController : ApiControllerBase<DriverItem>
{
    private readonly ILogisticsService _logisticsService;

    public DriversController(IRepository<DriverItem> repository, ILogisticsService logisticsService) : base(repository)
    {
        _logisticsService = logisticsService;
    }

    protected override string GetEntityId(DriverItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _logisticsService.GetAllDriversAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/warehouseGates")]
public class WarehouseGatesController : ApiControllerBase<WarehouseGate>
{
    private readonly ILogisticsService _logisticsService;

    public WarehouseGatesController(IRepository<WarehouseGate> repository, ILogisticsService logisticsService) : base(repository)
    {
        _logisticsService = logisticsService;
    }

    protected override string GetEntityId(WarehouseGate entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _logisticsService.GetAllWarehouseGatesAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/cargoTypes")]
public class CargoTypesController : ApiControllerBase<CargoTransportTypeConfig>
{
    public CargoTypesController(IRepository<CargoTransportTypeConfig> repository) : base(repository) { }
    protected override string GetEntityId(CargoTransportTypeConfig entity) => entity.Id;
}

[Route("api/v1/regions")]
public class RegionsController : ApiControllerBase<RegionConfig>
{
    public RegionsController(IRepository<RegionConfig> repository) : base(repository) { }
    protected override string GetEntityId(RegionConfig entity) => entity.Id;
}
