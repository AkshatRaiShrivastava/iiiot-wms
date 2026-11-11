import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import type { UserRole } from '../../core/models/wms.types';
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
export class AppMenu implements OnInit, OnDestroy {
    model: MenuItem[] = [];
    private sub = new Subscription();
    private activeRole: string = '';

    constructor(
        private dataService: DataserviceService,
        private wmsService: WmsService
    ) {}

    ngOnInit() {
        this.sub.add(
            this.wmsService.currentUser$.subscribe((user) => {
                const role = user?.role || 'Administrator';
                if (role !== this.activeRole || this.model.length === 0) {
                    this.activeRole = role;
                    this.loadMenuForRole(role);
                }
            })
        );
    }

    ngOnDestroy() {
        this.sub.unsubscribe();
    }

    public loadMenuForRole(role: string): void {
        this.dataService.getMenu(role).subscribe({
            next: (menuData: any) => {
                const mapped = Array.isArray(menuData) && menuData.length > 0 ? this.mapMenuItems(menuData) : [];
                this.model = mapped.length > 0 ? mapped : this.getFilteredDefaultMenu(role);
                this.ensureOutboundPipelineCategory(role);
            },
            error: () => {
                this.model = this.getFilteredDefaultMenu(role);
                this.ensureOutboundPipelineCategory(role);
            }
        });
    }

    private ensureOutboundPipelineCategory(role: string): void {
        const canViewAnyOutbound = 
            role === 'Administrator' || 
            role === 'Facility Warehouse Admin' ||
            this.wmsService.canViewModule(8, role as UserRole) || 
            this.wmsService.canViewModule(9, role as UserRole) ||
            this.wmsService.canViewModule(26, role as UserRole) ||
            this.wmsService.canViewModule(32, role as UserRole);

        if (!canViewAnyOutbound) return;

        const outboundCategory = this.buildOutboundPipelineCategory(role);

        // Ensure category is placed right after Operations Command
        const existingIndex = this.model.findIndex(m => m.label && m.label.includes('Outbound Fulfillment'));
        if (existingIndex >= 0) {
            this.model[existingIndex] = outboundCategory;
        } else {
            const opsIndex = this.model.findIndex(m => m.label && m.label.includes('Operations Command'));
            if (opsIndex >= 0) {
                this.model.splice(opsIndex + 1, 0, outboundCategory);
            } else {
                this.model.unshift(outboundCategory);
            }
        }

        // Clean up redundant outbound entries from Fulfillment & Warehouse Ops
        const fulCat = this.model.find(m => m.label === 'Fulfillment & Warehouse Ops');
        if (fulCat && fulCat.items) {
            const outboundLinks = ['/order-creation', '/order-wave', '/picking-packing', '/outbound-qc'];
            fulCat.items = fulCat.items.filter(it => {
                const link = Array.isArray(it.routerLink) ? it.routerLink[0] : (it.routerLink || '');
                return !outboundLinks.includes(link);
            });
        }
    }

