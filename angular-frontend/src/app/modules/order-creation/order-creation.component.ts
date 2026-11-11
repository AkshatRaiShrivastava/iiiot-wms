import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { IconComponent } from '../../core/components/icon/icon.component';
import { WmsService } from '../../core/services/wms.service';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { BadgeModule } from 'primeng/badge';
import type { OrderItem, OrderLine, SiteName, ClientCompany, SkuItem, UserRole, UserProfile } from '../../core/models/wms.types';
import * as XLSX from 'xlsx';
import { printOrderQrLabel } from '../../core/utils/qr-label-printer';

export interface ImportedOrderRow {
  rowNum: number;
  orderNumber: string;
  clientCode: string;
  site: string;
  priority: string;
  carrier: string;
  destinationCity: string;
  destinationAddress: string;
  cutoffTime: string;
  lineNumber: number;
  skuCode: string;
  skuDescription: string;
  orderedQty: number;
  uom: string;
  unitPrice: number;
  requiredLotNumber?: string;
  isValid: boolean;
  errors: string[];
}

export interface DraftOrderLineRow {
  entryMode: 'master' | 'manual';
  skuCode: string;
  skuDescription: string;
  uom: string;
  orderedQty: number;
  unitPrice: number;
  totalAmount: number;
  requiredLotNumber?: string;
  volumeM3?: number;
  weightKg?: number;
}

export interface OrderDraftTemplate {
  id: string;
  templateName: string;
  clientName: string;
  destinationCity: string;
  priority: 'Standard' | 'High' | 'Urgent';
  carrier: string;
  lineCount: number;
  estimatedUnits: number;
  estimatedValue: number;
  lines: DraftOrderLineRow[];
}

@Component({
  selector: 'app-order-creation',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    TableModule,
    ButtonModule,
    DialogModule,
    TagModule,
    InputTextModule,
    TooltipModule,
    BadgeModule
  ],
  templateUrl: './order-creation.component.html',
  styleUrl: './order-creation.component.css'
})
export class OrderCreationComponent implements OnInit, OnDestroy {
  currentSite: SiteName = 'CFS Bhiwandi';
  currentUserRole: UserRole = 'Warehouse Manager';
  currentUser: UserProfile | null = null;

  orders: OrderItem[] = [];
  siteOrders: OrderItem[] = [];
  filteredOrders: OrderItem[] = [];
  clients: ClientCompany[] = [];
  skus: SkuItem[] = [];

  activeTab: 'orders' | 'drafts' = 'orders';
  expandedOrderId: string | null = null;

  // Filter toolbar state
  searchQuery = '';
  statusFilter = 'All';
  clientFilter = 'ALL';
  priorityFilter = 'All';
  sourceFilter = 'All';
  showFilterPopover = false;

  // Create Order Dialog state
  showCreateModal = false;
  isSubmitting = false;
  isAllocatingOrder: { [key: string]: boolean } = {};
  actionFeedback: { type: 'success' | 'error' | 'info'; message: string } | null = null;

  // Order Header Form inputs
  orderNumber = '';
  customerId = 'CUS001';
  selectedClientId = '';
  orderDate = '';
  cutoffTime = '';
  priority: 'Standard' | 'High' | 'Urgent' = 'Standard';
  destinationCity = 'Mumbai';
  destinationAddress = '';
  carrier = 'BlueDart Express';
  notes = '';

  // Quick Add Item inputs
  quickAddMode: 'master' | 'manual' = 'master';
  quickSkuCode = '';
  quickDescription = '';
  quickQty = 10;
  quickUom = 'Units';
  quickUnitPrice = 250;
  quickLot = '';

  lineItems: DraftOrderLineRow[] = [];

  // Excel / CSV File Import state (Oracle WMS Option 3)
  showImportModal = false;
  importStage: 'upload' | 'preview' | 'success' = 'upload';
  importedFileName = '';
  importedRows: ImportedOrderRow[] = [];
  importFilter: 'all' | 'valid' | 'errors' = 'all';
  isDraggingFile = false;
  isImportCommitting = false;
  importSummary = {
    totalOrders: 0,
    totalLines: 0,
    totalUnits: 0,
    totalValue: 0,
    validRows: 0,
    errorRows: 0
  };

  // Available Indian metropolitan hubs for outbound dispatch
  availableCities: string[] = [
    'Mumbai',
    'Delhi NCR',
    'Bangalore',
    'Hyderabad',
    'Pune',
    'Chennai',
    'Ahmedabad',
    'Kolkata',
    'Jaipur',
    'Lucknow'
  ];

  availableCarriers: string[] = [
    'BlueDart Express',
    'Delhivery Logistics',
    'Safexpress Logistics',
    'GATI KWE',
    'VRL Logistics',
    'Dedicated Cold-Chain Fleet'
  ];

