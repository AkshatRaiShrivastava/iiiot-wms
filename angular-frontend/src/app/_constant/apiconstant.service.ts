import { Injectable } from '@angular/core';
import { ConfigsLoaderService } from '../_services/configLoader.service';

@Injectable({
  providedIn: 'root'
})
export class ApiconstantService {

  constructor(private configSetting: ConfigsLoaderService) {}

  get url(): string                      { return this.configSetting.ApiurlAccount; }
  get urlMaster(): string                { return this.configSetting.ApiurlMaster; }
  get urlGateManagment(): string         { return this.configSetting.ApiurlGateManagement; }
  get urlFormDesigner(): string         { return this.configSetting.ApiFormDesigner; }
  get urlWorkflow(): string              { return this.configSetting.ApiUrlWorkflow; }
  get urlAttachment(): string            { return this.configSetting.ApiurlAttachment; }
  get urlMaterial(): string              { return this.configSetting.ApiUrlMaterial; }
  get urlReport(): string                { return this.configSetting.ApiUrlReport; }
  get encodeKey(): string                { return this.configSetting.encodeKey; }
  get googleCaptchKey(): string          { return this.configSetting.googleCaptchKey; }
  get urlTraining(): string              { return this.configSetting.ApiUrlTraining; }
  get urlWIPTracking(): string           { return this.configSetting.ApiUrlWIPTracking; }
  get urlSalesForecast(): string         { return this.configSetting.ApiUrlSalesForecast; }
  get urlForecastMaster(): string        { return this.configSetting.ApiUrlForecastMaster; }
  get urlForecastWIPTraceability(): string { return this.configSetting.ApiUrlForecastWIPTraceability; }
  get urlProductionPlanning(): string    { return this.configSetting.ApiurlProductionPlanning; }
  get urlPlanning(): string              { return this.configSetting.ApiurlPlanning; }
  get urlWorkOrder(): string             { return this.configSetting.ApiurlWorkOrder; }
  get urlmps(): string                   { return this.configSetting.ApiurlMps; }
  get urlDashboard(): string             { return this.configSetting.ApiUrlDashboard; }
  get baseUrl(): string                  { return this.configSetting.BaseUrl; }
  get hubUrl(): string                   { return this.configSetting.HubUrl; }
}
