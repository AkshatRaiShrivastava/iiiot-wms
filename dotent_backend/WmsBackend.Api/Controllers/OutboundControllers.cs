using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[Route("api/v1/orders")]
public class OrdersController : ApiControllerBase<OrderItem>
{
    private readonly IOutboundService _outboundService;

    public OrdersController(IRepository<OrderItem> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(OrderItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllOrdersAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/waves")]
public class WavesController : ApiControllerBase<WaveItem>
{
    private readonly IOutboundService _outboundService;

    public WavesController(IRepository<WaveItem> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(WaveItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllWavesAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/pickTasks")]
public class PickTasksController : ApiControllerBase<PickTask>
{
    private readonly IOutboundService _outboundService;

    public PickTasksController(IRepository<PickTask> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(PickTask entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllPickTasksAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/putawayTasks")]
public class PutawayTasksController : ApiControllerBase<PutawayTask>
{
    private readonly IOutboundService _outboundService;

    public PutawayTasksController(IRepository<PutawayTask> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(PutawayTask entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllPutawayTasksAsync();
        return Ok(new { data = items });
    }
}

[Route("api/v1/dispatches")]
public class DispatchesController : ApiControllerBase<DispatchItem>
{
    private readonly IOutboundService _outboundService;

    public DispatchesController(IRepository<DispatchItem> repository, IOutboundService outboundService) : base(repository)
    {
        _outboundService = outboundService;
    }

    protected override string GetEntityId(DispatchItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _outboundService.GetAllDispatchesAsync();
        return Ok(new { data = items });
    }
}
