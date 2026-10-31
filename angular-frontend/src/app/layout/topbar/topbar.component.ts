import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SiteName, UserProfile, InAppNotification } from '../../core/models/wms.types';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../core/components/icon/icon.component';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.css',
})
export class TopbarComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  activeModuleId = 1;
  activeModuleName = 'Control Tower Dashboard';
  simulationActive = true;
  openAlertCount = 0;
  currentUser: UserProfile | null = null;
  showUserDropdown = false;
  showNotificationModal = false;

  // In-App Notifications
  inAppNotifications: InAppNotification[] = [];
  unreadNotificationCount = 0;
  selectedFilterTab: 'UNREAD' | 'INBOUND' | 'QUALITY' | 'ALL' = 'UNREAD';
  notificationSearchQuery = '';

  // Manual Notification Dispatcher Form State
  showBroadcastForm = false;
  broadcastData = {
    title: '',
    message: '',
    category: 'Inbound' as 'Inbound' | 'Quality' | 'Inventory' | 'Outbound' | 'System',
    notificationType: 'PO_APPROVED',
    priority: 'Normal' as 'Normal' | 'High' | 'Critical' | 'Info',
    targetRole: 'All Roles',
    targetSite: 'CFS Bhiwandi',
    entityId: '',
  };
  isBroadcasting = false;
  broadcastSuccessMsg = '';

  private moduleNames: Record<number, string> = {
    1: 'Control Tower Operations Dashboard',
    2: 'Dock Calendar & Vehicle Appointment Scheduling',
    3: 'Inbound Gate Receiving & GRN Verification',
    4: 'Receiving Inspection & Directed Putaway Tasks',
    5: 'LPN Management & Storage Units (Pallet Tracking)',
    6: 'Outbound Dispatch Gate & Yard Operations',
    7: 'Inventory Search & Bin Location Visibility',
    8: 'Order Processing & Wave Planning Engine',
    9: 'Picking Tasks & Pack Verification Camera',
    10: 'Cycle Counting & Scale Variance Audit',
    11: 'IoT Sensor Telemetry & MQTT Monitor',
    12: 'Video Analytics & ANPR License Plate Watch',
    13: 'Analytics & AI Predictive Insights Engine',
    14: 'Alert Center & SLA Escalation Matrix',
    15: 'Client Companies & Depositor Master',
    16: 'Product Catalog / SKU Master Registry',
    17: 'Locations & Bin Hierarchy Setup',
    18: 'Transport Carriers & Drivers Registry',
    19: 'System Reports & Regulatory FSSAI Export',
    20: 'Users & Role-Based Access Control (RBAC)',
    21: 'System Global Configurations',
    22: 'Integration Hub & REST/EDI Connectors',
    23: 'Master Setup Engine & 24-Screen Suite',
    24: 'Warehouse Control Board & Fleet Monitor',
    25: 'Purchase Orders & Inbound PO Creation',
    26: 'Quality Control & Inspection Hub',
    27: 'Advance Shipping Notice (ASN) Management',
  };

  warehouses: any[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.broadcastData.targetSite = s;
    });
    this.wmsService.currentUser$.subscribe((u) => (this.currentUser = u));
    this.wmsService.masterSetupRecords$.subscribe((recs) => {
      if (recs && recs['organizations']) {
        this.warehouses = recs['organizations'];
        if (this.isSuperUser && this.warehouses.length > 0) {
          const exists = this.warehouses.some((w) => (w.name || w.code) === this.currentSite);
          if (!exists) {
            const firstWh = this.warehouses[0].name || this.warehouses[0].code;
            this.currentSite = firstWh;
            this.wmsService.setCurrentSite(firstWh);
          }
        }
      }
    });
    this.wmsService.activeModuleId$.subscribe((id) => {
      this.activeModuleId = id;
      this.activeModuleName = this.moduleNames[id] || 'Control Tower Operations';
    });
    this.wmsService.liveSimulation$.subscribe((sim) => (this.simulationActive = sim));
    this.wmsService.alerts$.subscribe((alerts) => {
      this.openAlertCount = alerts.filter((a) => a.status === 'Open').length;
    });

    // In-App Notification Streams
    this.wmsService.inAppNotifications$.subscribe((list) => {
      this.inAppNotifications = list;
    });
    this.wmsService.unreadInAppCount$.subscribe((c) => {
      this.unreadNotificationCount = c;
    });
  }

  get isSuperUser(): boolean {
    return this.currentUser?.role === 'Administrator' || this.currentUser?.role === 'Corporate';
  }

  get filteredNotifications(): InAppNotification[] {
    let list = this.inAppNotifications.filter((n) => !n.isRead);

    if (this.notificationSearchQuery.trim()) {
      const q = this.notificationSearchQuery.toLowerCase().trim();
      list = list.filter(
        (n) =>
          n.title?.toLowerCase().includes(q) ||
          n.message?.toLowerCase().includes(q) ||
          n.entityId?.toLowerCase().includes(q) ||
          n.category?.toLowerCase().includes(q) ||
          n.priority?.toLowerCase().includes(q) ||
          n.notificationType?.toLowerCase().includes(q)
      );
    }

    return list;
  }

  onSiteChange(newSite: string): void {
    if (newSite) {
      this.currentSite = newSite;
      this.wmsService.setCurrentSite(newSite);
      this.broadcastData.targetSite = newSite;
      this.wmsService.fetchInAppNotifications();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-profile-wrapper')) {
      this.showUserDropdown = false;
    }
  }

  openNotificationModal(event?: Event): void {
    if (event) event.stopPropagation();
    this.showNotificationModal = true;
    this.showUserDropdown = false;
    this.selectedFilterTab = 'UNREAD';
    this.broadcastSuccessMsg = '';
    this.wmsService.fetchInAppNotifications();
  }

  closeNotificationModal(): void {
    this.showNotificationModal = false;
    this.showBroadcastForm = false;
    this.broadcastSuccessMsg = '';
  }

  setFilterTab(tab: 'UNREAD' | 'INBOUND' | 'QUALITY' | 'ALL', event?: Event): void {
    if (event) event.stopPropagation();
    this.selectedFilterTab = tab;
  }

  toggleBroadcastForm(): void {
    this.showBroadcastForm = !this.showBroadcastForm;
    this.broadcastSuccessMsg = '';
  }

  async submitBroadcastNotification(): Promise<void> {
    if (!this.broadcastData.title.trim() || !this.broadcastData.message.trim()) return;

    this.isBroadcasting = true;
    try {
      await this.wmsService.triggerInAppNotification({
        title: this.broadcastData.title.trim(),
        message: this.broadcastData.message.trim(),
        category: this.broadcastData.category,
        notificationType: this.broadcastData.notificationType,
        priority: this.broadcastData.priority,
        targetRole: this.broadcastData.targetRole === 'All Roles' ? undefined : this.broadcastData.targetRole,
        targetSite: this.broadcastData.targetSite,
        entityId: this.broadcastData.entityId.trim() || undefined,
        entityType: this.broadcastData.category === 'Inbound' ? 'InboundOps' : 'SystemOps',
      });

      this.broadcastSuccessMsg = 'Broadcast notification dispatched successfully to ' + this.broadcastData.targetSite;
      this.broadcastData.title = '';
      this.broadcastData.message = '';
      this.broadcastData.entityId = '';
      this.showBroadcastForm = false;
    } catch (err: any) {
      console.error('Failed to broadcast notification', err);
    } finally {
      this.isBroadcasting = false;
    }
  }

  async markAsRead(notification: InAppNotification, event?: Event): Promise<void> {
    if (event) event.stopPropagation();
    await this.wmsService.markInAppNotificationAsRead(notification.id);
  }

  async markAllAsRead(event?: Event): Promise<void> {
    if (event) event.stopPropagation();
    await this.wmsService.markAllInAppNotificationsAsRead();
  }

  onNotificationClick(notification: InAppNotification): void {
    if (!notification.isRead) {
      this.wmsService.markInAppNotificationAsRead(notification.id);
    }

    const type = notification.notificationType || '';
    const entity = notification.entityType || '';
    const actionUrl = notification.actionUrl || '';

    if (type.startsWith('PO_') || entity === 'PurchaseOrder' || actionUrl.includes('po')) {
      this.wmsService.setActiveModuleId(25);
    } else if (type.startsWith('ASN_') || entity === 'AsnNotice' || actionUrl.includes('asn')) {
      this.wmsService.setActiveModuleId(27);
    } else if (type.startsWith('GRN_') || entity === 'GrnItem' || actionUrl.includes('grn')) {
      this.wmsService.setActiveModuleId(3);
    } else if (notification.category === 'Quality' || entity === 'QcDisposition') {
      this.wmsService.setActiveModuleId(26);
    } else if (notification.category === 'Inventory') {
      this.wmsService.setActiveModuleId(7);
    } else {
      this.wmsService.setActiveModuleId(14);
    }

    this.closeNotificationModal();
  }

  toggleUserDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.showUserDropdown = !this.showUserDropdown;
  }

  toggleSimulation(): void {
    this.wmsService.setLiveSimulation(!this.simulationActive);
  }

  openAlertsModule(): void {
    this.wmsService.setActiveModuleId(14);
    this.closeNotificationModal();
  }

  openSettingsModal(): void {
    this.wmsService.setIsSettingsOpen(true);
    this.showUserDropdown = false;
  }

  navigateToRbac(): void {
    this.wmsService.setActiveModuleId(20);
    this.showUserDropdown = false;
  }

  onLogout(): void {
    this.showUserDropdown = false;
    this.wmsService.logout();
  }
}