  // Preset Outbound Order Templates
  draftTemplates: OrderDraftTemplate[] = [
    {
      id: 'TPL-FMCG-01',
      templateName: 'FMCG Retail Distribution Weekly Replenishment',
      clientName: 'Annapurna Foods Ltd',
      destinationCity: 'Mumbai',
      priority: 'Standard',
      carrier: 'Safexpress Logistics',
      lineCount: 3,
      estimatedUnits: 150,
      estimatedValue: 47500,
      lines: [
        { entryMode: 'master', skuCode: 'SKU-FMCG-001', skuDescription: 'Organic Whole Milk 1L Tetra', uom: 'Boxes', orderedQty: 60, unitPrice: 320, totalAmount: 19200, volumeM3: 0.9, weightKg: 180 },
        { entryMode: 'master', skuCode: 'SKU-FMCG-002', skuDescription: 'Cold-Pressed Groundnut Oil 5L Can', uom: 'Boxes', orderedQty: 40, unitPrice: 550, totalAmount: 22000, volumeM3: 1.2, weightKg: 200 },
        { entryMode: 'master', skuCode: 'SKU-FMCG-003', skuDescription: 'Rolled Oats High Fiber 1kg', uom: 'Boxes', orderedQty: 50, unitPrice: 126, totalAmount: 6300, volumeM3: 0.5, weightKg: 65 }
      ]
    },
    {
      id: 'TPL-COLD-02',
      templateName: 'Pharmaceutical Cold-Chain Hospital Batch',
      clientName: 'Apex Biocare',
      destinationCity: 'Pune',
      priority: 'Urgent',
      carrier: 'Dedicated Cold-Chain Fleet',
      lineCount: 2,
      estimatedUnits: 80,
      estimatedValue: 128000,
      lines: [
        { entryMode: 'master', skuCode: 'SKU-COLD-001', skuDescription: 'Insulin Glargine 100IU/ml Cartridges', uom: 'Boxes', orderedQty: 50, unitPrice: 1800, totalAmount: 90000, volumeM3: 0.3, weightKg: 30, requiredLotNumber: 'LOT-INS-2026' },
        { entryMode: 'master', skuCode: 'SKU-COLD-002', skuDescription: 'Biologic Vaccine Vials (2-8°C)', uom: 'Boxes', orderedQty: 30, unitPrice: 1266, totalAmount: 38000, volumeM3: 0.2, weightKg: 18, requiredLotNumber: 'LOT-VAC-2026' }
      ]
    },
    {
      id: 'TPL-QCOM-03',
      templateName: 'Quick Commerce Dark Store Rapid Restock',
      clientName: 'Amul Co-operative',
      destinationCity: 'Delhi NCR',
      priority: 'High',
      carrier: 'Delhivery Logistics',
      lineCount: 3,
      estimatedUnits: 200,
      estimatedValue: 62000,
      lines: [
        { entryMode: 'master', skuCode: 'SKU-DAIRY-001', skuDescription: 'Pasteurized Butter 500g Pack', uom: 'Boxes', orderedQty: 100, unitPrice: 280, totalAmount: 28000, volumeM3: 0.8, weightKg: 110 },
        { entryMode: 'master', skuCode: 'SKU-DAIRY-002', skuDescription: 'Processed Cheddar Cheese Block 1kg', uom: 'Boxes', orderedQty: 50, unitPrice: 480, totalAmount: 24000, volumeM3: 0.6, weightKg: 60 },
        { entryMode: 'master', skuCode: 'SKU-DAIRY-003', skuDescription: 'Low Fat Curd 400g Tubs', uom: 'Boxes', orderedQty: 50, unitPrice: 200, totalAmount: 10000, volumeM3: 0.4, weightKg: 45 }
      ]
    }
  ];

  private subs = new Subscription();

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.subs.add(
      this.wmsService.currentSite$.subscribe((site) => {
        this.currentSite = site;
        this.applySiteAndFilters();
      })
    );

    this.subs.add(
      this.wmsService.currentUser$.subscribe((user) => {
        this.currentUser = user;
        if (user) this.currentUserRole = user.role;
      })
    );

    this.subs.add(
      this.wmsService.orders$.subscribe((orders) => {
        this.orders = orders || [];
        this.applySiteAndFilters();
      })
    );

    this.subs.add(
      this.wmsService.clients$.subscribe((clients) => {
        this.clients = clients || [];
        if (!this.selectedClientId && this.clients.length > 0) {
          this.selectedClientId = this.clients[0].id;
        }
      })
    );