    public buildOutboundPipelineCategory(role: string): MenuItem {
        return {
            label: 'Outbound Fulfillment Pipeline',
            items: [
                {
                    label: '👑 Outbound Order Admin Center',
                    icon: 'pi pi-fw pi-crown',
                    routerLink: ['/outbound-admin'],
                    styleClass: 'font-bold text-indigo-600'
                },
                {
                    label: 'Stage 1: Order Ingestion & Demand',
                    icon: 'pi pi-fw pi-shopping-cart',
                    items: [
                        {
                            label: 'Sales Order Creation & Entry',
                            icon: 'pi pi-fw pi-plus-circle',
                            routerLink: ['/order-creation']
                        },
                        {
                            label: 'Order Demand Pool & Backlog',
                            icon: 'pi pi-fw pi-inbox',
                            routerLink: ['/order-wave'],
                            queryParams: { tab: 'demand' },
                            command: () => this.wmsService.setOrderWaveActiveTab('demand')
                        }
                    ]
                },
                {
                    label: 'Stage 2: Wave Planning & Allocation',
                    icon: 'pi pi-fw pi-sliders-h',
                    items: [
                        {
                            label: 'Wave Release Workbench',
                            icon: 'pi pi-fw pi-play-circle',
                            routerLink: ['/order-wave'],
                            queryParams: { tab: 'waves' },
                            command: () => this.wmsService.setOrderWaveActiveTab('waves')
                        },
                        {
                            label: 'Detailing & Allocation Rules',
                            icon: 'pi pi-fw pi-calculator',
                            routerLink: ['/order-wave'],
                            queryParams: { tab: 'strategies' },
                            command: () => this.wmsService.setOrderWaveActiveTab('strategies')
                        },
                        {
                            label: 'Wave Templates Master',
                            icon: 'pi pi-fw pi-file',
                            routerLink: ['/order-wave'],
                            queryParams: { tab: 'templates' },
                            command: () => this.wmsService.setOrderWaveActiveTab('templates')
                        },
                        {
                            label: 'Pick Slips & Packaging Routing',
                            icon: 'pi pi-fw pi-sitemap',
                            routerLink: ['/order-wave'],
                            queryParams: { tab: 'pickslips' },
                            command: () => this.wmsService.setOrderWaveActiveTab('pickslips')
                        }
                    ]
                },
                {
                    label: 'Stage 3: Directed Floor Picking',
                    icon: 'pi pi-fw pi-compass',
                    items: [
                        {
                            label: 'Pick Task Register & Dispatch',
                            icon: 'pi pi-fw pi-list',
                            routerLink: ['/picking-packing'],
                            queryParams: { tab: 'PickTasks' },
                            command: () => this.wmsService.setPickingPackingActiveSubTab('PickTasks')
                        },
                        {
                            label: 'Handheld Mobile RF Terminal',
                            icon: 'pi pi-fw pi-qrcode',
                            routerLink: ['/picking-packing'],
                            queryParams: { tab: 'MobilePick' },
                            command: () => this.wmsService.setPickingPackingActiveSubTab('MobilePick')
                        }
                    ]
                },
                {
                    label: 'Stage 4: Outbound Pre-Pack QC Audit',
                    icon: 'pi pi-fw pi-shield',
                    items: [
                        {
                            label: 'Staging Pre-Pack QC Queue',
                            icon: 'pi pi-fw pi-check-circle',
                            routerLink: ['/outbound-qc'],
                            queryParams: { tab: 'queue' },
                            command: () => this.wmsService.setOutboundQcActiveTab('queue')
                        },
                        {
                            label: 'Damaged & Quarantined Holds',
                            icon: 'pi pi-fw pi-exclamation-triangle',
                            routerLink: ['/outbound-qc'],
                            queryParams: { tab: 'damage' },
                            command: () => this.wmsService.setOutboundQcActiveTab('damage')
                        },
                        {
                            label: 'QC Audit Trail & COA Records',
                            icon: 'pi pi-fw pi-file-edit',
                            routerLink: ['/outbound-qc'],
                            queryParams: { tab: 'history' },
                            command: () => this.wmsService.setOutboundQcActiveTab('history')
                        }
                    ]
                },
                {
                    label: 'Stage 5: Cartonization & Pack Station',
                    icon: 'pi pi-fw pi-box',
                    items: [
                        {
                            label: 'Pack Station Console & Dual Scale',
                            icon: 'pi pi-fw pi-desktop',
                            routerLink: ['/picking-packing'],
                            queryParams: { tab: 'PackStation' },
                            command: () => this.wmsService.setPickingPackingActiveSubTab('PackStation')
                        },
                        {
                            label: 'Box Master & Packaging Specs',
                            icon: 'pi pi-fw pi-box',
                            routerLink: ['/setup-engine'],
                            queryParams: { tab: 'outbound' },
                            command: () => this.wmsService.setSetupActiveCategory('outbound')
                        }
                    ]
                },
                {
                    label: 'Stage 5.5: Outbound Putaway & Staging',
                    icon: 'pi pi-fw pi-arrow-right-arrow-left',
                    items: [
                        {
                            label: 'Outbound Staging Transfer',
                            icon: 'pi pi-fw pi-share-alt',
                            routerLink: ['/outbound-putaway']
                        }
                    ]
                },
                {
                    label: 'Stage 6: Multi-Stop Trips & Dock Scheduling',
                    icon: 'pi pi-fw pi-calendar-plus',
                    items: [
                        {
                            label: 'Multi-Stop Trip Consolidation',
                            icon: 'pi pi-fw pi-map',
                            routerLink: ['/order-wave'],
                            queryParams: { tab: 'trips' },
                            command: () => this.wmsService.setOrderWaveActiveTab('trips')
                        },
                        {
                            label: 'Dock Door Appointment Calendar',
                            icon: 'pi pi-fw pi-calendar',
                            routerLink: ['/dock-calendar'],
                            queryParams: { tab: 'calendar' }
                        }
                    ]
                },
                {
                    label: 'Stage 7: Staging, Trailer Loading & Yard Gate',
                    icon: 'pi pi-fw pi-truck',
                    items: [
                        {
                            label: 'Outbound Staging & Trailer Loading',
                            icon: 'pi pi-fw pi-th-large',
                            routerLink: ['/dispatch-yard'],
                            queryParams: { tab: 'staging' }
                        },
                        {
                            label: 'Security Gate & Yard Check-Out',
                            icon: 'pi pi-fw pi-send',
                            routerLink: ['/dispatch-yard'],
                            queryParams: { tab: 'gate' }
                        }
                    ]
                },
                {
                    label: 'Stage 8: Ship Confirm & EDI 856 ASN',
                    icon: 'pi pi-fw pi-file-export',
                    items: [
                        {
                            label: 'Confirm Shipment & Stock Relief',
                            icon: 'pi pi-fw pi-check-square',
                            routerLink: ['/dispatch-yard'],
                            queryParams: { tab: 'ship-confirm' }
                        },
                        {
                            label: 'EDI 856 Despatch Advice (ASN) Hub',
                            icon: 'pi pi-fw pi-share-alt',
                            routerLink: ['/integration-hub'],
                            queryParams: { tab: 'edi856' }
                        },
                        {
                            label: 'Completed Deliveries & Invoicing',
                            icon: 'pi pi-fw pi-receipt',
                            routerLink: ['/order-wave'],
                            queryParams: { tab: 'deliveries' },
                            command: () => this.wmsService.setOrderWaveActiveTab('deliveries')
                        }
                    ]
                }
            ]
        };
    }

