import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { InputTextModule } from 'primeng/inputtext';
import { ProgressBarModule } from 'primeng/progressbar';
import { TimelineModule } from 'primeng/timeline';
import { WmsService } from '../../core/services/wms.service';
import { ApiService } from '../../core/services/api.service';
import {
  AdminPipelineOrder,
  AdminOrderLine,
  AdminOrderTimelineEvent,
  AdminOrderBatchRequest,
  SplitOrderDeliveryRequestDto,
  SplitLineItemDto,
  AdminDeliverySummary,
  WmsRaInterfaceLine,
  AutoInvoiceSummary,
  AutoInvoiceBatchResult
} from '../../core/models/wms.types';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-outbound-admin',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    TagModule,
    BadgeModule,
    DialogModule,
    TooltipModule,
    InputTextModule,
    ProgressBarModule,
    TimelineModule
  ],
  templateUrl: './outbound-admin.component.html',
  styleUrls: ['./outbound-admin.component.css']
})
export class OutboundAdminComponent implements OnInit, OnDestroy {
  // Live State
  orders: AdminPipelineOrder[] = [];
  filteredOrders: AdminPipelineOrder[] = [];
  selectedOrders: AdminPipelineOrder[] = [];
  selectedOrderForDrawer: AdminPipelineOrder | null = null;
  selectedOrderForTimeline: AdminPipelineOrder | null = null;
  timelineEvents: AdminOrderTimelineEvent[] = [];

  // Active Tab
  activeTab: 'cockpit' | 'exceptions' | 'batch' | 'audit' | 'autoinvoice' = 'cockpit';
  exceptionSubTab: 'ALL' | 'BACKORDER' | 'HOLD' | 'SHORT_PICK' = 'ALL';

  // AutoInvoice & AR Billing Interface State
  autoInvoiceLines: WmsRaInterfaceLine[] = [];
  autoInvoiceSummary: AutoInvoiceSummary = {
    totalLines: 0,
    awaitingCount: 0,
    interfacedCount: 0,
    errorCount: 0,
    totalInvoicedRevenue: 0,
    totalFreightRevenue: 0,
    pendingRevenue: 0
  };
  autoInvoiceStatusFilter: string = 'ALL';
  isLoadingAutoInvoice = false;
  isExecutingAutoInvoiceBatch = false;
  autoInvoiceBatchResult: AutoInvoiceBatchResult | null = null;
  displayAutoInvoiceBatchModal = false;
  displayErrorDetailModal = false;
  selectedErrorLine: WmsRaInterfaceLine | null = null;

  // Filters & Search
  globalSearchText = '';
  selectedStageFilter = 'ALL';
  selectedPriorityFilter = 'ALL';
  selectedSite = 'CFS Bhiwandi';

  // Loading & Modals
  isLoading = false;
  isBatchRunning = false;
  displayDrawer = false;
  displayHoldModal = false;
  displayCarrierModal = false;
  displayPriorityModal = false;
  
  // Hold Modal State
  holdTargetOrder: AdminPipelineOrder | null = null;
  holdReasonInput = 'Credit Verification Required';
  holdActionType: 'HOLD' | 'RELEASE' = 'HOLD';

  // Priority Modal State
  priorityTargetOrder: AdminPipelineOrder | null = null;
  newPriorityValue = 'Rush';

  // Carrier Modal State
  newCarrierValue = 'BlueDart Express';
  carrierOptions = [
    'BlueDart Express',
    'Apex Cold Logistics',
    'ColdEx Line',
    'TCI Cold Chain',
    'DHL Supply Chain'
  ];

  // Multi-Delivery Split Modal State
  displaySplitModal = false;
  splitTargetOrder: AdminPipelineOrder | null = null;
  splitLinesState: {
    orderLineId: string;
    skuCode: string;
    skuDescription?: string;
    orderedQty: number;
    availableWarehouseQty: number;
    shipNowQty: number;
    backorderQty: number;
  }[] = [];
  autoWavePartial = true;
  placeBackorderOnHold = true;
  linkedInboundPo = 'PO-2026-8801';
  isSplitting = false;

  // Feedback Notification
  toastMessage: { text: string; type: 'success' | 'warn' | 'error' | 'info' } | null = null;