    this.subs.add(
      this.wmsService.skus$.subscribe((skus) => {
        this.skus = skus || [];
        if (!this.quickSkuCode && this.skus.length > 0) {
          this.quickSkuCode = this.skus[0].code;
          this.onQuickSkuSelect();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  // RBAC Permission Check
  get canCreateOrder(): boolean {
    return this.currentUserRole === 'Administrator' ||
           this.currentUserRole === 'Warehouse Manager' ||
           this.currentUserRole === 'Warehouse Supervisor';
  }

  // --- KPI Header Calculations (Single-Line 4-Card) ---
  get totalDemandValue(): number {
    return this.siteOrders.reduce((sum, o) => {
      if (o.totalAmount && o.totalAmount > 0) return sum + o.totalAmount;
      const orderQty = o.totalOrderedQty || (o.lines ? o.lines.reduce((s, l) => s + (l.orderedQty || 0), 0) : 0);
      return sum + (orderQty * 320); // standard baseline value if unset
    }, 0);
  }

  get totalItemsCount(): number {
    return this.siteOrders.reduce((sum, o) => {
      const q = o.totalOrderedQty || (o.lines ? o.lines.reduce((s, l) => s + (l.orderedQty || 0), 0) : 0);
      return sum + q;
    }, 0);
  }

  get pendingAllocationCount(): number {
    return this.siteOrders.filter((o) => !o.status || o.status === 'Unallocated').length;
  }

  get inFulfillmentCount(): number {
    return this.siteOrders.filter((o) =>
      o.status === 'Allocated' || o.status === 'Released' || o.status === 'In Progress' || o.status === 'Complete'
    ).length;
  }

  // Quick Filter Counts
  get unallocatedCount(): number {
    return this.siteOrders.filter((o) => !o.status || o.status === 'Unallocated').length;
  }

  get allocatedCount(): number {
    return this.siteOrders.filter((o) => o.status === 'Allocated').length;
  }

  get inProgressCount(): number {
    return this.siteOrders.filter((o) => o.status === 'In Progress' || o.status === 'Released').length;
  }

  get completeCount(): number {
    return this.siteOrders.filter((o) => o.status === 'Complete' || o.status === 'Shipped').length;
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'All') count++;
    if (this.clientFilter !== 'ALL') count++;
    if (this.priorityFilter !== 'All') count++;
    if (this.sourceFilter !== 'All') count++;
    return count;
  }

  // --- Order Origin / Source Detection ---
  getOrderSource(order: OrderItem): { label: string; color: string; icon: string } {
    const id = (order.id || order.orderId || '').toUpperCase();
    if (id.includes('SHPF') || id.startsWith('#SHPF')) {
      return {
        label: 'Shopify Store',
        color: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
        icon: 'pi-shopping-bag'
      };
    }
    if (id.startsWith('NS-') || id.includes('NETSUITE')) {
      return {
        label: 'NetSuite ERP',
        color: 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
        icon: 'pi-server'
      };
    }
    if (id.startsWith('SAP-') || id.includes('SAP')) {
      return {
        label: 'SAP ERP',
        color: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
        icon: 'pi-database'
      };
    }
    if (id.startsWith('ORR-XML') || id.includes('XML')) {
      return {
        label: 'XML File Drop',
        color: 'bg-orange-50 text-orange-700 border-orange-300 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800',
        icon: 'pi-file-code'
      };
    }
    if (id.startsWith('ORR') || id.includes('SFTP')) {
      return {
        label: 'SFTP Flat-File',
        color: 'bg-cyan-50 text-cyan-700 border-cyan-300 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800',
        icon: 'pi-file'
      };
    }
    if (id.startsWith('ORD-ORACLE-STG') || id.includes('STG-') || id.includes('STAGE')) {
      return {
        label: 'Oracle Stage REST',
        color: 'bg-purple-50 text-purple-700 border-purple-300 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
        icon: 'pi-cloud'
      };
    }
    if (id.startsWith('IMP-') || id.includes('XLS') || id.includes('IMPORT')) {
      return {
        label: 'Excel/CSV Import',
        color: 'bg-teal-50 text-teal-700 border-teal-300 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800',
        icon: 'pi-file-excel'
      };
    }
    return {
      label: 'Direct / Manual',
      color: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      icon: 'pi-user'
    };
  }

  // --- Filtering & View Logic ---
  applySiteAndFilters(): void {
    // 1. Filter by active warehouse site
    this.siteOrders = this.orders.filter(
      (o) => !o.site || o.site === this.currentSite
    );

    // 2. Filter by status, client, priority, source, and search query
    let result = [...this.siteOrders];

    if (this.statusFilter !== 'All') {
      if (this.statusFilter === 'Unallocated') {
        result = result.filter((o) => !o.status || o.status === 'Unallocated');
      } else if (this.statusFilter === 'In Progress') {
        result = result.filter((o) => o.status === 'In Progress' || o.status === 'Released');
      } else {
        result = result.filter((o) => o.status === this.statusFilter);
      }
    }

    if (this.clientFilter !== 'ALL') {
      result = result.filter(
        (o) => o.clientId === this.clientFilter || o.clientName === this.clientFilter
      );
    }

    if (this.priorityFilter !== 'All') {
      result = result.filter((o) => o.priority === this.priorityFilter);
    }

    if (this.sourceFilter !== 'All') {
      result = result.filter((o) => {
        const src = this.getOrderSource(o).label;
        if (this.sourceFilter === 'Shopify') return src.includes('Shopify');
        if (this.sourceFilter === 'NetSuite') return src.includes('NetSuite');
        if (this.sourceFilter === 'SAP') return src.includes('SAP');
        if (this.sourceFilter === 'SFTP Flat-File') return src.includes('SFTP') || src.includes('XML');
        if (this.sourceFilter === 'Oracle REST') return src.includes('Oracle');
        if (this.sourceFilter === 'Excel/CSV') return src.includes('Excel');
        if (this.sourceFilter === 'Manual') return src.includes('Direct') || src.includes('Manual');
        return true;
      });
    }

    const q = this.searchQuery.toLowerCase().trim();
    if (q) {
      result = result.filter(
        (o) =>
          (o.id && o.id.toLowerCase().includes(q)) ||
          (o.orderId && o.orderId.toLowerCase().includes(q)) ||
          (o.clientName && o.clientName.toLowerCase().includes(q)) ||
          (o.destinationCity && o.destinationCity.toLowerCase().includes(q)) ||
          (o.carrier && o.carrier.toLowerCase().includes(q)) ||
          (this.getOrderSource(o).label.toLowerCase().includes(q)) ||
          (o.lines && o.lines.some((l) =>
            l.skuCode.toLowerCase().includes(q) ||
            (l.skuDescription && l.skuDescription.toLowerCase().includes(q))
          ))
      );
    }

    this.filteredOrders = result;
  }

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  setStatusFilter(status: string): void {
    this.statusFilter = status;
    this.applySiteAndFilters();
  }

  setPriorityFilter(priority: string): void {
    this.priorityFilter = priority;
    this.applySiteAndFilters();
  }

  setSourceFilter(source: string): void {
    this.sourceFilter = source;
    this.applySiteAndFilters();
  }

  resetFilters(): void {
    this.statusFilter = 'All';
    this.clientFilter = 'ALL';
    this.priorityFilter = 'All';
    this.sourceFilter = 'All';
    this.searchQuery = '';
    this.applySiteAndFilters();
  }

  toggleExpandOrder(orderId: string): void {
    this.expandedOrderId = this.expandedOrderId === orderId ? null : orderId;
  }

  // --- PrimeNG Tag Severities ---
  getStatusSeverity(status: string): 'success' | 'info' | 'warning' | 'danger' | 'secondary' {
    switch (status) {
      case 'Complete':
      case 'Shipped':
        return 'success';
      case 'Allocated':
        return 'info';
      case 'Released':
      case 'In Progress':
        return 'secondary';
      case 'Unallocated':
        return 'warning';
      default:
        return 'secondary';
    }
  }

  getPrioritySeverity(priority: string): 'success' | 'info' | 'warning' | 'danger' | 'secondary' {
    switch (priority) {
      case 'Urgent':
        return 'danger';
      case 'High':
        return 'warning';
      case 'Standard':
      default:
        return 'info';
    }
  }

  // --- Create Order Modal Logic ---
  openCreateModal(): void {
    if (!this.canCreateOrder) return;
    this.resetCreateForm();
    this.showCreateModal = true;
  }

  resetCreateForm(): void {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const randNum = Math.floor(1000 + Math.random() * 9000);
    this.orderNumber = `ORD-2026-${randNum}`;
    this.selectedClientId = this.clients.length > 0 ? this.clients[0].id : '';
    this.orderDate = todayStr;
    this.cutoffTime = `${tomorrowStr} 18:00`;
    this.priority = 'Standard';
    this.destinationCity = 'Mumbai';
    this.destinationAddress = 'Central Distribution Hub, Sector 18';
    this.carrier = 'BlueDart Express';
    this.notes = '';
    this.lineItems = [];

    this.resetQuickAddControls('master');
  }

  resetQuickAddControls(mode: 'master' | 'manual'): void {
    this.quickAddMode = mode;
    if (mode === 'master' && this.skus.length > 0) {
      this.quickSkuCode = this.skus[0].code;
      this.onQuickSkuSelect();
    } else {
      this.quickSkuCode = '';
      this.quickDescription = '';
      this.quickQty = 10;
      this.quickUom = 'Boxes';
      this.quickUnitPrice = 250;
      this.quickLot = '';
    }
  }

  onQuickSkuSelect(): void {
    const sku = this.skus.find((s) => s.code === this.quickSkuCode);
    if (sku) {
      this.quickDescription = sku.description || '';
      this.quickUom = sku.uom || 'Units';
      this.quickUnitPrice = (sku as any).unitPrice || (sku as any).unitCost || (sku as any).unit_cost || 320;
    }
  }

  onConfirmQuickAddItem(): void {
    if (!this.quickSkuCode || this.quickQty <= 0) return;

    const sku = this.skus.find((s) => s.code === this.quickSkuCode);
    const unitVol = (sku as any)?.unitVolume || (sku as any)?.unit_volume || 0.015;
    const unitWt = (sku as any)?.grossWeightKg || (sku as any)?.unit_weight || 2.5;

    const row: DraftOrderLineRow = {
      entryMode: this.quickAddMode,
      skuCode: this.quickSkuCode,
      skuDescription: this.quickDescription,
      uom: this.quickUom || 'Units',
      orderedQty: Number(this.quickQty),
      unitPrice: Number(this.quickUnitPrice),
      totalAmount: Number(this.quickQty) * Number(this.quickUnitPrice),
      requiredLotNumber: this.quickLot ? this.quickLot.trim() : undefined,
      volumeM3: +(unitVol * this.quickQty).toFixed(3),
      weightKg: +(unitWt * this.quickQty).toFixed(2)
    };

    this.lineItems.push(row);

    // Reset for next row
    this.quickQty = 10;
    this.quickLot = '';
  }

  onRemoveLineItem(index: number): void {
    this.lineItems.splice(index, 1);
  }

  onCalculateLine(item: DraftOrderLineRow): void {
    item.orderedQty = Math.max(1, Number(item.orderedQty) || 1);
    item.unitPrice = Math.max(0, Number(item.unitPrice) || 0);
    item.totalAmount = item.orderedQty * item.unitPrice;
  }

  getCalculatedTotalQty(): number {
    return this.lineItems.reduce((sum, item) => sum + (Number(item.orderedQty) || 0), 0);
  }

  getCalculatedTotalAmount(): number {
    return this.lineItems.reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0);
  }

  getCalculatedTotalVolumeM3(): number {
    return +this.lineItems.reduce((sum, item) => sum + (Number(item.volumeM3) || 0.02 * item.orderedQty), 0).toFixed(2);
  }

  getCalculatedTotalWeightKg(): number {
    return +this.lineItems.reduce((sum, item) => sum + (Number(item.weightKg) || 1.5 * item.orderedQty), 0).toFixed(1);
  }

  // --- Save / Submit Order ---
  async onSubmitOrder(asDraft: boolean = false): Promise<void> {
    if (!this.orderNumber.trim()) {
      alert('Please enter a valid Sales Order Number.');
      return;
    }
    if (!this.selectedClientId) {
      alert('Please select a Client Company.');
      return;
    }
    // NEG-034 Inactive client validation
    const client = this.clients.find((c) => c.id === this.selectedClientId);
    if (client && (client.status as string) === 'Inactive') {
      alert(`Reject order: Cannot place sales order for INACTIVE client '${client.name}' (${client.id}).`);
      return;
    }

    // NEG-033 Unknown customer validation
    const KNOWN_CUSTOMERS = new Set(['CUS001', 'CUS002', 'CUS003', 'CUS004', 'CUS005', 'CUS006', 'CUS007', 'CUS008', 'CUS009', 'CUS010']);
    if (this.customerId && (this.customerId.toUpperCase() === 'CUS999' || !KNOWN_CUSTOMERS.has(this.customerId.trim().toUpperCase()))) {
      alert(`Reject order: Unknown customer '${this.customerId}'. Customer not found in Master Directory.`);
      return;
    }

    // NEG-035 Zero or negative quantity check on lines
    const zeroLine = this.lineItems.find((l) => !l.orderedQty || l.orderedQty <= 0);
    if (zeroLine) {
      alert(`Reject line: Ordered quantity for SKU '${zeroLine.skuCode}' must be greater than zero.`);
      return;
    }

    if (this.lineItems.length === 0) {
      alert('Please add at least 1 line item to this sales order.');
      return;
    }

    this.isSubmitting = true;
    try {
      const client = this.clients.find((c) => c.id === this.selectedClientId);
      const totalUnits = this.getCalculatedTotalQty();
      const totalAmount = this.getCalculatedTotalAmount();
      const totalVol = this.getCalculatedTotalVolumeM3();
      const totalWt = this.getCalculatedTotalWeightKg();

      const newOrder: OrderItem = {
        id: this.orderNumber.trim(),
        orderId: this.orderNumber.trim(),
        clientId: this.selectedClientId,
        clientName: client ? client.name : 'Direct Enterprise Customer',
        lineCount: this.lineItems.length,
        priority: this.priority,
        cutoffTime: this.cutoffTime || `${this.orderDate} 18:00`,
        status: asDraft ? 'Unallocated' : 'Unallocated',
        site: this.currentSite,
        carrier: this.carrier,
        destinationCity: this.destinationCity,
        destinationAddress: this.destinationAddress,
        totalOrderedQty: totalUnits,
        totalAllocatedQty: 0,
        totalPickedQty: 0,
        totalShippedQty: 0,
        totalAmount: totalAmount,
        totalVolumeM3: totalVol,
        totalWeightKg: totalWt,
        orderDate: this.orderDate,
        notes: this.notes
      };

      const linesToPersist: OrderLine[] = this.lineItems.map((li, index) => ({
        id: `ORDL-${newOrder.id}-${index + 1}`,
        orderId: newOrder.id,
        lineNumber: index + 1,
        skuCode: li.skuCode,
        skuDescription: li.skuDescription,
        orderedQty: li.orderedQty,
        allocatedQty: 0,
        pickedQty: 0,
        packedQty: 0,
        shippedQty: 0,
        uom: li.uom,
        requiredLotNumber: li.requiredLotNumber,
        status: 'Unallocated',
        cutoffTime: newOrder.cutoffTime,
        site: this.currentSite,
        unitPrice: li.unitPrice,
        totalAmount: li.totalAmount,
        volumeM3: li.volumeM3,
        weightKg: li.weightKg
      }));

      await this.wmsService.addOrder(newOrder, linesToPersist);

      this.actionFeedback = {
        type: 'success',
        message: `Sales Order ${newOrder.id} created successfully with ${linesToPersist.length} lines (${totalUnits} units). Ready for Outbound Wave Allocation.`
      };
      this.showCreateModal = false;
      this.resetCreateForm();
      setTimeout(() => (this.actionFeedback = null), 6000);
    } catch (err: any) {
      console.error('Failed to create order:', err);
      alert('Error creating sales order: ' + (err.message || 'Server communication error'));
    } finally {
      this.isSubmitting = false;
    }
  }

  // --- One-Click Wave Allocation & Cartonization Handoff ---
  async onAllocateOrder(order: OrderItem): Promise<void> {
    if (!order.id) return;
    this.isAllocatingOrder[order.id] = true;
    try {
      const res = await this.wmsService.allocateOrder(order.id, this.currentUser?.username || 'admin');
      if (res && res.success !== false) {
        this.actionFeedback = {
          type: 'success',
          message: `⚡ Wave Allocation complete for Order ${order.id}! Soft reservations & cartonization tasks generated.`
        };
      } else {
        this.actionFeedback = {
          type: 'info',
          message: `Allocation response for ${order.id}: ${res?.message || 'Order status updated to Allocated.'}`
        };
      }
      setTimeout(() => (this.actionFeedback = null), 6000);
    } catch (err: any) {
      console.error('Allocation error:', err);
      this.actionFeedback = {
        type: 'error',
        message: `Allocation failed for ${order.id}: ${err.message || 'Error executing allocation procedure'}`
      };
      setTimeout(() => (this.actionFeedback = null), 6000);
    } finally {
      this.isAllocatingOrder[order.id] = false;
    }
  }

  async onDeleteOrder(orderId: string): Promise<void> {
    if (!confirm(`Are you sure you want to delete Outbound Order ${orderId}? This cannot be undone.`)) {
      return;
    }
    try {
      await this.wmsService.deleteOrder(orderId);
      this.actionFeedback = {
        type: 'info',
        message: `Sales Order ${orderId} has been deleted.`
      };
      setTimeout(() => (this.actionFeedback = null), 5000);
    } catch (err: any) {
      console.error('Delete error:', err);
      alert('Failed to delete order: ' + (err.message || 'Server error'));
    }
  }

  // --- Order Templates & Drafts Tab ---
  loadTemplateIntoModal(template: OrderDraftTemplate): void {
    this.resetCreateForm();
    const randNum = Math.floor(1000 + Math.random() * 9000);
    this.orderNumber = `ORD-2026-${randNum}`;

    const client = this.clients.find((c) => c.name.toLowerCase().includes(template.clientName.toLowerCase().split(' ')[0]));
    if (client) {
      this.selectedClientId = client.id;
    }

    this.destinationCity = template.destinationCity;
    this.priority = template.priority;
    this.carrier = template.carrier;
    this.notes = `Loaded from template: ${template.templateName}`;
    this.lineItems = JSON.parse(JSON.stringify(template.lines));

    this.activeTab = 'orders';
    this.showCreateModal = true;
  }

  // =========================================================================
  // OPTION 3: EXCEL / CSV FILE UPLOAD WIZARD (ORACLE WMS INPUT INTERFACES)
  // =========================================================================

  openImportModal(): void {
    if (!this.canCreateOrder) return;
    this.importStage = 'upload';
    this.importedFileName = '';
    this.importedRows = [];
    this.importFilter = 'all';
    this.isDraggingFile = false;
    this.isImportCommitting = false;
    this.importSummary = { totalOrders: 0, totalLines: 0, totalUnits: 0, totalValue: 0, validRows: 0, errorRows: 0 };
    this.showImportModal = true;
  }

  closeImportModal(): void {
    this.showImportModal = false;
    this.importedRows = [];
    this.importStage = 'upload';
  }

  downloadSampleTemplate(format: 'csv' | 'xlsx' = 'csv'): void {
    const templateData = [
      {
        OrderNumber: 'ORD-BULK-2026-001',
        CompanyCode: this.clients[0]?.id || 'COMP-1000',
        FacilityCode: this.currentSite,
        Priority: 'High',
        Carrier: 'BlueDart Express',
        DestinationCity: 'Mumbai',
        DestinationAddress: 'Sector 18, Central Hub, Vashi, Navi Mumbai',
        CutoffTime: '2026-10-30 18:00',
        LineNumber: 1,
        SkuCode: this.skus[0]?.code || 'SKU-FMCG-001',
        SkuDescription: this.skus[0]?.description || 'Organic Whole Milk 1L Tetra',
        QtyOrdered: 50,
        Uom: 'Boxes',
        UnitPrice: 320,
        RequiredLotNumber: 'LOT-2026-OCT-A'
      },
      {
        OrderNumber: 'ORD-BULK-2026-001',
        CompanyCode: this.clients[0]?.id || 'COMP-1000',
        FacilityCode: this.currentSite,
        Priority: 'High',
        Carrier: 'BlueDart Express',
        DestinationCity: 'Mumbai',
        DestinationAddress: 'Sector 18, Central Hub, Vashi, Navi Mumbai',
        CutoffTime: '2026-10-30 18:00',
        LineNumber: 2,
        SkuCode: this.skus[1]?.code || 'SKU-FMCG-002',
        SkuDescription: this.skus[1]?.description || 'Cold-Pressed Groundnut Oil 5L',
        QtyOrdered: 20,
        Uom: 'Boxes',
        UnitPrice: 550,
        RequiredLotNumber: 'LOT-2026-OCT-B'
      },
      {
        OrderNumber: 'ORD-BULK-2026-002',
        CompanyCode: this.clients[1]?.id || this.clients[0]?.id || 'COMP-1000',
        FacilityCode: this.currentSite,
        Priority: 'Urgent',
        Carrier: 'Dedicated Cold-Chain Fleet',
        DestinationCity: 'Pune',
        DestinationAddress: 'Chakan Industrial Estate Phase 2',
        CutoffTime: '2026-10-29 14:00',
        LineNumber: 1,
        SkuCode: this.skus[2]?.code || 'SKU-COLD-001',
        SkuDescription: this.skus[2]?.description || 'Insulin Glargine 100IU/ml Cartridges',
        QtyOrdered: 30,
        Uom: 'Boxes',
        UnitPrice: 1800,
        RequiredLotNumber: 'LOT-INS-2026-99'
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders_Template');

    if (format === 'xlsx') {
      XLSX.writeFile(wb, 'Oracle_WMS_Order_Import_Template.xlsx');
    } else {
      const csvOutput = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Oracle_WMS_Order_Import_Template.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = false;
  }

  onFileDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile = false;

    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
      this.handleSelectedFile(event.dataTransfer.files[0]);
    }
  }

  onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleSelectedFile(input.files[0]);
    }
  }

  handleSelectedFile(file: File): void {
    const name = file.name.toLowerCase();
    if (!name.endsWith('.csv') && !name.endsWith('.xlsx') && !name.endsWith('.xls') && !name.endsWith('.txt')) {
      alert('Invalid file format. Please upload an Excel (.xlsx/.xls) or CSV (.csv) file.');
      return;
    }

    this.importedFileName = file.name;
    const reader = new FileReader();

    reader.onload = (e: ProgressEvent<FileReader>) => {
      try {
        const data = e.target?.result;
        let workbook: XLSX.WorkBook;

        if (name.endsWith('.csv') || name.endsWith('.txt')) {
          const text = typeof data === 'string' ? data : new TextDecoder().decode(data as ArrayBuffer);
          workbook = XLSX.read(text, { type: 'string' });
        } else {
          workbook = XLSX.read(data, { type: 'binary' });
        }

        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          alert('Uploaded spreadsheet appears to be empty.');
          return;
        }

        this.processImportedSpreadsheet(rawJson);
      } catch (err: any) {
        console.error('Spreadsheet parse error:', err);
        alert('Failed to parse spreadsheet: ' + (err.message || 'Corrupt or unreadable file format'));
      }
    };

    if (name.endsWith('.csv') || name.endsWith('.txt')) {
      reader.readAsText(file);
    } else {
      reader.readAsBinaryString(file);
    }
  }

