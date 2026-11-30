# Route inventory

Generated from Angular route configuration by `npm run test:discover`. Do not edit manually.

Routes inherit the parent AuthGuard. Child roles are declared metadata; canActivateChild is not wired, so role enforcement is not established. No dynamic path parameters exist. The wildcard redirects to /dashboard and can mask broken links. /auth/choose is unguarded.

| Route | Authentication | Declared roles | Expected heading / redirect | Source |
|---|---|---|---|---|
| / | Redirect to protected destination |  | /dashboard | app.routes.ts |
| /dashboard | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Safety Officer, Pick Operator, Receptionist | Command Center | angular-frontend/src/app/modules/control-tower/control-tower.component.ts |
| /calendar-dock | Required |  | /dock-calendar | app.routes.ts |
| /dock-calendar | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Receptionist | Dock & Appointment Schedule | angular-frontend/src/app/modules/calendar-dock/calendar-dock.component.ts |
| /inbound-grn | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Pick Operator, Receptionist | Inbound Receiving & Goods Receipt Notes (GRN) | angular-frontend/src/app/modules/inbound-grn/inbound-grn.component.ts |
| /po-creation | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Purchase Orders & Item Procurement | angular-frontend/src/app/modules/po-creation/po-creation.component.ts |
| /asn-management | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Receptionist | Advance Shipping Notice (ASN) Management | angular-frontend/src/app/modules/asn-management/asn-management.component.ts |
| /putaway | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Pick Operator | Receiving Inspection & Directed Putaway | angular-frontend/src/app/modules/receiving-putaway/receiving-putaway.component.ts |
| /fua-storage | Required | Administrator, Warehouse Manager, Warehouse Supervisor | LPN Management & Storage Units (FUA) | angular-frontend/src/app/modules/storage-fua/storage-fua.component.ts |
| /dispatch-yard | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Driver | Dispatch Gate & Yard Operations | angular-frontend/src/app/modules/dispatch-yard/dispatch-yard.component.ts |
| /inventory | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Pick Operator | Inventory Search & Bin Visibility | angular-frontend/src/app/modules/inventory-search/inventory-search.component.ts |
| /qc-inspection | Required | Administrator, Warehouse Manager, Safety Officer | Quality Control & Inbound Inspection Suite | angular-frontend/src/app/modules/qc-disposition/qc-disposition.component.ts |
| /outbound-qc | Required | Administrator, Warehouse Manager, Safety Officer, Warehouse Supervisor, Pick Operator | Outbound Pre-Pack Quality & Damage Audit Console | angular-frontend/src/app/modules/outbound-qc-audit/outbound-qc-audit.component.ts |
| /outbound-audit | Required |  | /outbound-qc | app.routes.ts |
| /outbound-admin | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Outbound Sales Order Pipeline Admin | angular-frontend/src/app/modules/outbound-admin/outbound-admin.component.ts |
| /order-creation | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Sales Orders & Outbound Demand | angular-frontend/src/app/modules/order-creation/order-creation.component.ts |
| /order-wave | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Oracle WMS Wave Planning & Rules Engine | angular-frontend/src/app/modules/order-wave/order-wave.component.ts |
| /picking-packing | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Pick Operator | Picking & Vision-Guided Packing | angular-frontend/src/app/modules/picking-packing/picking-packing.component.ts |
| /outbound-putaway | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Pick Operator | Outbound Putaway & Staging Transfer | angular-frontend/src/app/modules/outbound-putaway/outbound-putaway.component.ts |
| /cycle-count | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Cycle Count & IoT Stock Verification | angular-frontend/src/app/modules/cycle-count/cycle-count.component.ts |
| /iot-sensor | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Safety Officer | IoT Sensor Telemetry Network | angular-frontend/src/app/modules/iot-sensor/iot-sensor.component.ts |
| /heatmap | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Warehouse Multi-Tier Location Hierarchy Heatmap | angular-frontend/src/app/modules/heatmap-analytics/heatmap-analytics.component.ts |
| /video-analytics | Required | Administrator, Warehouse Manager, Safety Officer | Video Analytics & ANPR Vehicle Watch | angular-frontend/src/app/modules/video-analytics/video-analytics.component.ts |
| /analytics-ai | Required | Administrator, Warehouse Manager | Analytics & AI Predictive Insights | angular-frontend/src/app/modules/analytics-ai/analytics-ai.component.ts |
| /alerts | Required | Administrator, Warehouse Manager, Safety Officer, Warehouse Supervisor | Alert Center & SLA Escalation Matrix | angular-frontend/src/app/modules/alerts-escalation/alerts-escalation.component.ts |
| /clients | Required | Administrator, Warehouse Manager | Client Companies Master Data | angular-frontend/src/app/modules/client-companies/client-companies.component.ts |
| /suppliers | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Suppliers & Vendor Directory | angular-frontend/src/app/modules/suppliers/suppliers.component.ts |
| /sku-master | Required | Administrator, Warehouse Manager, Warehouse Supervisor | SKU Master & Regulatory Packaging Registry | angular-frontend/src/app/modules/sku-master/sku-master.component.ts |
| /locations | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Locations Master & Warehouse Zones Registry | angular-frontend/src/app/modules/locations-master/locations-master.component.ts |
| /carriers-drivers | Required | Administrator, Warehouse Manager, Warehouse Supervisor | Logistics Fleet, Drivers & Machinery Master | angular-frontend/src/app/modules/transport-drivers/transport-drivers.component.ts |
| /reports | Required | Administrator, Warehouse Manager, Warehouse Supervisor | System Reports & Compliance Exports | angular-frontend/src/app/modules/reports/reports.component.ts |
| /users-rbac | Required | Administrator | Component root | angular-frontend/src/app/modules/users-rbac/users-rbac.component.ts |
| /system-config | Required | Administrator | GST State Code, Vehicle Prefix & Regulatory Registry | angular-frontend/src/app/modules/system-config/system-config.component.ts |
| /integration-hub | Required | Administrator | Integration Hub & Platform Adapters | angular-frontend/src/app/modules/integration-hub/integration-hub.component.ts |
| /setup-engine | Required | Administrator, Warehouse Manager | Master Setup Engine (24-Screen Suite) | angular-frontend/src/app/modules/setup-module/setup-module.component.ts |
| /control-board | Required | Administrator, Warehouse Manager | Desktop Warehouse Control Board | angular-frontend/src/app/modules/warehouse-control-board/warehouse-control-board.component.ts |
| /superuser | Required | Administrator | Superuser & Parent Company Governance | angular-frontend/src/app/modules/superuser-governance/superuser-governance.component.ts |
| /item-wise-inventory | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Pick Operator | Item-Wise Inventory & Stock Availability | angular-frontend/src/app/modules/item-wise-inventory/item-wise-inventory.component.ts |
| /role-dashboard | Required | Administrator, Warehouse Manager, Warehouse Supervisor, Safety Officer, Pick Operator, Receptionist, Driver, Corporate | Role Operations Dashboard | angular-frontend/src/app/modules/role-dashboard/role-dashboard.component.ts |
| /auth/access | Public |  | Access Denied | angular-frontend/src/app/pages/auth/access.ts |
| /auth/error | Public |  | Error Occured | angular-frontend/src/app/pages/auth/error.ts |
| /auth/login | Public |  | ColdChain Nexus | angular-frontend/src/app/auth/login-page/login-page.component.ts |
| /auth/choose | Public |  | Welcome to Portal | angular-frontend/src/app/pages/auth/post-login-choose.component.ts |
| /** | Redirect |  | /dashboard | app.routes.ts |

## Navigation targets

Menu entries also use query parameters (tab, etc.); these are views of the same route. Server-provided menus require authenticated runtime discovery. Only active layout components are scanned, not legacy unused layouts.

| Target | Registered | Source |
|---|---|---|
| /outbound-admin | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /order-creation | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /order-wave | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /picking-packing | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /outbound-qc | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /setup-engine | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /outbound-putaway | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /dock-calendar | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /dispatch-yard | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /integration-hub | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /dashboard | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /role-dashboard | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /inbound-grn | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /po-creation | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /asn-management | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /putaway | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /item-wise-inventory | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /fua-storage | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /inventory | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /qc-inspection | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /cycle-count | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /iot-sensor | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /heatmap | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /video-analytics | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /analytics-ai | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /alerts | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /clients | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /suppliers | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /sku-master | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /locations | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /carriers-drivers | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /reports | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /users-rbac | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /system-config | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /control-board | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /superuser | Yes | angular-frontend/src/app/layout/component/app.menu.ts |
| /dashboard | Yes | angular-frontend/src/app/layout/component/app.topbar.ts |
| /alerts | Yes | angular-frontend/src/app/layout/component/app.topbar.ts |
| /master/passcode | NO | angular-frontend/src/app/layout/component/app.topbar.ts |
| /rm-tracking | NO | angular-frontend/src/app/layout/component/app.topbar.ts |
| /auth/login | Yes | angular-frontend/src/app/layout/component/app.topbar.ts |
| /account-receivable/dashboard | NO | angular-frontend/src/app/pages/auth/post-login-choose.component.ts |
| /case-management/dashboard | NO | angular-frontend/src/app/pages/auth/post-login-choose.component.ts |