    private mapMenuItems(items: any[]): MenuItem[] {
        if (!items?.length) return [];

        return items.map(item => {
            const hasChildren = (item.items && item.items.length > 0) || (item.children && item.children.length > 0);
            const routeConfig = hasChildren ? {} : this.resolveRouteConfig(item.routerLink || item.url);
            let command: any = undefined;
            const tabParam = item.queryParams?.tab || routeConfig.queryParams?.['tab'];
            const linkPath = Array.isArray(routeConfig.routerLink) ? routeConfig.routerLink[0] : (routeConfig.routerLink || '');

            if (tabParam) {
                if (linkPath === '/putaway') {
                    command = () => this.wmsService.setPutawayActiveTab(tabParam);
                } else if (linkPath === '/qc-inspection') {
                    command = () => this.wmsService.setQcActiveTab(tabParam);
                } else if (linkPath === '/outbound-qc') {
                    command = () => this.wmsService.setOutboundQcActiveTab(tabParam as any);
                } else if (linkPath === '/order-wave') {
                    command = () => this.wmsService.setOrderWaveActiveTab(tabParam as any);
                } else if (linkPath === '/picking-packing') {
                    command = () => this.wmsService.setPickingPackingActiveSubTab(tabParam as any);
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

    private getFilteredDefaultMenu(role: string): MenuItem[] {
        const fullDefault = this.getDefaultMenu();
        if (role === 'Administrator' || role === 'Facility Warehouse Admin') {
            return fullDefault;
        }

        const moduleMap: { [route: string]: number } = {
            '/dashboard': 1,
            '/role-dashboard': 31,
            '/dock-calendar': 2,
            '/calendar-dock': 2,
            '/inbound-grn': 3,
            '/po-creation': 25,
            '/asn-management': 27,
            '/putaway': 4,
            '/dispatch-yard': 6,
            '/item-wise-inventory': 30,
            '/fua-storage': 5,
            '/inventory': 7,
            '/qc-inspection': 26,
            '/outbound-qc': 26,
            '/order-creation': 32,
            '/order-wave': 8,
            '/picking-packing': 9,
            '/cycle-count': 10,
            '/iot-sensor': 11,
            '/heatmap': 28,
            '/video-analytics': 12,
            '/analytics-ai': 13,
            '/alerts': 14,
            '/clients': 15,
            '/suppliers': 34,
            '/sku-master': 16,
            '/locations': 17,
            '/carriers-drivers': 18,
            '/reports': 19,
            '/users-rbac': 20,
            '/system-config': 21,
            '/integration-hub': 22,
            '/setup-engine': 23,
            '/control-board': 24,
            '/superuser': 29
        };

        const filterItems = (items: MenuItem[]): MenuItem[] => {
            return items
                .map(item => {
                    if (item.items && item.items.length > 0) {
                        const childItems = filterItems(item.items);
                        return { ...item, items: childItems };
                    }
                    return item;
                })
                .filter(item => {
                    if (item.items !== undefined) {
                        return item.items.length > 0;
                    }
                    const link = Array.isArray(item.routerLink) ? item.routerLink[0] : (item.routerLink || '');
                    const modId = moduleMap[link];
                    if (!modId) return true;
                    return this.wmsService.canViewModule(modId, role as UserRole);
                });
        };

        return fullDefault
            .map(category => {
                if (!category.items) return category;
                const filteredItems = filterItems(category.items);
                return { ...category, items: filteredItems };
            })
            .filter(category => category.items && category.items.length > 0);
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
                        items: [
                            { label: 'Combined View', icon: 'pi pi-fw pi-clone', routerLink: ['/putaway'], queryParams: { tab: 'dual' }, command: () => this.wmsService.setPutawayActiveTab('dual') },
                            { label: 'RF Scanner Feed', icon: 'pi pi-fw pi-qrcode', routerLink: ['/putaway'], queryParams: { tab: 'scanner' }, command: () => this.wmsService.setPutawayActiveTab('scanner') },
                            { label: 'Task Registry Table', icon: 'pi pi-fw pi-list', routerLink: ['/putaway'], queryParams: { tab: 'table' }, command: () => this.wmsService.setPutawayActiveTab('table') },
                            { label: 'Picker Operator Admin', icon: 'pi pi-fw pi-shield', routerLink: ['/putaway'], queryParams: { tab: 'admin' }, command: () => this.wmsService.setPutawayActiveTab('admin') }
                        ]
                    },
                    { label: 'Dispatch Gate & Yard Ops', icon: 'pi pi-fw pi-send', routerLink: ['/dispatch-yard'] }
                ]
            },
            this.buildOutboundPipelineCategory('Administrator'),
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
                        label: 'Inbound Quality & Quarantine Hub',
                        icon: 'pi pi-fw pi-box',
                        items: [
                            { label: 'Inbound QC Inspection Queue', icon: 'pi pi-fw pi-box', routerLink: ['/qc-inspection'], queryParams: { tab: 'inbound-qc' }, command: () => this.wmsService.setQcActiveTab('inbound-qc') },
                            { label: 'Quarantine & Isolation Zone', icon: 'pi pi-fw pi-exclamation-triangle', routerLink: ['/qc-inspection'], queryParams: { tab: 'quarantine' }, command: () => this.wmsService.setQcActiveTab('quarantine') },
                            { label: 'Scrap & RTV Disposition', icon: 'pi pi-fw pi-trash', routerLink: ['/qc-inspection'], queryParams: { tab: 'disposition' }, command: () => this.wmsService.setQcActiveTab('disposition') },
                            { label: 'QC Audit Logs & COA Records', icon: 'pi pi-fw pi-file-edit', routerLink: ['/qc-inspection'], queryParams: { tab: 'audit-logs' }, command: () => this.wmsService.setQcActiveTab('audit-logs') }
                        ]
                    },
                    {
                        label: 'Outbound Pre-Ship QC Audit',
                        icon: 'pi pi-fw pi-shield',
                        items: [
                            { label: 'Pre-Pack QC Inspection Queue', icon: 'pi pi-fw pi-check-square', routerLink: ['/outbound-qc'], queryParams: { tab: 'queue' }, command: () => this.wmsService.setOutboundQcActiveTab('queue') },
                            { label: 'Damaged & Quarantined Holds', icon: 'pi pi-fw pi-exclamation-triangle', routerLink: ['/outbound-qc'], queryParams: { tab: 'damage' }, command: () => this.wmsService.setOutboundQcActiveTab('damage') },
                            { label: 'Outbound Audit History & COA', icon: 'pi pi-fw pi-file-edit', routerLink: ['/outbound-qc'], queryParams: { tab: 'history' }, command: () => this.wmsService.setOutboundQcActiveTab('history') }
                        ]
                    }
                ]
            },
            {
                label: 'Fulfillment & Warehouse Ops',
                items: [
                    { label: 'Cycle Counting & Audits', icon: 'pi pi-fw pi-sync', routerLink: ['/cycle-count'] },
                    { label: 'IoT Telemetry Network', icon: 'pi pi-fw pi-wifi', routerLink: ['/iot-sensor'] },
                    { label: 'Warehouse Heatmap Analytics', icon: 'pi pi-fw pi-map', routerLink: ['/heatmap'] },
                    { label: 'Video Analytics & ANPR', icon: 'pi pi-fw pi-video', routerLink: ['/video-analytics'] },
                    { label: 'AI Predictive Insights', icon: 'pi pi-fw pi-bolt', routerLink: ['/analytics-ai'] },
                    {
                        label: 'Alerts & Escalations',
                        icon: 'pi pi-fw pi-bell',
                        items: [
                            { label: 'Alert Center & SLA Matrix', icon: 'pi pi-fw pi-bell', routerLink: ['/alerts'], queryParams: { tab: 'matrix' }, command: () => this.wmsService.setAlertsActiveTab('matrix') },
                            { label: 'In-App Notification Center', icon: 'pi pi-fw pi-envelope', routerLink: ['/alerts'], queryParams: { tab: 'in-app-notifications' }, command: () => this.wmsService.setAlertsActiveTab('in-app-notifications') }
                        ]
                    }
                ]
            },
            {
                label: 'Master Data & Governance',
                items: [
                    { label: 'Client Companies', icon: 'pi pi-fw pi-building', routerLink: ['/clients'] },
                    { label: 'Suppliers / Vendors', icon: 'pi pi-fw pi-truck', routerLink: ['/suppliers'] },
                    { label: 'Products / SKU Master', icon: 'pi pi-fw pi-tags', routerLink: ['/sku-master'] },
                    { label: 'Locations Hierarchy', icon: 'pi pi-fw pi-map-marker', routerLink: ['/locations'] },
                    { label: 'Carriers & Drivers', icon: 'pi pi-fw pi-car', routerLink: ['/carriers-drivers'] },
                    { label: 'System Reports & Export', icon: 'pi pi-fw pi-file-excel', routerLink: ['/reports'] },
                    {
                        label: 'Users, Groups & Role Master (RBAC)',
                        icon: 'pi pi-fw pi-users',
                        items: [
                            { label: 'User Management Directory', icon: 'pi pi-fw pi-user', routerLink: ['/users-rbac'], queryParams: { tab: 'directory' }, command: () => this.wmsService.setRbacActiveTab('directory') },
                            { label: 'User Groups & Group-RBAC', icon: 'pi pi-fw pi-users', routerLink: ['/users-rbac'], queryParams: { tab: 'groups' }, command: () => this.wmsService.setRbacActiveTab('groups') },
                            { label: 'Role & Module Matrix', icon: 'pi pi-fw pi-lock', routerLink: ['/users-rbac'], queryParams: { tab: 'matrix' }, command: () => this.wmsService.setRbacActiveTab('matrix') },
                            { label: 'Operator Skills & Certifications', icon: 'pi pi-fw pi-id-card', routerLink: ['/users-rbac'], queryParams: { tab: 'skills' }, command: () => this.wmsService.setRbacActiveTab('skills') }
                        ]
                    },
                    { label: 'System Configuration', icon: 'pi pi-fw pi-cog', routerLink: ['/system-config'] },
                    { label: 'Integration Hub & APIs', icon: 'pi pi-fw pi-share-alt', routerLink: ['/integration-hub'] },
                    {
                        label: 'Master Setup Engine',
                        icon: 'pi pi-fw pi-sliders-h',
                        items: [
                            { label: 'Warehouse Setup', icon: 'pi pi-fw pi-building', routerLink: ['/setup-engine'], queryParams: { tab: 'warehouse' }, command: () => this.wmsService.setSetupActiveCategory('warehouse') },
                            { label: 'Material Setup', icon: 'pi pi-fw pi-box', routerLink: ['/setup-engine'], queryParams: { tab: 'material' }, command: () => this.wmsService.setSetupActiveCategory('material') },
                            { label: 'Device Topology', icon: 'pi pi-fw pi-server', routerLink: ['/setup-engine'], queryParams: { tab: 'devices' }, command: () => this.wmsService.setSetupActiveCategory('devices') },
                            { label: 'Task Management', icon: 'pi pi-fw pi-users', routerLink: ['/setup-engine'], queryParams: { tab: 'task' }, command: () => this.wmsService.setSetupActiveCategory('task') },
                            { label: 'Compliance Labeling', icon: 'pi pi-fw pi-file', routerLink: ['/setup-engine'], queryParams: { tab: 'labeling' }, command: () => this.wmsService.setSetupActiveCategory('labeling') },
                            { label: 'WMS Rules Engine', icon: 'pi pi-fw pi-sliders-h', routerLink: ['/setup-engine'], queryParams: { tab: 'rules' }, command: () => this.wmsService.setSetupActiveCategory('rules') },
                            { label: 'Inbound & Procurement Setup', icon: 'pi pi-fw pi-shopping-cart', routerLink: ['/setup-engine'], queryParams: { tab: 'inbound' }, command: () => this.wmsService.setSetupActiveCategory('inbound') },
                            { label: 'Outbound Setup', icon: 'pi pi-fw pi-send', routerLink: ['/setup-engine'], queryParams: { tab: 'outbound' }, command: () => this.wmsService.setSetupActiveCategory('outbound') }
                        ]
                    },
                    { label: 'Warehouse Control Board', icon: 'pi pi-fw pi-desktop', routerLink: ['/control-board'] },
                    { label: 'Superuser & Governance', icon: 'pi pi-fw pi-lock', routerLink: ['/superuser'] }
                ]
            }
        ];
    }
}