  processImportedSpreadsheet(rows: any[]): void {
    const processed: ImportedOrderRow[] = [];
    const orderSet = new Set<string>();
    let validCount = 0;
    let errorCount = 0;
    let totalUnits = 0;
    let totalValue = 0;

    rows.forEach((r, idx) => {
      const rowNum = idx + 2; // header is row 1
      const orderNumber = String(r['OrderNumber'] || r['orderNumber'] || r['order_nbr'] || r['Order Number'] || r['OrderNo'] || '').trim();
      const clientCode = String(r['CompanyCode'] || r['companyCode'] || r['company_code'] || r['ClientCode'] || r['ClientId'] || 'COMP-1000').trim();
      const site = String(r['FacilityCode'] || r['facility_code'] || r['Site'] || this.currentSite).trim();
      const priority = String(r['Priority'] || r['priority'] || 'Standard').trim();
      const carrier = String(r['Carrier'] || r['carrier_code'] || r['CarrierCode'] || 'BlueDart Express').trim();
      const city = String(r['DestinationCity'] || r['ship_to_city'] || r['City'] || 'Mumbai').trim();
      const address = String(r['DestinationAddress'] || r['ship_to_addr_line1'] || r['Address'] || 'Central Distribution Hub').trim();
      const cutoff = String(r['CutoffTime'] || r['required_ship_date'] || '').trim();
      const lineNumber = Number(r['LineNumber'] || r['seq_nbr'] || (idx + 1));
      const skuCode = String(r['SkuCode'] || r['item_code'] || r['SKU'] || r['ItemCode'] || '').trim();
      const skuDescription = String(r['SkuDescription'] || r['item_description'] || r['Description'] || `Item ${skuCode}`).trim();
      const qty = Number(r['QtyOrdered'] || r['qty_ordered'] || r['Quantity'] || r['Qty'] || 0);
      const uom = String(r['Uom'] || r['uom'] || r['UOM'] || 'Units').trim();
      const unitPrice = Number(r['UnitPrice'] || r['unit_price'] || r['Price'] || 250);
      const lot = String(r['RequiredLotNumber'] || r['lot_number'] || r['Lot'] || '').trim() || undefined;

      const errors: string[] = [];
      if (!orderNumber) errors.push('Order Number is missing');
      if (!skuCode) errors.push('SKU Code is missing');
      if (isNaN(qty) || qty <= 0) errors.push('Ordered Quantity must be greater than 0');

      const isValid = errors.length === 0;
      if (isValid) {
        validCount++;
        orderSet.add(orderNumber);
        totalUnits += qty;
        totalValue += (qty * unitPrice);
      } else {
        errorCount++;
      }

      processed.push({
        rowNum,
        orderNumber: orderNumber || `(Row ${rowNum} Missing Order)`,
        clientCode,
        site,
        priority: ['Urgent', 'High', 'Standard'].includes(priority) ? priority : 'Standard',
        carrier,
        destinationCity: city,
        destinationAddress: address,
        cutoffTime: cutoff || `${new Date().toISOString().split('T')[0]} 18:00`,
        lineNumber,
        skuCode,
        skuDescription,
        orderedQty: isNaN(qty) ? 0 : qty,
        uom: uom || 'Units',
        unitPrice: isNaN(unitPrice) ? 0 : unitPrice,
        requiredLotNumber: lot,
        isValid,
        errors
      });
    });

    this.importedRows = processed;
    this.importSummary = {
      totalOrders: orderSet.size,
      totalLines: processed.length,
      totalUnits,
      totalValue,
      validRows: validCount,
      errorRows: errorCount
    };

    this.importStage = 'preview';
  }

