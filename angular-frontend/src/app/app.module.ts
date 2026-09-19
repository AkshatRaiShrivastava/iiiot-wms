import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { provideHttpClient } from '@angular/common/http';

import { AppComponent } from './app.component';
import { IconComponent } from './core/components/icon/icon.component';
import { SidebarComponent } from './layout/sidebar/sidebar.component';
import { TopbarComponent } from './layout/topbar/topbar.component';
import { SettingsModalComponent } from './layout/settings-modal/settings-modal.component';
import { LoginPageComponent } from './auth/login-page/login-page.component';

// 24 Module Views
import { ControlTowerComponent } from './modules/control-tower/control-tower.component';
import { CalendarDockComponent } from './modules/calendar-dock/calendar-dock.component';
import { InboundGrnComponent } from './modules/inbound-grn/inbound-grn.component';
import { ReceivingPutawayComponent } from './modules/receiving-putaway/receiving-putaway.component';
import { StorageFuaComponent } from './modules/storage-fua/storage-fua.component';
import { DispatchYardComponent } from './modules/dispatch-yard/dispatch-yard.component';
import { InventorySearchComponent } from './modules/inventory-search/inventory-search.component';
import { OrderWaveComponent } from './modules/order-wave/order-wave.component';
import { PickingPackingComponent } from './modules/picking-packing/picking-packing.component';
import { CycleCountComponent } from './modules/cycle-count/cycle-count.component';
import { IotSensorComponent } from './modules/iot-sensor/iot-sensor.component';
import { VideoAnalyticsComponent } from './modules/video-analytics/video-analytics.component';
import { AnalyticsAiComponent } from './modules/analytics-ai/analytics-ai.component';
import { AlertsEscalationComponent } from './modules/alerts-escalation/alerts-escalation.component';
import { ClientCompaniesComponent } from './modules/client-companies/client-companies.component';
import { SkuMasterComponent } from './modules/sku-master/sku-master.component';
import { LocationsMasterComponent } from './modules/locations-master/locations-master.component';
import { TransportDriversComponent } from './modules/transport-drivers/transport-drivers.component';
import { ReportsComponent } from './modules/reports/reports.component';
import { UsersRbacComponent } from './modules/users-rbac/users-rbac.component';
import { SystemConfigComponent } from './modules/system-config/system-config.component';
import { IntegrationHubComponent } from './modules/integration-hub/integration-hub.component';
import { SetupModuleComponent } from './modules/setup-module/setup-module.component';
import { WarehouseControlBoardComponent } from './modules/warehouse-control-board/warehouse-control-board.component';
import { PoCreationComponent } from './modules/po-creation/po-creation.component';
import { QcDispositionComponent } from './modules/qc-disposition/qc-disposition.component';
import { AsnManagementComponent } from './modules/asn-management/asn-management.component';
import { HeatmapAnalyticsComponent } from './modules/heatmap-analytics/heatmap-analytics.component';
import { SuperuserGovernanceComponent } from './modules/superuser-governance/superuser-governance.component';

@NgModule({
  declarations: [
    AppComponent,
    IconComponent,
    SidebarComponent,
    TopbarComponent,
    SettingsModalComponent,
    LoginPageComponent,
    ControlTowerComponent,
    CalendarDockComponent,
    InboundGrnComponent,
    ReceivingPutawayComponent,
    StorageFuaComponent,
    DispatchYardComponent,
    InventorySearchComponent,
    OrderWaveComponent,
    PickingPackingComponent,
    CycleCountComponent,
    IotSensorComponent,
    VideoAnalyticsComponent,
    AnalyticsAiComponent,
    AlertsEscalationComponent,
    ClientCompaniesComponent,
    SkuMasterComponent,
    LocationsMasterComponent,
    TransportDriversComponent,
    ReportsComponent,
    UsersRbacComponent,
    SystemConfigComponent,
    IntegrationHubComponent,
    SetupModuleComponent,
    WarehouseControlBoardComponent,
    PoCreationComponent,
    QcDispositionComponent,
    AsnManagementComponent,
    HeatmapAnalyticsComponent,
    SuperuserGovernanceComponent,
  ],
  imports: [
    BrowserModule,
    FormsModule,
  ],
  providers: [
    provideHttpClient(),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