  private subs = new Subscription();

  constructor(private wmsService: WmsService, private apiService: ApiService) {}

  ngOnInit(): void {
    this.subs.add(
      this.wmsService.currentSite$.subscribe((site) => {
        this.selectedSite = site || 'CFS Bhiwandi';
        this.loadOrders();
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  async loadOrders(): Promise<void> {
    this.isLoading = true;
    try {
      this.orders = await this.wmsService.getAdminPipelineOrders(this.selectedSite);
      this.applyFilters();
    } catch (err) {
      console.error('Failed to load admin pipeline orders:', err);
      this.showToast('Failed to load pipeline orders from backend', 'error');
    } finally {
      this.isLoading = false;
    }
  }

  applyFilters(): void {
    let result = [...this.orders];

    // Global Search
    if (this.globalSearchText.trim()) {
      const q = this.globalSearchText.toLowerCase().trim();
      result = result.filter(
        (o) =>
          o.orderId.toLowerCase().includes(q) ||
          o.clientName.toLowerCase().includes(q) ||
          (o.destinationCity && o.destinationCity.toLowerCase().includes(q)) ||
          (o.carrier && o.carrier.toLowerCase().includes(q)) ||
          (o.waveNumber && o.waveNumber.toLowerCase().includes(q)) ||
          o.lines.some((l) => l.skuCode.toLowerCase().includes(q))
      );
    }

    // Stage Filter
    if (this.selectedStageFilter !== 'ALL') {
      result = result.filter((o) => o.currentStage.toUpperCase() === this.selectedStageFilter.toUpperCase());
    }

    // Priority Filter
    if (this.selectedPriorityFilter !== 'ALL') {
      result = result.filter((o) => o.priority.toUpperCase() === this.selectedPriorityFilter.toUpperCase());
    }

    this.filteredOrders = result;
  }

  // =========================================================================
  // METRIC COUNTERS
  // =========================================================================

  get totalOrdersCount(): number {
    return this.orders.length;
  }

  get bookedCount(): number {
    return this.orders.filter((o) => o.currentStage === 'Booked').length;
  }

  get wavedCount(): number {
    return this.orders.filter((o) => o.currentStage === 'Waved').length;
  }

  get pickingCount(): number {
    return this.orders.filter((o) => o.currentStage === 'Picking').length;
  }

  get packedCount(): number {
    return this.orders.filter((o) => o.currentStage === 'Packed').length;
  }

  get stagedCount(): number {
    return this.orders.filter((o) => o.currentStage === 'Staged').length;
  }

  get shippedCount(): number {
    return this.orders.filter((o) => o.currentStage === 'Shipped').length;
  }

  get backorderedCount(): number {
    return this.orders.filter((o) => o.isBackordered).length;
  }

  get onHoldCount(): number {
    return this.orders.filter((o) => o.isOnHold).length;
  }

  get activeBottlenecksCount(): number {
    return this.orders.filter((o) => o.isBackordered || o.isOnHold || o.hasShortPick).length;
  }

  get shortPicksCount(): number {
    return this.orders.filter((o) => o.hasShortPick).length;
  }

  onAuditOrderChange(orderId: string): void {
    const ord = this.orders.find((o) => o.orderId === orderId);
    if (ord) {
      this.selectOrderForAudit(ord);
    }
  }

  get exceptionOrders(): AdminPipelineOrder[] {
    let list = this.orders.filter((o) => o.isBackordered || o.isOnHold || o.hasShortPick || o.isSlaBreachWarning);
    if (this.exceptionSubTab === 'BACKORDER') {
      list = list.filter((o) => o.isBackordered);
    } else if (this.exceptionSubTab === 'HOLD') {
      list = list.filter((o) => o.isOnHold);
    } else if (this.exceptionSubTab === 'SHORT_PICK') {
      list = list.filter((o) => o.hasShortPick);
    }
    return list;
  }

  // =========================================================================
  // ORDER ACTIONS & INTERVENTIONS
  // =========================================================================

  openDeepDiveDrawer(order: AdminPipelineOrder): void {
    this.selectedOrderForDrawer = order;
    this.displayDrawer = true;
  }

  async selectOrderForAudit(order: AdminPipelineOrder): Promise<void> {
    this.selectedOrderForTimeline = order;
    this.activeTab = 'audit';
    try {
      this.timelineEvents = await this.wmsService.getOrderTimeline(order.orderId);
    } catch (err) {
      console.error('Failed to load timeline:', err);
    }
  }

  openHoldDialog(order: AdminPipelineOrder, action: 'HOLD' | 'RELEASE'): void {
    this.holdTargetOrder = order;
    this.holdActionType = action;
    this.holdReasonInput = action === 'HOLD' ? 'Credit Verification Required' : 'Resolution Confirmed by Operations';
    this.displayHoldModal = true;
  }

  async confirmHoldStatus(): Promise<void> {
    if (!this.holdTargetOrder) return;
    const isHold = this.holdActionType === 'HOLD';
    try {
      const ok = await this.wmsService.setOrderHoldStatus(this.holdTargetOrder.orderId, isHold, this.holdReasonInput);
      if (ok) {
        this.showToast(
          `Order ${this.holdTargetOrder.orderId} successfully ${isHold ? 'placed ON HOLD' : 'RELEASED from hold'}`,
          'success'
        );
        this.displayHoldModal = false;
        await this.loadOrders();
      } else {
        this.showToast('Failed to update order hold status', 'error');
      }
    } catch (err) {
      this.showToast('Error setting hold status', 'error');
    }
  }

  openPriorityDialog(order: AdminPipelineOrder): void {
    this.priorityTargetOrder = order;
    this.newPriorityValue = order.priority === 'Rush' ? 'Emergency' : 'Rush';
    this.displayPriorityModal = true;
  }

  async confirmPriorityChange(): Promise<void> {
    if (!this.priorityTargetOrder) return;
    try {
      const ok = await this.wmsService.updateOrderPriority(this.priorityTargetOrder.orderId, this.newPriorityValue);
      if (ok) {
        this.showToast(
          `Priority for ${this.priorityTargetOrder.orderId} updated to ${this.newPriorityValue.toUpperCase()}`,
          'success'
        );
        this.displayPriorityModal = false;
        await this.loadOrders();
      } else {
        this.showToast('Failed to update priority', 'error');
      }
    } catch (err) {
      this.showToast('Error updating priority', 'error');
    }
  }

  async deallocateOrder(order: AdminPipelineOrder): Promise<void> {
    if (!confirm(`Are you sure you want to DE-ALLOCATE order ${order.orderId}? This will release reserved stock back into free inventory.`)) {
      return;
    }
    try {
      const ok = await this.wmsService.deallocateOrder(order.orderId);
      if (ok) {
        this.showToast(`Order ${order.orderId} de-allocated and returned to Awaiting Allocation pool.`, 'success');
        await this.loadOrders();
      } else {
        this.showToast('Failed to deallocate order lines', 'error');
      }
    } catch (err) {
      this.showToast('Error during order de-allocation', 'error');
    }
  }

  // =========================================================================
  // BATCH BULK ACTIONS
  // =========================================================================

  async executeBatchAction(action: 'BATCH_WAVE' | 'BATCH_HOLD' | 'BATCH_RELEASE' | 'BATCH_CANCEL' | 'RUSH_PRIORITY' | 'CHANGE_CARRIER', payload?: string): Promise<void> {
    if (this.selectedOrders.length === 0) {
      this.showToast('Please select one or more orders from the table.', 'warn');
      return;
    }

    if (action === 'BATCH_CANCEL' && !confirm(`Confirm cancellation of ${this.selectedOrders.length} selected orders?`)) {
      return;
    }

    this.isBatchRunning = true;
    const req: AdminOrderBatchRequest = {
      orderIds: this.selectedOrders.map((o) => o.orderId),
      action: action,
      payload: payload,
      operator: 'Admin Supervisor'
    };

    try {
      const res = await this.wmsService.executeBatchOrderAction(req);
      this.showToast(`Batch execution: ${res.succeededCount} succeeded, ${res.failedCount} failed.`, res.failedCount > 0 ? 'warn' : 'success');
      this.selectedOrders = [];
      this.displayCarrierModal = false;
      await this.loadOrders();
    } catch (err) {
      this.showToast('Batch execution error on server', 'error');
    } finally {
      this.isBatchRunning = false;
    }
  }

  openBatchCarrierModal(): void {
    if (this.selectedOrders.length === 0) {
      this.showToast('Please select at least one order to reassign carrier.', 'warn');
      return;
    }
    this.displayCarrierModal = true;
  }

  confirmBatchCarrier(): void {
    this.executeBatchAction('CHANGE_CARRIER', this.newCarrierValue);
  }

  // =========================================================================
  // UTILITIES & STYLING HELPERS
  // =========================================================================

  // =========================================================================
  // MULTI-DELIVERY PARTIAL SPLIT & STOCKOUT HOLDS
  // =========================================================================

  openSplitDeliveryModal(order: AdminPipelineOrder): void {
    this.splitTargetOrder = order;
    this.splitLinesState = order.lines.map((l) => {
      const avail = l.availableWarehouseQty ?? 0;
      const shipNow = Math.min(l.orderedQty, avail);
      const backorder = Math.max(0, l.orderedQty - shipNow);
      return {
        orderLineId: l.id,
        skuCode: l.skuCode,
        skuDescription: l.skuDescription,
        orderedQty: l.orderedQty,
        availableWarehouseQty: avail,
        shipNowQty: shipNow,
        backorderQty: backorder
      };
    });
    this.displaySplitModal = true;
  }

  onShipNowChange(item: any): void {
    if (item.shipNowQty > item.orderedQty) {
      item.shipNowQty = item.orderedQty;
    }
    if (item.shipNowQty < 0) {
      item.shipNowQty = 0;
    }
    item.backorderQty = Math.max(0, item.orderedQty - item.shipNowQty);
  }

  async confirmSplitDelivery(): Promise<void> {
    if (!this.splitTargetOrder) return;
    this.isSplitting = true;
    try {
      const dto: SplitOrderDeliveryRequestDto = {
        orderId: this.splitTargetOrder.orderId,
        operatorName: 'Operations Admin',
        splitLines: this.splitLinesState.map((s) => ({
          orderLineId: s.orderLineId,
          skuCode: s.skuCode,
          shipNowQty: Number(s.shipNowQty),
          backorderQty: Number(s.backorderQty)
        })),
        autoWavePartialDelivery: this.autoWavePartial,
        placeBackorderOnHold: this.placeBackorderOnHold,
        linkedInboundPoNumber: this.linkedInboundPo
      };

      const result = await this.wmsService.splitOrderForDelivery(dto);
      if (result.success) {
        this.showToast(result.message, 'success');
        this.displaySplitModal = false;
        await this.loadOrders();
      } else {
        this.showToast(result.message || 'Failed to split order delivery', 'error');
      }
    } catch (err) {
      this.showToast('Error during multi-delivery split', 'error');
    } finally {
      this.isSplitting = false;
    }
  }

  async holdOrderForStockout(order: AdminPipelineOrder): Promise<void> {
    try {
      const ok = await this.wmsService.holdOrderForStockout(order.orderId);
      if (ok) {
        this.showToast(`Order ${order.orderId} placed on Stock Shortage Hold.`, 'success');
        await this.loadOrders();
      } else {
        this.showToast('Failed to place order on stock shortage hold', 'error');
      }
    } catch (err) {
      this.showToast('Error placing order on hold', 'error');
    }
  }

  getStockAvailabilitySummary(order: AdminPipelineOrder): { status: 'IN_STOCK' | 'PARTIAL' | 'OUT_OF_STOCK'; label: string; severity: 'success' | 'warn' | 'danger' } {
    if (!order.lines || order.lines.length === 0) {
      return { status: 'IN_STOCK', label: '100% In Stock', severity: 'success' };
    }
    const allOutOfStock = order.lines.every((l) => (l.availableWarehouseQty ?? 0) === 0);
    if (allOutOfStock) {
      return { status: 'OUT_OF_STOCK', label: 'Stockout (0 Avail)', severity: 'danger' };
    }

    const hasShortage = order.lines.some((l) => (l.availableWarehouseQty ?? 0) < l.orderedQty);
    if (hasShortage) {
      const totalAvail = order.lines.reduce((acc, l) => acc + (l.availableWarehouseQty ?? 0), 0);
      const totalOrdered = order.lines.reduce((acc, l) => acc + l.orderedQty, 0);
      return { status: 'PARTIAL', label: `Partial (${totalAvail}/${totalOrdered})`, severity: 'warn' };
    }

    return { status: 'IN_STOCK', label: '100% In Stock', severity: 'success' };
  }

  getMilestoneIndex(stage: string): number {
    switch (stage) {
      case 'Booked': return 1;
      case 'Waved': return 2;
      case 'Picking': return 3;
      case 'Packed': return 4;
      case 'Staged': return 5;
      case 'Shipped': return 6;
      default: return 1;
    }
  }

  getStageBadgeSeverity(stage: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (stage) {
      case 'Shipped': return 'success';
      case 'Staged': return 'info';
      case 'Packed': return 'info';
      case 'Picking': return 'warn';
      case 'Waved': return 'secondary';
      case 'Booked': return 'secondary';
      default: return 'info';
    }
  }

  getPriorityBadgeSeverity(priority: string): 'success' | 'info' | 'warn' | 'danger' {
    switch (priority) {
      case 'Emergency': return 'danger';
      case 'Rush': return 'warn';
      default: return 'info';
    }
  }

  showToast(text: string, type: 'success' | 'warn' | 'error' | 'info' = 'info'): void {
    this.toastMessage = { text, type };
    setTimeout(() => {
      if (this.toastMessage?.text === text) {
        this.toastMessage = null;
      }
    }, 4500);
  }

  // =========================================================================
  // AUTOINVOICE & ORACLE AR BILLING INTERFACE METHODS
  // =========================================================================

  switchTab(tab: 'cockpit' | 'exceptions' | 'batch' | 'audit' | 'autoinvoice'): void {
    this.activeTab = tab;
    if (tab === 'autoinvoice') {
      this.loadAutoInvoiceData();
    }
  }

  async loadAutoInvoiceData(): Promise<void> {
    this.isLoadingAutoInvoice = true;
    try {
      const [lines, summary] = await Promise.all([
        this.apiService.getAutoInvoiceLines(this.autoInvoiceStatusFilter, this.selectedSite),
        this.apiService.getAutoInvoiceSummary(this.selectedSite)
      ]);
      this.autoInvoiceLines = lines;
      this.autoInvoiceSummary = summary;
    } catch (err) {
      console.error('Failed to load AutoInvoice data:', err);
      this.showToast('Failed to load AR AutoInvoice records', 'error');
    } finally {
      this.isLoadingAutoInvoice = false;
    }
  }

  async onRunAutoInvoiceBatch(): Promise<void> {
    this.isExecutingAutoInvoiceBatch = true;
    try {
      const result = await this.apiService.runAutoInvoiceBatch(this.selectedSite, 'Vikram Sharma (Operations Admin)');
      this.autoInvoiceBatchResult = result;
      this.displayAutoInvoiceBatchModal = true;
      this.showToast(result.message, result.failedCount > 0 ? 'warn' : 'success');
      await this.loadAutoInvoiceData();
    } catch (err: any) {
      console.error('Error running AutoInvoice batch:', err);
      this.showToast(err.message || 'Error running AutoInvoice concurrent process', 'error');
    } finally {
      this.isExecutingAutoInvoiceBatch = false;
    }
  }

  async onRevalidateLine(line: WmsRaInterfaceLine): Promise<void> {
    try {
      const ok = await this.apiService.revalidateAutoInvoiceLine(line.id);
      if (ok) {
        this.showToast(`Line ${line.interfaceLineId} re-validated and pushed to Oracle AR!`, 'success');
        await this.loadAutoInvoiceData();
      } else {
        this.showToast(`Could not re-validate line ${line.interfaceLineId}`, 'error');
      }
    } catch (err: any) {
      this.showToast(err.message || 'Re-validation error', 'error');
    }
  }

  openErrorDetail(line: WmsRaInterfaceLine): void {
    this.selectedErrorLine = line;
    this.displayErrorDetailModal = true;
  }

  async onFixAndRevalidate(): Promise<void> {
    if (!this.selectedErrorLine) return;
    await this.onRevalidateLine(this.selectedErrorLine);
    this.displayErrorDetailModal = false;
  }
}
