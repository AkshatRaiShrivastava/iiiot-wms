using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;
using WmsBackend.Api.Services.Interfaces;

namespace WmsBackend.Api.Controllers;

[Route("api/v1/grns")]
[Route("api/v1/inbound/grns")]
[Route("api/inbound/grns")]
public class GrnsController : ApiControllerBase<GrnItem>
{
    private readonly IInboundService _inboundService;
    private readonly IMentionNotificationService _mentionService;

    public GrnsController(
        IRepository<GrnItem> repository,
        IInboundService inboundService,
        IMentionNotificationService mentionService) : base(repository)
    {
        _inboundService = inboundService;
        _mentionService = mentionService;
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

    [HttpPost]
    public override async Task<IActionResult> Create([FromBody] GrnItem entity)
    {
        var result = await base.Create(entity);
        if (entity != null && !string.IsNullOrWhiteSpace(entity.QcRemarks))
        {
            await _mentionService.ProcessMentionsAsync(
                entity.QcRemarks,
                entity.GrnNumber,
                "GRN Inspection",
                "/inbound-grn",
                entity.Site,
                entity.CreatedBy);
        }
        return result;
    }

    [HttpPut("{id}")]
    public override async Task<IActionResult> Update(string id, [FromBody] GrnItem entity)
    {
        var result = await base.Update(id, entity);
        if (entity != null && !string.IsNullOrWhiteSpace(entity.QcRemarks))
        {
            await _mentionService.ProcessMentionsAsync(
                entity.QcRemarks,
                entity.GrnNumber,
                "GRN Inspection",
                "/inbound-grn",
                entity.Site,
                entity.UpdatedBy);
        }
        return result;
    }
}

[Route("api/v1/purchaseOrders")]
[Route("api/v1/inbound/pos")]
[Route("api/v1/inbound/purchaseOrders")]
[Route("api/inbound/pos")]
public class PurchaseOrdersController : ApiControllerBase<PurchaseOrder>
{
    private readonly IInboundService _inboundService;
    private readonly IMentionNotificationService _mentionService;

    public PurchaseOrdersController(
        IRepository<PurchaseOrder> repository,
        IInboundService inboundService,
        IMentionNotificationService mentionService) : base(repository)
    {
        _inboundService = inboundService;
        _mentionService = mentionService;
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

    [HttpPost]
    public override async Task<IActionResult> Create([FromBody] PurchaseOrder entity)
    {
        var result = await base.Create(entity);
        if (entity != null)
        {
            var actor = entity.ApprovedBy ?? entity.CreatedBy;
            if (!string.IsNullOrWhiteSpace(entity.ApprovalRemarks))
            {
                await _mentionService.ProcessMentionsAsync(
                    entity.ApprovalRemarks,
                    entity.PoNumber,
                    "Purchase Order",
                    "/po-creation",
                    entity.Site,
                    actor);
            }
        }
        return result;
    }

    [HttpPut("{id}")]
    public override async Task<IActionResult> Update(string id, [FromBody] PurchaseOrder entity)
    {
        var result = await base.Update(id, entity);
        if (entity != null)
        {
            var actor = entity.ApprovedBy ?? entity.UpdatedBy;
            if (!string.IsNullOrWhiteSpace(entity.ApprovalRemarks))
            {
                await _mentionService.ProcessMentionsAsync(
                    entity.ApprovalRemarks,
                    entity.PoNumber,
                    "Purchase Order",
                    "/po-creation",
                    entity.Site,
                    actor);
            }

            if (!string.IsNullOrWhiteSpace(entity.ManagerRejectionComment))
            {
                await _mentionService.ProcessMentionsAsync(
                    entity.ManagerRejectionComment,
                    entity.PoNumber,
                    "Purchase Order Revision",
                    "/po-creation",
                    entity.Site,
                    actor);
            }

            var latestRevision = entity.RevisionHistory?.LastOrDefault();
            if (latestRevision != null && !string.IsNullOrWhiteSpace(latestRevision.ManagerComment))
            {
                await _mentionService.ProcessMentionsAsync(
                    latestRevision.ManagerComment,
                    entity.PoNumber,
                    "Purchase Order Revision",
                    "/po-creation",
                    entity.Site,
                    actor);
            }
        }
        return result;
    }
}

[Route("api/v1/asnNotices")]
[Route("api/v1/inbound/asns")]
[Route("api/v1/inbound/asnNotices")]
[Route("api/inbound/asns")]
public class AsnNoticesController : ApiControllerBase<AsnNotice>
{
    private readonly IInboundService _inboundService;
    private readonly IMentionNotificationService _mentionService;

