import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
@Injectable({
    providedIn: 'root'
})
export class ConfigsLoaderService {
    private httpClient: HttpClient;
    private configs: Configs | undefined;

    constructor(handler: HttpBackend) {
        this.httpClient = new HttpClient(handler);
    }
    get ApiurlAccount() {
        return this.joinBaseUrl(this.configs?.url ?? '');
    }
    get ApiurlMaster() {
        return this.joinBaseUrl(this.configs?.urlMaster ?? '');
    }
    get ApiurlGateManagement() {
        return this.joinBaseUrl(this.configs?.urlGateManagement ?? '');
    }
    get ApiFormDesigner() {
        return this.joinBaseUrl(this.configs?.FormDesigner ?? '');
    }

    
    get ApiUrlMaterial() {
        return this.joinBaseUrl(this.configs?.urlMaterialApi ?? '');
    }
    get ApiUrlWIPTracking() {
        return this.joinBaseUrl(this.configs?.urlWIPTracking ?? '');
    }
    get ApiUrlSalesForecast() {
        return this.joinBaseUrl(this.configs?.urlSalesForecast ?? '');
    }
    get ApiUrlForecastWIPTraceability() {
        return this.joinBaseUrl(this.configs?.urlForecastWIPTraceability ?? '');
    }
    get ApiUrlForecastMaster() {
        return this.joinBaseUrl(this.configs?.urlForecastMaster ?? '');
    }
    get ApiUrlDashboard() {
        return this.joinBaseUrl(this.configs?.urlDashboard ?? '');
    }
    get ApiurlProductionPlanning() {
        return this.joinBaseUrl(this.configs?.urlProductionPlanning ?? '');
    }
    get ApiurlPlanning() {
        return this.joinBaseUrl(this.configs?.urlPlanning ?? '');
    }
    get ApiurlWorkOrder() {
        return this.joinBaseUrl(this.configs?.urlWorkOrder ?? '');
    }
    get ApiurlMps() {
        return this.joinBaseUrl(this.configs?.urlMPS ?? '');
    }
    get ApiurlProductionDashboard() {
        return this.joinBaseUrl(this.configs?.urlProductionDashboard ?? '');
    }
    get ApiurlProductionOrder() {
        return this.joinBaseUrl(this.configs?.urlProductionOrder ?? '');
    }
    get ApiurlCapacityPlanning() {
        return this.joinBaseUrl(this.configs?.urlCapacityPlanning ?? '');
    }
    get ApiurlAlerts() {
        return this.joinBaseUrl(this.configs?.urlAlerts ?? '');
    }
    get BaseUrl() {
        return this.configs?.baseUrl ?? '';
    }
    get HubUrl() {
        return this.joinBaseUrl(this.configs?.hubUrl ?? '');
    }
    get ApiUrlWorkflow() {
        return this.joinBaseUrl(this.configs?.urlWorkflow ?? '');
    }
    get ApiurlAttachment() {
        return this.joinBaseUrl(this.configs?.urlAttachment ?? '');
    }
    get ApiUrlReport() {
        return this.joinBaseUrl(this.configs?.urlReport ?? '');
    }
    get ApiUrlTraining() {
        return this.joinBaseUrl(this.configs?.urlTraining ?? '');
    }
    get encodeKey() {
        return this.configs?.encodeKey ?? '';
    }
    get googleCaptchKey() {
        return this.configs?.googleCaptchKey ?? '';
    }
    public async loadConfigs(): Promise<any> {
        const settings = await import('rxjs').then((rx) => rx.lastValueFrom(this.httpClient.get('assets/config/config.json')));
        this.configs = settings as Configs;
        return settings;
    }

    private joinBaseUrl(path: string): string {
        const trimmedPath = String(path || '').trim();
        if (!trimmedPath) {
            return '';
        }

        if (/^https?:\/\//i.test(trimmedPath)) {
            return trimmedPath;
        }

        const baseUrl = String(this.configs?.baseUrl || '').trim();
        if (!baseUrl) {
            return trimmedPath;
        }

        return `${baseUrl.replace(/\/+$/, '')}/${trimmedPath.replace(/^\/+/, '')}`;
    }
}
// Export after class definition to ensure ConfigsLoaderService is defined
export function appInitializerFactory(configsLoaderService: ConfigsLoaderService) {
    return () => configsLoaderService.loadConfigs();
}
export interface Configs {
    url: string;
    urlMaster: string;
    urlGateManagement: string;
    urlMaterialApi: string;
    urlWorkflow: string;
    urlAttachment: string;
    urlTraining: string;
    urlWIPTracking: string;
    urlForecastMaster: string;
    urlReport: string;
    urlSalesForecast: string;
    encodeKey: string;
    baseUrl: string;
    hubUrl: string;
    googleCaptchKey: string;
    urlForecastWIPTraceability: string;
    urlDashboard: string;
    urlProductionPlanning: string;
    urlWorkOrder: string;
    urlPlanning: string;
    urlMPS: string;
    urlProductionDashboard: string;
    urlProductionOrder: string;
    urlCapacityPlanning: string;
    urlAlerts: string;
    FormDesigner:string;
}
