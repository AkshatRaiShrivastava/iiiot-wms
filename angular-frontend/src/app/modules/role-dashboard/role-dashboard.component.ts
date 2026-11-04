import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { WmsService } from '../../core/services/wms.service';
import type {
  UserProfile,
  UserRole,
  SiteName,
  PurchaseOrder,
  AsnNotice,
  GrnItem,
  PutawayTask,
  PickTask,
  SkuItem,
  InAppNotification,
  AlertItem,
} from '../../core/models/wms.types';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-role-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    ButtonModule,
    DialogModule,
    TagModule,
    InputTextModule,
    TooltipModule,
  ],
  templateUrl: './role-dashboard.component.html',
  styleUrl: './role-dashboard.component.css',
})
export class RoleDashboardComponent implements OnInit, OnDestroy {
  currentUser: UserProfile | null = null;
  activeRole: UserRole = 'Warehouse Manager';
  currentSite: SiteName = 'CFS Bhiwandi';
  previewRoleOverride: UserRole | null = null;

  // Available roles for testing/previewing
  availableRoles: UserRole[] = [
    'Warehouse Manager',
    'Pick Operator',
    'Corporate',
    'Administrator',
    'Safety Officer',
    'Warehouse Supervisor',
    'Receptionist',
    'Driver',
  ];

  // Live Data Subscriptions
  purchaseOrders: PurchaseOrder[] = [];
  asns: AsnNotice[] = [];
  grns: GrnItem[] = [];
  putawayTasks: PutawayTask[] = [];
  pickTasks: PickTask[] = [];
  skus: SkuItem[] = [];
  inAppNotifications: InAppNotification[] = [];
  alerts: AlertItem[] = [];

  private subs = new Subscription();

  // Operator RF Scanner Simulator Modal State
  showScannerModal = false;
  scanBarcode = '';
  scanMessage = '';
  scanSuccess = false;

  // Manager PO Quick Review Modal State
  selectedPoForReview: PurchaseOrder | null = null;

  constructor(public wmsService: WmsService) {}

  ngOnInit(): void {
    this.subs.add(
      this.wmsService.currentUser$.subscribe((user) => {
        this.currentUser = user;
        if (!this.previewRoleOverride) {
          this.activeRole = user.role;
        }
      })
    );

    this.subs.add(
      this.wmsService.currentSite$.subscribe((site) => (this.currentSite = site))
    );

    this.subs.add(
      this.wmsService.purchaseOrders$.subscribe((pos) => (this.purchaseOrders = pos || []))
    );

    this.subs.add(
      this.wmsService.asns$.subscribe((asns) => (this.asns = asns || []))
    );

    this.subs.add(
      this.wmsService.grns$.subscribe((grns) => (this.grns = grns || []))
    );

    this.subs.add(
      this.wmsService.putawayTasks$.subscribe((pts) => (this.putawayTasks = pts || []))
    );

    this.subs.add(
      this.wmsService.pickTasks$.subscribe((picks) => (this.pickTasks = picks || []))
    );

    this.subs.add(
      this.wmsService.skus$.subscribe((skus) => (this.skus = skus || []))
    );

    this.subs.add(
      this.wmsService.inAppNotifications$.subscribe((notes) => (this.inAppNotifications = notes || []))
    );

    this.subs.add(
      this.wmsService.alerts$.subscribe((alerts) => (this.alerts = alerts || []))
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  setRolePreview(role: any): void {
    if (!role || role === 'DEFAULT') {
      this.previewRoleOverride = null;
      const targetRole = 'Administrator';
      this.activeRole = targetRole;
      this.wmsService.setCurrentRole(targetRole);
    } else {
      this.previewRoleOverride = role as UserRole;
      this.activeRole = role as UserRole;
      this.wmsService.setCurrentRole(role as UserRole);
    }
  }

  navigateToModule(moduleId: number): void {
    this.wmsService.setActiveModuleId(moduleId);
  }

  // --- Computed Metrics for Picker / Operator ---
  get operatorAssignedPicks(): PickTask[] {
    return this.pickTasks.slice(0, 6);
  }

  get operatorAssignedPutaways(): PutawayTask[] {
    return this.putawayTasks.filter((t) => t.status !== 'Confirmed').slice(0, 6);
  }

  get operatorCompletedCount(): number {
    return (
      this.pickTasks.filter((p) => p.status === 'Complete').length +
      this.putawayTasks.filter((pt) => pt.status === 'Confirmed').length
    );
  }

  // --- Computed Metrics for Manager ---
  get pendingPoApprovals(): PurchaseOrder[] {
    return this.purchaseOrders.filter((po) => po.status === 'Pending Approval' || po.status === 'Draft');
  }

  get pendingAsns(): AsnNotice[] {
    return this.asns.filter(
      (a) => a.status === 'In Transit' || a.status === 'Pending Approval' || a.status === 'Arrived at Gate'
    );
  }

  get todayTotalPoValue(): number {
    return this.purchaseOrders.reduce((sum, po) => sum + (po.totalAmount || 0), 0);
  }

  get urgentAlerts(): AlertItem[] {
    return this.alerts.filter((a) => a.priority === 'P1' || a.priority === 'P2');
  }

  // --- Actions ---
  openPoReview(po: PurchaseOrder): void {
    this.selectedPoForReview = po;
  }

  closePoReview(): void {
    this.selectedPoForReview = null;
  }

  async approvePo(po: PurchaseOrder): Promise<void> {
    await this.wmsService.approvePurchaseOrder(
      po.id,
      'Approved via Role Dashboard by ' + (this.currentUser?.name || 'Manager')
    );
    this.closePoReview();
  }

  async rejectPo(po: PurchaseOrder): Promise<void> {
    await this.wmsService.rejectPurchaseOrder(po.id, 'Rejected via Role Dashboard');
    this.closePoReview();
  }

  openScannerModal(): void {
    this.showScannerModal = true;
    this.scanBarcode = '';
    this.scanMessage = '';
  }

  closeScannerModal(): void {
    this.showScannerModal = false;
  }

  simulateScan(): void {
    if (!this.scanBarcode.trim()) {
      this.scanMessage = 'Please enter or scan a barcode/LPN';
      this.scanSuccess = false;
      return;
    }
    this.scanSuccess = true;
    this.scanMessage = `Scanned ${this.scanBarcode.toUpperCase()} successfully. Bin verified at CFS-A01-01.`;
  }
}
