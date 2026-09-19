using Microsoft.AspNetCore.Mvc;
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
}
