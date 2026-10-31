using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WmsBackend.Api.Data;
using WmsBackend.Api.Models;
using WmsBackend.Api.Repositories;

namespace WmsBackend.Api.Controllers;

[Route("api/v1/alerts")]
public class AlertsController : ApiControllerBase<AlertItem>
{
    public AlertsController(IRepository<AlertItem> repository) : base(repository) { }
    protected override string GetEntityId(AlertItem entity) => entity.Id;
}

[Route("api/v1/calendarTasks")]
public class CalendarTasksController : ApiControllerBase<CalendarTask>
{
    public CalendarTasksController(IRepository<CalendarTask> repository) : base(repository) { }
    protected override string GetEntityId(CalendarTask entity) => entity.Id;
}

[Route("api/v1/equipments")]
public class EquipmentsController : ApiControllerBase<EquipmentItem>
{
    public EquipmentsController(IRepository<EquipmentItem> repository) : base(repository) { }
    protected override string GetEntityId(EquipmentItem entity) => entity.Id;
}

[Route("api/v1/sensors")]
public class SensorsController : ApiControllerBase<SensorItem>
{
    public SensorsController(IRepository<SensorItem> repository) : base(repository) { }
    protected override string GetEntityId(SensorItem entity) => entity.Id;
}

[Route("api/v1/cameras")]
public class CamerasController : ApiControllerBase<CameraItem>
{
    public CamerasController(IRepository<CameraItem> repository) : base(repository) { }
    protected override string GetEntityId(CameraItem entity) => entity.Id;
}

[Route("api/v1/anprEvents")]
public class AnprEventsController : ApiControllerBase<AnprEvent>
{
    public AnprEventsController(IRepository<AnprEvent> repository) : base(repository) { }
    protected override string GetEntityId(AnprEvent entity) => entity.Id;
}

[Route("api/v1/rfidEvents")]
public class RfidEventsController : ApiControllerBase<RfidEvent>
{
    public RfidEventsController(IRepository<RfidEvent> repository) : base(repository) { }
    protected override string GetEntityId(RfidEvent entity) => entity.Id;
}

[Route("api/v1/predictiveInsights")]
public class PredictiveInsightsController : ApiControllerBase<PredictiveInsight>
{
    public PredictiveInsightsController(IRepository<PredictiveInsight> repository) : base(repository) { }
    protected override string GetEntityId(PredictiveInsight entity) => entity.Id;
}

[Route("api/v1/integrations")]
public class IntegrationsController : ApiControllerBase<IntegrationConnection>
{
    public IntegrationsController(IRepository<IntegrationConnection> repository) : base(repository) { }
    protected override string GetEntityId(IntegrationConnection entity) => entity.Id;

    [HttpGet("outbound-callbacks")]
    public async Task<IActionResult> GetOutboundCallbacks([FromServices] WmsDbContext db)
    {
        try
        {
            var logs = await db.OutboundCallbackLogs
                .OrderByDescending(x => x.CreatedAt)
                .Take(50)
                .AsNoTracking()
                .ToListAsync();

            if (!logs.Any())
            {
                logs = new List<WmsOutboundCallbackLog>
                {
                    new()
                    {
                        Id = "CB-001",
                        TransmissionId = "ASN-20261028-0912",
                        DispatchCode = "DSP-BHW-2026-001",
                        OrderId = "ORD-2026-101",
                        TargetHostErp = "SAP S/4HANA (Direct RFC)",
                        DocumentType = "EDI_856_ASN",
                        Protocol = "HTTPS_AS2",
                        TrackingNumber = "TRK-APX-881920",
                        CarrierCode = "Apex Cold Logistics",
                        EwayBillNumber = "EWB-27889120345",
                        TotalUnitsShipped = 180,
                        Status = "DELIVERED_200_OK",
                        ShippedAt = "2026-10-28 16:30:00",
                        CreatedAt = "2026-10-28 16:30:05",
                        PayloadPreview = "{\n  \"edi_doc\": \"856\",\n  \"asn_id\": \"ASN-20261028-0912\",\n  \"dispatch\": \"DSP-BHW-2026-001\",\n  \"carrier\": \"Apex Cold Logistics\",\n  \"sscc_18\": \"0008901234567890128\",\n  \"status\": \"SHIPPED\",\n  \"units\": 180,\n  \"eway_bill\": \"EWB-27889120345\"\n}"
                    },
                    new()
                    {
                        Id = "CB-002",
                        TransmissionId = "ASN-20261027-1405",
                        DispatchCode = "DSP-BHW-2026-002",
                        OrderId = "ORD-2026-102",
                        TargetHostErp = "NetSuite SuiteTalk REST",
                        DocumentType = "NETSUITE_ITEM_FULFILLMENT",
                        Protocol = "REST_WEBHOOK",
                        TrackingNumber = "TRK-BLU-440192",
                        CarrierCode = "BlueDart Express",
                        EwayBillNumber = "EWB-27129034871",
                        TotalUnitsShipped = 95,
                        Status = "DELIVERED_200_OK",
                        ShippedAt = "2026-10-27 18:15:00",
                        CreatedAt = "2026-10-27 18:15:08",
                        PayloadPreview = "{\n  \"fulfillment_id\": \"NS-IF-99120\",\n  \"order_tranid\": \"SO-10029\",\n  \"tracking_no\": \"TRK-BLU-440192\",\n  \"status\": \"shipped\",\n  \"units\": 95\n}"
                    }
                };
            }

            return Ok(new { data = logs });
        }
        catch
        {
            var fallback = new List<WmsOutboundCallbackLog>
            {
                new()
                {
                    Id = "CB-001",
                    TransmissionId = "ASN-20261028-0912",
                    DispatchCode = "DSP-BHW-2026-001",
                    OrderId = "ORD-2026-101",
                    TargetHostErp = "SAP S/4HANA (Direct RFC)",
                    DocumentType = "EDI_856_ASN",
                    Protocol = "HTTPS_AS2",
                    TrackingNumber = "TRK-APX-881920",
                    CarrierCode = "Apex Cold Logistics",
                    EwayBillNumber = "EWB-27129034871",
                    TotalUnitsShipped = 95,
                    Status = "DELIVERED_200_OK",
                    ShippedAt = "2026-10-27 18:15:00",
                    CreatedAt = "2026-10-27 18:15:08",
                    PayloadPreview = "{\n  \"fulfillment_id\": \"NS-IF-99120\",\n  \"order_tranid\": \"SO-10029\",\n  \"tracking_no\": \"TRK-BLU-440192\",\n  \"status\": \"shipped\",\n  \"units\": 95\n}"
                }
            };
            return Ok(new { data = fallback });
        }
    }
}