    public AsnNoticesController(
        IRepository<AsnNotice> repository,
        IInboundService inboundService,
        IMentionNotificationService mentionService) : base(repository)
    {
        _inboundService = inboundService;
        _mentionService = mentionService;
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

    [HttpPut("{id}")]
    public override async Task<IActionResult> Update(string id, [FromBody] AsnNotice entity)
    {
        var result = await base.Update(id, entity);
        if (entity != null)
        {
            var actor = entity.UpdatedBy;
            if (!string.IsNullOrWhiteSpace(entity.ManagerRejectionComment))
            {
                await _mentionService.ProcessMentionsAsync(
                    entity.ManagerRejectionComment,
                    entity.AsnNumber,
                    "ASN Notice",
                    "/asn-management",
                    entity.DestinationSite,
                    actor);
            }

            var latestRevision = entity.RevisionHistory?.LastOrDefault();
            if (latestRevision != null && !string.IsNullOrWhiteSpace(latestRevision.ManagerComment))
            {
                await _mentionService.ProcessMentionsAsync(
                    latestRevision.ManagerComment,
                    entity.AsnNumber,
                    "ASN Notice",
                    "/asn-management",
                    entity.DestinationSite,
                    actor);
            }
        }
        return result;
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

[Route("api/v1/poApprovalRules")]
public class PoApprovalRulesController : ApiControllerBase<PoApprovalRule>
{
    public PoApprovalRulesController(IRepository<PoApprovalRule> repository) : base(repository) { }
    protected override string GetEntityId(PoApprovalRule entity) => entity.Id;
}

[Route("api/v1/grnPalletLpns")]
public class GrnPalletLpnsController : ApiControllerBase<GrnPalletLpn>
{
    private readonly WmsDbContext _db;
    private readonly ILpnRuleEngineService _lpnService;

    public GrnPalletLpnsController(IRepository<GrnPalletLpn> repository, WmsDbContext db, ILpnRuleEngineService lpnService) : base(repository)
    {
        _db = db;
        _lpnService = lpnService;
    }

    protected override string GetEntityId(GrnPalletLpn entity) => entity.Id;

    [HttpGet("grn/{grnIdentifier}")]
    public async Task<IActionResult> GetByGrn(string grnIdentifier)
    {
        var items = await _db.GrnPalletLpns
            .Where(p => p.GrnNumber == grnIdentifier || p.GrnItemId == grnIdentifier)
            .OrderBy(p => p.PalletNumber)
            .ToListAsync();
        return Ok(new { data = items });
    }

    [HttpGet("generate-lpn")]
    public async Task<IActionResult> GenerateLpnGet([FromQuery] string? facilityCode = "BHW", [FromQuery] string? containerType = "PLT", [FromQuery] string? storageSubtype = "FZ", [FromQuery] int count = 1)
    {
        var lpns = await _lpnService.GenerateLpnsAsync(facilityCode, containerType, storageSubtype, count);
        return Ok(new LpnGenerateResponse
        {
            Success = true,
            Lpns = lpns,
            Message = $"Generated {lpns.Count} sequential LPN(s) using database sequence tracker."
        });
    }

    [HttpPost("generate-lpn")]
    public async Task<IActionResult> GenerateLpnPost([FromBody] LpnGenerateRequest request)
    {
        var lpns = await _lpnService.GenerateLpnsAsync(request.FacilityCode, request.ContainerType, request.StorageSubtype, request.Count);
        return Ok(new LpnGenerateResponse
        {
            Success = true,
            Lpns = lpns,
            Message = $"Generated {lpns.Count} sequential LPN(s) using database sequence tracker."
        });
    }

    [HttpGet("preview-rule")]
    public async Task<IActionResult> PreviewRule([FromQuery] string? facilityCode = "BHW", [FromQuery] string? containerType = "PLT", [FromQuery] string? storageSubtype = "FZ")
    {
        var preview = await _lpnService.PreviewLpnRuleAsync(facilityCode, containerType, storageSubtype);
        return Ok(new { data = preview });
    }
}

[Route("api/v1/lpnEngine")]
[ApiController]
public class LpnEngineController : ControllerBase
{
    private readonly ILpnRuleEngineService _lpnService;

    public LpnEngineController(ILpnRuleEngineService lpnService)
    {
        _lpnService = lpnService;
    }

    [HttpGet("generate")]
    public async Task<IActionResult> GenerateGet([FromQuery] string? facilityCode = "BHW", [FromQuery] string? containerType = "PLT", [FromQuery] string? storageSubtype = "FZ", [FromQuery] int count = 1)
    {
        var lpns = await _lpnService.GenerateLpnsAsync(facilityCode, containerType, storageSubtype, count);
        return Ok(new LpnGenerateResponse
        {
            Success = true,
            Lpns = lpns,
            Message = $"Generated {lpns.Count} sequential LPN(s) via LPN Rule Engine."
        });
    }

    [HttpPost("generate")]
    public async Task<IActionResult> GeneratePost([FromBody] LpnGenerateRequest request)
    {
        var lpns = await _lpnService.GenerateLpnsAsync(request.FacilityCode, request.ContainerType, request.StorageSubtype, request.Count);
        return Ok(new LpnGenerateResponse
        {
            Success = true,
            Lpns = lpns,
            Message = $"Generated {lpns.Count} sequential LPN(s) via LPN Rule Engine."
        });
    }

    [HttpGet("preview")]
    public async Task<IActionResult> Preview([FromQuery] string? facilityCode = "BHW", [FromQuery] string? containerType = "PLT", [FromQuery] string? storageSubtype = "FZ")
    {
        var preview = await _lpnService.PreviewLpnRuleAsync(facilityCode, containerType, storageSubtype);
        return Ok(new { data = preview });
    }
}

[Route("api/v1/debitNotes")]
public class DebitNotesController : ApiControllerBase<SupplierDebitNote>
{
    private readonly WmsDbContext _db;
    private readonly IInAppNotificationService _notificationService;

    public DebitNotesController(
        IRepository<SupplierDebitNote> repository,
        WmsDbContext db,
        IInAppNotificationService notificationService) : base(repository)
    {
        _db = db;
        _notificationService = notificationService;
    }

    protected override string GetEntityId(SupplierDebitNote entity) => entity.Id;

    [HttpGet]
    public override async Task<IActionResult> GetAll()
    {
        var items = await _db.DebitNotes
            .Include(d => d.Items)
            .OrderByDescending(d => d.CreatedAt ?? d.IssueDate)
            .ToListAsync();
        return Ok(new { data = items });
    }

    [HttpGet("{id}")]
    public override async Task<IActionResult> GetById(string id)
    {
        var item = await _db.DebitNotes
            .Include(d => d.Items)
            .FirstOrDefaultAsync(d => d.Id == id);
        if (item == null) return NotFound();
        return Ok(new { data = item });
    }

    [HttpPost]
    public override async Task<IActionResult> Create([FromBody] SupplierDebitNote entity)
    {
        if (string.IsNullOrEmpty(entity.Id))
            entity.Id = "dn-" + Guid.NewGuid().ToString("N")[..8];

        if (string.IsNullOrEmpty(entity.DebitNoteNumber))
            entity.DebitNoteNumber = "DN-" + DateTime.UtcNow.Year + "-" + new Random().Next(1000, 9999);

        if (entity.Items != null && entity.Items.Count > 0)
        {
            foreach (var item in entity.Items)
            {
                if (string.IsNullOrEmpty(item.Id))
                    item.Id = "dni-" + Guid.NewGuid().ToString("N")[..8];
                item.DebitNoteId = entity.Id;
            }
        }

        _db.DebitNotes.Add(entity);
        await _db.SaveChangesAsync();

        try
        {
            await _notificationService.PublishAsync(
                title: $"📝 Debit Note {entity.DebitNoteNumber} Issued",
                message: $"Debit Note of ₹{entity.TotalDebitAmount:N0} issued against PO {entity.PoNumber} ({entity.SupplierName}) for shortage of {entity.TotalShortageQty} units.",
                category: "Inbound",
                notificationType: "DEBIT_NOTE_ISSUED",
                priority: "High",
                entityId: entity.Id,
                entityType: "SupplierDebitNote",
                actionUrl: "/po-creation",
                targetSite: entity.Site);
        }
        catch { }

        return Ok(new { data = entity });
    }

    [HttpDelete("{id}")]
    public override async Task<IActionResult> Delete(string id)
    {
        var entity = await _db.DebitNotes.Include(d => d.Items).FirstOrDefaultAsync(d => d.Id == id);
        if (entity == null) return NotFound();

        if (entity.Items != null && entity.Items.Count > 0)
            _db.DebitNoteItems.RemoveRange(entity.Items);

        _db.DebitNotes.Remove(entity);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Debit Note deleted successfully" });
    }
}



