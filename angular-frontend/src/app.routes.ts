import { Routes } from '@angular/router';
import { AppLayout } from './app/layout/component/app.layout';
import { AuthGuard } from './app/_helper/auth.guard';

export const appRoutes: Routes = [
    { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
    {
        path: '',
        component: AppLayout,
        canActivate: [AuthGuard],
        children: [
            {
                path: 'dashboard',
                loadComponent: () => import('./app/modules/control-tower/control-tower.component').then(m => m.ControlTowerComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Safety Officer', 'Pick Operator', 'Receptionist'] }
            },
            {
                path: 'calendar-dock',
                redirectTo: 'dock-calendar',
                pathMatch: 'full'
            },
            {
                path: 'dock-calendar',
                loadComponent: () => import('./app/modules/calendar-dock/calendar-dock.component').then(m => m.CalendarDockComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Receptionist'] }
            },
            {
                path: 'inbound-grn',
                loadComponent: () => import('./app/modules/inbound-grn/inbound-grn.component').then(m => m.InboundGrnComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Pick Operator', 'Receptionist'] }
            },
            {
                path: 'po-creation',
                loadComponent: () => import('./app/modules/po-creation/po-creation.component').then(m => m.PoCreationComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'asn-management',
                loadComponent: () => import('./app/modules/asn-management/asn-management.component').then(m => m.AsnManagementComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Receptionist'] }
            },
            {
                path: 'putaway',
                loadComponent: () => import('./app/modules/receiving-putaway/receiving-putaway.component').then(m => m.ReceivingPutawayComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Pick Operator'] }
            },
            {
                path: 'fua-storage',
                loadComponent: () => import('./app/modules/storage-fua/storage-fua.component').then(m => m.StorageFuaComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'dispatch-yard',
                loadComponent: () => import('./app/modules/dispatch-yard/dispatch-yard.component').then(m => m.DispatchYardComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Driver'] }
            },
            {
                path: 'inventory',
                loadComponent: () => import('./app/modules/inventory-search/inventory-search.component').then(m => m.InventorySearchComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Pick Operator'] }
            },
            {
                path: 'qc-inspection',
                loadComponent: () => import('./app/modules/qc-disposition/qc-disposition.component').then(m => m.QcDispositionComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Safety Officer'] }
            },
            {
                path: 'outbound-qc',
                loadComponent: () => import('./app/modules/outbound-qc-audit/outbound-qc-audit.component').then(m => m.OutboundQcAuditComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Safety Officer', 'Warehouse Supervisor', 'Pick Operator'] }
            },
            {
                path: 'outbound-audit',
                redirectTo: 'outbound-qc',
                pathMatch: 'full'
            },
            {
                path: 'outbound-admin',
                loadComponent: () => import('./app/modules/outbound-admin/outbound-admin.component').then(m => m.OutboundAdminComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'order-creation',
                loadComponent: () => import('./app/modules/order-creation/order-creation.component').then(m => m.OrderCreationComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'order-wave',
                loadComponent: () => import('./app/modules/order-wave/order-wave.component').then(m => m.OrderWaveComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'picking-packing',
                loadComponent: () => import('./app/modules/picking-packing/picking-packing.component').then(m => m.PickingPackingComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Pick Operator'] }
            },
            {
                path: 'outbound-putaway',
                loadComponent: () => import('./app/modules/outbound-putaway/outbound-putaway.component').then(m => m.OutboundPutawayComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Pick Operator'] }
            },
            {
                path: 'cycle-count',
                loadComponent: () => import('./app/modules/cycle-count/cycle-count.component').then(m => m.CycleCountComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'iot-sensor',
                loadComponent: () => import('./app/modules/iot-sensor/iot-sensor.component').then(m => m.IotSensorComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Safety Officer'] }
            },
            {
                path: 'heatmap',
                loadComponent: () => import('./app/modules/heatmap-analytics/heatmap-analytics.component').then(m => m.HeatmapAnalyticsComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'video-analytics',
                loadComponent: () => import('./app/modules/video-analytics/video-analytics.component').then(m => m.VideoAnalyticsComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Safety Officer'] }
            },
            {
                path: 'analytics-ai',
                loadComponent: () => import('./app/modules/analytics-ai/analytics-ai.component').then(m => m.AnalyticsAiComponent),
                data: { role: ['Administrator', 'Warehouse Manager'] }
            },
            {
                path: 'alerts',
                loadComponent: () => import('./app/modules/alerts-escalation/alerts-escalation.component').then(m => m.AlertsEscalationComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Safety Officer', 'Warehouse Supervisor'] }
            },
            {
                path: 'clients',
                loadComponent: () => import('./app/modules/client-companies/client-companies.component').then(m => m.ClientCompaniesComponent),
                data: { role: ['Administrator', 'Warehouse Manager'] }
            },
            {
                path: 'suppliers',
                loadComponent: () => import('./app/modules/suppliers/suppliers.component').then(m => m.SuppliersComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'sku-master',
                loadComponent: () => import('./app/modules/sku-master/sku-master.component').then(m => m.SkuMasterComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'locations',
                loadComponent: () => import('./app/modules/locations-master/locations-master.component').then(m => m.LocationsMasterComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'carriers-drivers',
                loadComponent: () => import('./app/modules/transport-drivers/transport-drivers.component').then(m => m.TransportDriversComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'reports',
                loadComponent: () => import('./app/modules/reports/reports.component').then(m => m.ReportsComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor'] }
            },
            {
                path: 'users-rbac',
                loadComponent: () => import('./app/modules/users-rbac/users-rbac.component').then(m => m.UsersRbacComponent),
                data: { role: ['Administrator'] }
            },
            {
                path: 'system-config',
                loadComponent: () => import('./app/modules/system-config/system-config.component').then(m => m.SystemConfigComponent),
                data: { role: ['Administrator'] }
            },
            {
                path: 'integration-hub',
                loadComponent: () => import('./app/modules/integration-hub/integration-hub.component').then(m => m.IntegrationHubComponent),
                data: { role: ['Administrator'] }
            },
            {
                path: 'setup-engine',
                loadComponent: () => import('./app/modules/setup-module/setup-module.component').then(m => m.SetupModuleComponent),
                data: { role: ['Administrator', 'Warehouse Manager'] }
            },
            {
                path: 'control-board',
                loadComponent: () => import('./app/modules/warehouse-control-board/warehouse-control-board.component').then(m => m.WarehouseControlBoardComponent),
                data: { role: ['Administrator', 'Warehouse Manager'] }
            },
            {
                path: 'superuser',
                loadComponent: () => import('./app/modules/superuser-governance/superuser-governance.component').then(m => m.SuperuserGovernanceComponent),
                data: { role: ['Administrator'] }
            },
            {
                path: 'item-wise-inventory',
                loadComponent: () => import('./app/modules/item-wise-inventory/item-wise-inventory.component').then(m => m.ItemWiseInventoryComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Pick Operator'] }
            },
            {
                path: 'role-dashboard',
                loadComponent: () => import('./app/modules/role-dashboard/role-dashboard.component').then(m => m.RoleDashboardComponent),
                data: { role: ['Administrator', 'Warehouse Manager', 'Warehouse Supervisor', 'Safety Officer', 'Pick Operator', 'Receptionist', 'Driver', 'Corporate'] }
            }
        ]
    },
    { path: 'auth', loadChildren: () => import('./app/pages/auth/auth.routes') },
    { path: '**', redirectTo: '/dashboard' }
];
