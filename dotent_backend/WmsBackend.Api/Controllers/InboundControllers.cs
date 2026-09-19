using Microsoft.AspNetCore.Mvc;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[Route("api/v1/grns")]
public class GrnsController : ApiControllerBase<GrnItem>
{
    private readonly IInboundService _inboundService;

    public GrnsController(IRepository<GrnItem> repository, IInboundService inboundService) : base(repository)
    {
        _inboundService = inboundService;
    }

    protected override string GetEntityId(GrnItem entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _inboundService.GetAllGrnsAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _inboundService.GetGrnByIdAsync(id);
        if (item == null) return NotFound();
        return Ok(new { data = item });
    }
}

[Route("api/v1/purchaseOrders")]
public class PurchaseOrdersController : ApiControllerBase<PurchaseOrder>
{
    private readonly IInboundService _inboundService;

    public PurchaseOrdersController(IRepository<PurchaseOrder> repository, IInboundService inboundService) : base(repository)
    {
        _inboundService = inboundService;
    }

    protected override string GetEntityId(PurchaseOrder entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _inboundService.GetAllPurchaseOrdersAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _inboundService.GetPurchaseOrderByIdAsync(id);
        if (item == null) return NotFound();
        return Ok(new { data = item });
    }
}

[Route("api/v1/asnNotices")]
public class AsnNoticesController : ApiControllerBase<AsnNotice>
{
    private readonly IInboundService _inboundService;

    public AsnNoticesController(IRepository<AsnNotice> repository, IInboundService inboundService) : base(repository)
    {
        _inboundService = inboundService;
    }

    protected override string GetEntityId(AsnNotice entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _inboundService.GetAllAsnNoticesAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _inboundService.GetAsnNoticeByIdAsync(id);
        if (item == null) return NotFound();
        return Ok(new { data = item });
    }
}

[Route("api/v1/qcDispositions")]
public class QcDispositionsController : ApiControllerBase<QcDispositionRecord>
{
    public QcDispositionsController(IRepository<QcDispositionRecord> repository) : base(repository) { }
    protected override string GetEntityId(QcDispositionRecord entity) => entity.Id;
}

[Route("api/v1/docConfigs")]
public class DocConfigsController : ApiControllerBase<ReceptionDocumentConfig>
{
    public DocConfigsController(IRepository<ReceptionDocumentConfig> repository) : base(repository) { }
    protected override string GetEntityId(ReceptionDocumentConfig entity) => entity.Id;
}
