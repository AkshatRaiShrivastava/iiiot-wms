import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { DataserviceService } from '../../_services/dataservice.service';
import { WmsService } from '../../core/services/wms.service';
import { AppMenuitem } from './app.menuitem';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        <ng-container *ngFor="let item of model; let i = index">
            <li app-menuitem *ngIf="!item.separator" [item]="item" [index]="i" [root]="true"></li>
            <li *ngIf="item.separator" class="menu-separator"></li>
        </ng-container>
    </ul> `
})
export class AppMenu implements OnInit {
    model: MenuItem[] = [];

    constructor(
        private dataService: DataserviceService,
        private wmsService: WmsService
    ) {}

    ngOnInit() {
        this.dataService.getMenu().subscribe({
            next: (menuData: any) => {
                const mapped = Array.isArray(menuData) && menuData.length > 0 ? this.mapMenuItems(menuData) : [];
                this.model = mapped.length > 0 ? mapped : this.getDefaultMenu();
                this.ensureOrderCreationItem();
            },
            error: () => {
                this.model = this.getDefaultMenu();
                this.ensureOrderCreationItem();
            }
        });
    }

    private ensureOrderCreationItem(): void {
        const fulCat = this.model.find(m => m.label === 'Fulfillment & Warehouse Ops');
        if (fulCat && fulCat.items) {
            const hasOrderCreation = fulCat.items.some(it => 
                it.routerLink && (
                    (Array.isArray(it.routerLink) && it.routerLink[0] === '/order-creation') || 
                    it.routerLink === '/order-creation'
                )
            );
            if (!hasOrderCreation) {
                fulCat.items.unshift({
                    label: 'Sales Order Creation & Demand',
                    icon: 'pi pi-fw pi-shopping-bag',
                    routerLink: ['/order-creation']
                });
            }
        }
    }

    private mapMenuItems(items: any[]): MenuItem[] {
        if (!items?.length) return [];

        return items.map(item => {
            const routeConfig = this.resolveRouteConfig(item.routerLink || item.url);
            let command: any = undefined;
            const tabParam = item.queryParams?.tab || routeConfig.queryParams?.['tab'];
            const linkPath = Array.isArray(routeConfig.routerLink) ? routeConfig.routerLink[0] : (routeConfig.routerLink || '');

            if (tabParam) {
                if (linkPath === '/putaway') {
                    command = () => this.wmsService.setPutawayActiveTab(tabParam);
                } else if (linkPath === '/qc-inspection') {
                    command = () => this.wmsService.setQcActiveTab(tabParam);
                } else if (linkPath === '/alerts') {
                    command = () => this.wmsService.setAlertsActiveTab(tabParam);
                } else if (linkPath === '/users-rbac') {
                    command = () => this.wmsService.setRbacActiveTab(tabParam);
                } else if (linkPath === '/setup-engine') {
                    command = () => this.wmsService.setSetupActiveCategory(tabParam);
                }
            }

            return {
                label: item.label || item.title,
                icon: item.icon || undefined,
                routerLink: routeConfig.routerLink,
                queryParams: routeConfig.queryParams,
                url: routeConfig.url,
                target: item.target || undefined,
                command: command,
                items: item.items?.length ? this.mapMenuItems(item.items) : (item.children?.length ? this.mapMenuItems(item.children) : undefined)
            };
        });
    }

    private resolveRouteConfig(rawUrl: unknown): { routerLink?: any[]; queryParams?: { [key: string]: any }; url?: string } {
        const normalizedUrl = this.normalizeMenuUrl(rawUrl);
        if (!normalizedUrl) {
            return {};
        }

        if (/^(https?:)?\/\//i.test(normalizedUrl)) {
            return { url: normalizedUrl };
        }

        const [pathPart, queryPart] = normalizedUrl.split('?', 2);
        const routerLink = pathPart ? [pathPart] : undefined;
        const queryParams = this.parseQueryString(queryPart);

        return {
            routerLink,
            queryParams: Object.keys(queryParams).length ? queryParams : undefined
        };
    }

    private normalizeMenuUrl(rawUrl: unknown): string {
        const value = String(rawUrl ?? '').trim();
        if (!value) {
            return '';
        }

        try {
            return decodeURIComponent(value);
        } catch {
            return value;
        }
    }

    private parseQueryString(queryPart?: string): { [key: string]: any } {
        if (!queryPart) {
            return {};
        }

        return queryPart
            .split('&')
            .map(part => part.trim())
            .filter(Boolean)
            .reduce((acc, pair) => {
                const [rawKey, rawValue = ''] = pair.split('=', 2);
                if (!rawKey) {
                    return acc;
                }

                const key = decodeURIComponent(rawKey);
                const value = decodeURIComponent(rawValue);
                acc[key] = value;
                return acc;
            }, {} as { [key: string]: any });
    }

    private getDefaultMenu(): MenuItem[] {
        return [
            {
                label: 'Operations Command',
                items: [
                    { label: 'Control Tower Dashboard', icon: 'pi pi-fw pi-chart-bar', routerLink: ['/dashboard'] },
                    { label: 'Role Operations & RF Simulator', icon: 'pi pi-fw pi-th-large', routerLink: ['/role-dashboard'] },
                    { label: 'Dock Appointments & Calendar', icon: 'pi pi-fw pi-calendar', routerLink: ['/dock-calendar'] },
                    { label: 'Inbound GRN & Receiving', icon: 'pi pi-fw pi-box', routerLink: ['/inbound-grn'] },
                    { label: 'Purchase Orders & PO Creation', icon: 'pi pi-fw pi-file', routerLink: ['/po-creation'] },
                    { label: 'Advance Shipping Notice (ASN)', icon: 'pi pi-fw pi-truck', routerLink: ['/asn-management'] },
                    {
                        label: 'Receiving & Putaway',
                        icon: 'pi pi-fw pi-inbox',
                        routerLink: ['/putaway'],
                        items: [
                            { label: 'Combined View', icon: 'pi pi-fw pi-clone', routerLink: ['/putaway'], command: () => this.wmsService.setPutawayActiveTab('dual') },
                            { label: 'RF Scanner Feed', icon: 'pi pi-fw pi-qrcode', routerLink: ['/putaway'], command: () => this.wmsService.setPutawayActiveTab('scanner') },
                            { label: 'Task Registry Table', icon: 'pi pi-fw pi-list', routerLink: ['/putaway'], command: () => this.wmsService.setPutawayActiveTab('table') },
                            { label: 'Picker Operator Admin', icon: 'pi pi-fw pi-shield', routerLink: ['/putaway'], command: () => this.wmsService.setPutawayActiveTab('admin') }
                        ]
                    },
                    { label: 'Dispatch Gate & Yard Ops', icon: 'pi pi-fw pi-send', routerLink: ['/dispatch-yard'] }
                ]
            },
            {
                label: 'Inventory & Stock Management',
                items: [
                    { label: 'Item-Wise Detailed Inventory', icon: 'pi pi-fw pi-table', routerLink: ['/item-wise-inventory'] },
                    { label: 'Storage Units & LPNs (FUA)', icon: 'pi pi-fw pi-database', routerLink: ['/fua-storage'] },
                    { label: 'Inventory & Bin Lookup', icon: 'pi pi-fw pi-search', routerLink: ['/inventory'] }
                ]
            },
            {
                label: 'Quality & Compliance (QC)',
                items: [
                    {
                        label: 'Quality Control & Inspection Hub',
                        icon: 'pi pi-fw pi-shield',
                        routerLink: ['/qc-inspection'],
                        items: [
                            { label: 'Inbound QC Inspection Queue', icon: 'pi pi-fw pi-box', routerLink: ['/qc-inspection'], command: () => this.wmsService.setQcActiveTab('inbound-qc') },
                            { label: 'Quarantine & Isolation Zone', icon: 'pi pi-fw pi-exclamation-triangle', routerLink: ['/qc-inspection'], command: () => this.wmsService.setQcActiveTab('quarantine') },
                            { label: 'Scrap & RTV Disposition', icon: 'pi pi-fw pi-trash', routerLink: ['/qc-inspection'], command: () => this.wmsService.setQcActiveTab('disposition') },
                            { label: 'QC Audit Logs & COA Records', icon: 'pi pi-fw pi-file-edit', routerLink: ['/qc-inspection'], command: () => this.wmsService.setQcActiveTab('audit-logs') }
                        ]
                    }
                ]
            },
            {
                label: 'Fulfillment & Warehouse Ops',
                items: [
                    { label: 'Sales Order Creation & Demand', icon: 'pi pi-fw pi-shopping-bag', routerLink: ['/order-creation'] },
                    { label: 'Order Pipeline & Waves', icon: 'pi pi-fw pi-list', routerLink: ['/order-wave'] },
                    { label: 'Picking & Pack Verify', icon: 'pi pi-fw pi-check-square', routerLink: ['/picking-packing'] },
                    { label: 'Cycle Counting & Audits', icon: 'pi pi-fw pi-sync', routerLink: ['/cycle-count'] },
                    { label: 'IoT Telemetry Network', icon: 'pi pi-fw pi-wifi', routerLink: ['/iot-sensor'] },
                    { label: 'Warehouse Heatmap Analytics', icon: 'pi pi-fw pi-map', routerLink: ['/heatmap'] },
                    { label: 'Video Analytics & ANPR', icon: 'pi pi-fw pi-video', routerLink: ['/video-analytics'] },
                    { label: 'AI Predictive Insights', icon: 'pi pi-fw pi-bolt', routerLink: ['/analytics-ai'] },
                    {
                        label: 'Alerts & Escalations',
                        icon: 'pi pi-fw pi-bell',
                        routerLink: ['/alerts'],
                        items: [
                            { label: 'Alert Center & SLA Matrix', icon: 'pi pi-fw pi-bell', routerLink: ['/alerts'], command: () => this.wmsService.setAlertsActiveTab('matrix') },
                            { label: 'In-App Notification Center', icon: 'pi pi-fw pi-envelope', routerLink: ['/alerts'], command: () => this.wmsService.setAlertsActiveTab('in-app-notifications') }
                        ]
                    }
                ]
            },
            {
                label: 'Master Data & Governance',
                items: [
                    { label: 'Client Companies', icon: 'pi pi-fw pi-building', routerLink: ['/clients'] },
                    { label: 'Products / SKU Master', icon: 'pi pi-fw pi-tags', routerLink: ['/sku-master'] },
                    { label: 'Locations Hierarchy', icon: 'pi pi-fw pi-map-marker', routerLink: ['/locations'] },
                    { label: 'Carriers & Drivers', icon: 'pi pi-fw pi-car', routerLink: ['/carriers-drivers'] },
                    { label: 'System Reports & Export', icon: 'pi pi-fw pi-file-excel', routerLink: ['/reports'] },
                    {
                        label: 'Users, Groups & Role Master (RBAC)',
                        icon: 'pi pi-fw pi-users',
                        routerLink: ['/users-rbac'],
                        items: [
                            { label: 'User Management Directory', icon: 'pi pi-fw pi-user', routerLink: ['/users-rbac'], command: () => this.wmsService.setRbacActiveTab('directory') },
                            { label: 'User Groups & Group-RBAC', icon: 'pi pi-fw pi-users', routerLink: ['/users-rbac'], command: () => this.wmsService.setRbacActiveTab('groups') },
                            { label: 'Role & Module Matrix', icon: 'pi pi-fw pi-lock', routerLink: ['/users-rbac'], command: () => this.wmsService.setRbacActiveTab('matrix') },
                            { label: 'Operator Skills & Certifications', icon: 'pi pi-fw pi-id-card', routerLink: ['/users-rbac'], command: () => this.wmsService.setRbacActiveTab('skills') }
                        ]
                    },
                    { label: 'System Configuration', icon: 'pi pi-fw pi-cog', routerLink: ['/system-config'] },
                    { label: 'Integration Hub & APIs', icon: 'pi pi-fw pi-share-alt', routerLink: ['/integration-hub'] },
                    {
                        label: 'Master Setup Engine',
                        icon: 'pi pi-fw pi-sliders-h',
                        routerLink: ['/setup-engine'],
                        items: [
                            { label: 'Warehouse Setup', icon: 'pi pi-fw pi-building', routerLink: ['/setup-engine'], command: () => this.wmsService.setSetupActiveCategory('warehouse') },
                            { label: 'Material Setup', icon: 'pi pi-fw pi-box', routerLink: ['/setup-engine'], command: () => this.wmsService.setSetupActiveCategory('material') },
                            { label: 'Device Topology', icon: 'pi pi-fw pi-server', routerLink: ['/setup-engine'], command: () => this.wmsService.setSetupActiveCategory('devices') },
                            { label: 'Task Management', icon: 'pi pi-fw pi-users', routerLink: ['/setup-engine'], command: () => this.wmsService.setSetupActiveCategory('task') },
                            { label: 'Compliance Labeling', icon: 'pi pi-fw pi-file', routerLink: ['/setup-engine'], command: () => this.wmsService.setSetupActiveCategory('labeling') },
                            { label: 'WMS Rules Engine', icon: 'pi pi-fw pi-sliders-h', routerLink: ['/setup-engine'], command: () => this.wmsService.setSetupActiveCategory('rules') },
                            { label: 'Inbound & Procurement Setup', icon: 'pi pi-fw pi-shopping-cart', routerLink: ['/setup-engine'], command: () => this.wmsService.setSetupActiveCategory('inbound') },
                            { label: 'Outbound Setup', icon: 'pi pi-fw pi-send', routerLink: ['/setup-engine'], command: () => this.wmsService.setSetupActiveCategory('outbound') }
                        ]
                    },
                    { label: 'Warehouse Control Board', icon: 'pi pi-fw pi-desktop', routerLink: ['/control-board'] },
                    { label: 'Superuser & Governance', icon: 'pi pi-fw pi-lock', routerLink: ['/superuser'] }
                ]
            }
        ];
    }
}
