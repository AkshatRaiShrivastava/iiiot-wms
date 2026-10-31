import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { AlertItem, SiteName, InAppNotification, UserProfile } from '../../core/models/wms.types';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-alerts-escalation',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    ButtonModule,
    InputTextModule,
    TagModule,
    TooltipModule,
  ],
  templateUrl: './alerts-escalation.component.html',
  styleUrl: './alerts-escalation.component.css',
})
export class AlertsEscalationComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  currentUser: UserProfile | null = null;
  activeTab: 'matrix' | 'in-app-notifications' = 'matrix';

  // SLA Matrix State
  siteAlerts: AlertItem[] = [];
  p1Count = 0;
  p2Count = 0;
  p3Count = 0;
  p4Count = 0;

  // In-App Notification Center State
  inAppNotifications: InAppNotification[] = [];
  unreadNotificationCount = 0;
  selectedFilterTab: 'ALL' | 'INBOUND' | 'QUALITY' | 'UNREAD' = 'ALL';
  searchQuery = '';

  // Manual Dispatcher Form State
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

  constructor(
    private wmsService: WmsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.broadcastData.targetSite = s;
      this.updateData();
    });

    this.wmsService.currentUser$.subscribe((u) => {
      this.currentUser = u;
    });

    this.wmsService.alerts$.subscribe(() => this.updateData());

    this.wmsService.alertsActiveTab$.subscribe((tab) => {
      this.activeTab = tab;
      if (tab === 'in-app-notifications') {
        this.wmsService.fetchInAppNotifications();
      }
    });

    this.wmsService.inAppNotifications$.subscribe((list) => {
      this.inAppNotifications = list;
    });

    this.wmsService.unreadInAppCount$.subscribe((c) => {
      this.unreadNotificationCount = c;
    });
  }

  setTab(tab: 'matrix' | 'in-app-notifications'): void {
    this.activeTab = tab;
    this.wmsService.setAlertsActiveTab(tab);
    if (tab === 'in-app-notifications') {
      this.wmsService.fetchInAppNotifications();
    }
  }

  updateData(): void {
    this.siteAlerts = this.wmsService.alerts.filter((a) => a.site === this.currentSite);
    this.p1Count = this.siteAlerts.filter((a) => a.priority === 'P1' && a.status !== 'Resolved').length;
    this.p2Count = this.siteAlerts.filter((a) => a.priority === 'P2' && a.status !== 'Resolved').length;
    this.p3Count = this.siteAlerts.filter((a) => a.priority === 'P3' && a.status !== 'Resolved').length;
    this.p4Count = this.siteAlerts.filter((a) => a.priority === 'P4' && a.status !== 'Resolved').length;
  }

  onAck(id: string): void {
    this.wmsService.acknowledgeAlert(id);
  }

  onResolve(id: string): void {
    this.wmsService.resolveAlert(id);
  }

  // --- In-App Notifications Helpers ---
  get filteredNotifications(): InAppNotification[] {
    let list = this.inAppNotifications;

    if (this.selectedFilterTab === 'UNREAD') {
      list = list.filter((n) => !n.isRead);
    } else if (this.selectedFilterTab === 'INBOUND') {
      list = list.filter(
        (n) =>
          n.category === 'Inbound' ||
          n.notificationType?.startsWith('PO_') ||
          n.notificationType?.startsWith('ASN_') ||
          n.notificationType?.startsWith('GRN_')
      );
    } else if (this.selectedFilterTab === 'QUALITY') {
      list = list.filter((n) => n.category === 'Quality');
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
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

  get inboundCount(): number {
    return this.inAppNotifications.filter(
      (n) =>
        n.category === 'Inbound' ||
        n.notificationType?.startsWith('PO_') ||
        n.notificationType?.startsWith('ASN_') ||
        n.notificationType?.startsWith('GRN_')
    ).length;
  }

  get qualityCount(): number {
    return this.inAppNotifications.filter((n) => n.category === 'Quality').length;
  }

  setFilterTab(tab: 'ALL' | 'INBOUND' | 'QUALITY' | 'UNREAD'): void {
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

  async markAllAsRead(): Promise<void> {
    await this.wmsService.markAllInAppNotificationsAsRead();
  }

  refreshNotifications(): void {
    this.wmsService.fetchInAppNotifications();
  }

  onNotificationClick(notification: InAppNotification): void {
    if (!notification.isRead) {
      this.wmsService.markInAppNotificationAsRead(notification.id);
    }

    const type = (notification.notificationType || '').toUpperCase();
    const entity = (notification.entityType || '').toLowerCase();
    const actionUrl = notification.actionUrl || '';
    const category = (notification.category || '').toLowerCase();
    const title = (notification.title || '').toLowerCase();
    const entityId = (notification.entityId || '').toUpperCase();

    let targetRoute = '/alerts';
    let targetModuleId = 14;

    if (actionUrl && actionUrl.startsWith('/')) {
      targetRoute = actionUrl;
      if (actionUrl.includes('po')) targetModuleId = 25;
      else if (actionUrl.includes('asn')) targetModuleId = 27;
      else if (actionUrl.includes('grn')) targetModuleId = 3;
      else if (actionUrl.includes('putaway')) targetModuleId = 4;
      else if (actionUrl.includes('qc')) targetModuleId = 26;
      else if (actionUrl.includes('inventory')) targetModuleId = 7;
      else if (actionUrl.includes('dock')) targetModuleId = 2;
      else if (actionUrl.includes('dispatch') || actionUrl.includes('yard')) targetModuleId = 5;
    } else if (type.startsWith('PO_') || entity.includes('purchaseorder') || entity.includes('po') || entityId.startsWith('PO') || title.includes('purchase order') || title.includes('po ')) {
      targetRoute = '/po-creation';
      targetModuleId = 25;
    } else if (type.startsWith('ASN_') || entity.includes('asn') || entityId.startsWith('ASN') || title.includes('asn')) {
      targetRoute = '/asn-management';
      targetModuleId = 27;
    } else if (type.startsWith('GRN_') || entity.includes('grn') || entityId.startsWith('GRN') || title.includes('grn')) {
      targetRoute = '/inbound-grn';
      targetModuleId = 3;
    } else if (type.startsWith('PUTAWAY') || entity.includes('putaway') || title.includes('putaway')) {
      targetRoute = '/putaway';
      targetModuleId = 4;
    } else if (category === 'quality' || entity.includes('qc') || type.startsWith('QC_') || title.includes('quality') || title.includes('qc')) {
      targetRoute = '/qc-inspection';
      targetModuleId = 26;
    } else if (category === 'inventory' || entity.includes('inventory') || entity.includes('bin') || title.includes('inventory')) {
      targetRoute = '/inventory';
      targetModuleId = 7;
    } else if (type.startsWith('DOCK') || title.includes('dock') || title.includes('appointment')) {
      targetRoute = '/dock-calendar';
      targetModuleId = 2;
    } else if (category === 'outbound' || type.startsWith('DISPATCH') || title.includes('dispatch') || title.includes('yard')) {
      targetRoute = '/dispatch-yard';
      targetModuleId = 5;
    }

    this.wmsService.setActiveModuleId(targetModuleId);
    this.router.navigate([targetRoute]);
  }
}