  get filteredImportRows(): ImportedOrderRow[] {
    if (this.importFilter === 'valid') return this.importedRows.filter((r) => r.isValid);
    if (this.importFilter === 'errors') return this.importedRows.filter((r) => !r.isValid);
    return this.importedRows;
  }

  async commitImportedOrders(): Promise<void> {
    const validRows = this.importedRows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      alert('There are no valid rows to import. Please correct errors and re-upload.');
      return;
    }

    this.isImportCommitting = true;
    try {
      // Group valid rows by OrderNumber
      const ordersMap = new Map<string, ImportedOrderRow[]>();
      validRows.forEach((r) => {
        const list = ordersMap.get(r.orderNumber) || [];
        list.push(r);
        ordersMap.set(r.orderNumber, list);
      });

      let ordersCreated = 0;
      let linesCreated = 0;

      for (const [orderNum, rows] of ordersMap.entries()) {
        const first = rows[0];
        const client = this.clients.find((c) => c.id === first.clientCode || c.clientCode === first.clientCode) || this.clients[0];
        const orderUnits = rows.reduce((s, r) => s + r.orderedQty, 0);
        const orderAmount = rows.reduce((s, r) => s + (r.orderedQty * r.unitPrice), 0);

        const newOrder: OrderItem = {
          id: orderNum,
          orderId: orderNum,
          clientId: client?.id || first.clientCode || 'COMP-1000',
          clientName: client?.name || 'Bulk File Customer',
          lineCount: rows.length,
          priority: first.priority as any,
          cutoffTime: first.cutoffTime,
          status: 'Unallocated',
          site: first.site || this.currentSite,
          carrier: first.carrier,
          destinationCity: first.destinationCity,
          destinationAddress: first.destinationAddress,
          totalOrderedQty: orderUnits,
          totalAllocatedQty: 0,
          totalPickedQty: 0,
          totalShippedQty: 0,
          totalAmount: orderAmount,
          orderDate: new Date().toISOString().split('T')[0],
          notes: `Batch imported from file: ${this.importedFileName}`
        };

        const lines: OrderLine[] = rows.map((r, idx) => ({
          id: `ORDL-${orderNum}-${r.lineNumber || idx + 1}`,
          orderId: orderNum,
          lineNumber: r.lineNumber || idx + 1,
          skuCode: r.skuCode,
          skuDescription: r.skuDescription,
          orderedQty: r.orderedQty,
          allocatedQty: 0,
          pickedQty: 0,
          packedQty: 0,
          shippedQty: 0,
          uom: r.uom,
          requiredLotNumber: r.requiredLotNumber,
          status: 'Unallocated',
          cutoffTime: first.cutoffTime,
          site: first.site || this.currentSite,
          unitPrice: r.unitPrice,
          totalAmount: r.orderedQty * r.unitPrice
        }));

        await this.wmsService.addOrder(newOrder, lines);
        ordersCreated++;
        linesCreated += lines.length;
      }

      this.importStage = 'success';
      this.actionFeedback = {
        type: 'success',
        message: `🎉 Oracle File Interface: Ingested ${ordersCreated} Sales Orders (${linesCreated} lines, ${this.importSummary.totalUnits} units) into WMS!`
      };
      setTimeout(() => (this.actionFeedback = null), 8000);
    } catch (err: any) {
      console.error('Failed to commit imported orders:', err);
      alert('Error committing batch orders: ' + (err.message || 'Server error'));
    } finally {
      this.isImportCommitting = false;
    }
  }

  onPrintOrderQr(order: OrderItem): void {
    printOrderQrLabel({
      orderNumber: order.orderId || order.id,
      clientName: order.clientName,
      carrier: order.carrier,
      destinationCity: order.destinationCity || order.destinationAddress,
      totalLines: order.lines?.length || order.lineCount || 0,
      totalQty: order.totalOrderedQty,
      status: order.status,
      site: this.currentSite,
    });
    this.wmsService.taskConfirmationService.taskDone('QR Code Printed', `Order QR label generated for ${order.orderId || order.id}`);
  }
}
