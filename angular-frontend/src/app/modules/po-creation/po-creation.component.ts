import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { BadgeModule } from 'primeng/badge';
import type { PurchaseOrder, PoLineItem, SiteName, ClientCompany, SkuItem, PoRevisionLog, AsnNotice, UserRole, UserProfile, PoApprovalRule, SupplierDebitNote, SupplierDebitNoteItem, GrnItem } from '../../core/models/wms.types';

export interface DraftLineRow {
  entryMode: 'master' | 'manual';
  skuCode: string;
  skuDescription: string;
  uom: string;
  orderedQty: number;
  unitPrice: number;
  expectedDeliveryDate: string;
  totalAmount: number;
}

@Component({
  selector: 'app-po-creation',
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
    BadgeModule
  ],
  templateUrl: './po-creation.component.html',
  styleUrl: './po-creation.component.css',
})
export class PoCreationComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  currentUserRole: UserRole = 'Warehouse Manager';
  currentUser: UserProfile | null = null;

  purchaseOrders: PurchaseOrder[] = [];
  siteOrders: PurchaseOrder[] = [];
  filteredOrders: PurchaseOrder[] = [];
  clients: ClientCompany[] = [];
  skus: SkuItem[] = [];
  poApprovalRules: PoApprovalRule[] = [];

  searchQuery = '';
  statusFilter = 'All';
  supplierFilter = 'ALL';
  suppliers: string[] = ['ALL'];
  showFilterPopover = false;
  sortColumn: string = 'poNumber';
  sortDirection: 'asc' | 'desc' = 'desc';

  get pendingApprovalCount(): number {
    return this.siteOrders.filter((p) => p.status === 'Pending Approval').length;
  }

  get revisionRequestedCount(): number {
    return this.siteOrders.filter((p) => p.status === 'Revision Requested').length;
  }

  get approvedCount(): number {
    return this.siteOrders.filter((p) => p.status === 'Approved' || p.status === 'Issued').length;
  }

  get partiallyReceivedCount(): number {
    return this.siteOrders.filter((p) => p.status === 'Partially Received').length;
  }

  get completedCount(): number {
    return this.siteOrders.filter((p) => p.status === 'Completed').length;
  }

  get cancelledCount(): number {
    return this.siteOrders.filter((p) => p.status === 'Cancelled' || p.status === 'Rejected').length;
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'All') count++;
    if (this.supplierFilter !== 'ALL') count++;
    return count;
  }

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch (status) {
      case 'Completed':
      case 'Approved':
      case 'Issued':
      case 'Settled':
        return 'success';
      case 'Pending Approval':
      case 'Revision Requested':
        return 'warn';
      case 'Partially Received':
      case 'Open':
      case 'Acknowledged':
        return 'info';
      case 'Rejected':
      case 'Cancelled':
      case 'Disputed':
        return 'danger';
      case 'Draft':
        return 'secondary';
      default:
        return 'contrast';
    }
  }

  getStageSeverity(stage: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch (stage) {
      case 'New': return 'info';
      case 'Open': return 'warn';
      case 'Closed': return 'success';
      case 'Cancelled': return 'danger';
      default: return 'secondary';
    }
  }

  setStatusFilter(val: string): void {
    this.statusFilter = val;
    this.applyFilters();
  }

  resetFilters(): void {
    this.statusFilter = 'All';
    this.supplierFilter = 'ALL';
    this.searchQuery = '';
    this.applyFilters();
  }

  expandedPoId: string | null = null; // Toggle for expanding line items inline

  // Metrics
  totalPoValue = 0;
  totalItemsCount = 0;
  pendingDeliveriesCount = 0;

  // Modal States
  showCreateModal = false;
  selectedPoDetails: PurchaseOrder | null = null;

  // Manager Approval & Edit Modal State
  showApprovalModal = false;
  editingPo: PurchaseOrder | null = null;
  approvalRemarks = 'Approved after price & manager authorization check.';
  rejectionReason = 'Budget allocation exceeded for current quarter.';

  // Creator Edit & Resubmit Modal State
  showCreatorEditModal = false;
  creatorEditingPo: PurchaseOrder | null = null;
  creatorNotes = '';

  // Automated Supplier Email Dispatch Modal State
  showEmailNotificationModal = false;
  sentEmailDetails: {
    poNumber: string;
    supplierName: string;
    supplierEmail: string;
    sentAt: string;
    totalAmount: number;
    lineItems: PoLineItem[];
    success?: boolean;
    message?: string;
    durationMs?: number;
  } | null = null;

  // Supplier Debit Note State & Modals
  activePoViewTab: 'pos' | 'debit-notes' = 'pos';
  debitNotes: SupplierDebitNote[] = [];
  showDebitNoteModal = false;
  showDebitNoteDetailsModal = false;
  selectedDebitNoteDetails: SupplierDebitNote | null = null;
  debitNotePoSearch = '';
  selectedDebitPo: PurchaseOrder | null = null;
  debitNoteShortageItems: SupplierDebitNoteItem[] = [];
  debitNoteRemarks = 'Supplier Debit Note issued for dock shortage quantities post receiving & putaway.';
  debitNoteGstRate = 18;
  isSavingDebitNote = false;

  // Real SMTP Dispatch Form State for Manager Approval
  editingRecipientEmail = '';
  sendNotificationEmail = true;
  isSendingEmail = false;
  emailSendError: string | null = null;

  // Standalone Direct Email Modal State
  showManualEmailModal = false;
  manualEmailPo: PurchaseOrder | null = null;
  manualRecipientEmail = '';
  isManualSendingEmail = false;
  manualEmailResult: { success: boolean; message: string; durationMs?: number } | null = null;

  // Create Form State
  poNumber = 'PO-2026-0803';
  selectedSupplierId = 'cli-01';
  orderDate = '2026-08-20';
  expectedDeliveryDate = '2026-08-25';
  paymentTerms = 'Net 30 Days';
  notes = 'Cold-chain temperature reefer delivery (-18°C) required upon arrival.';

  lineItems: DraftLineRow[] = [];

  // Quick Add Item Form Controls inside Modal
  quickAddMode: 'master' | 'manual' = 'master';
  quickSkuCode = '';
  quickDescription = '';
  quickQty = 10;
  quickUom = 'Boxes';
  quickUnitPrice = 500;

  asns: AsnNotice[] = [];
  users: UserProfile[] = [];
  grns: GrnItem[] = [];
  showMentionDropdown = false;
  filteredMentionUsers: UserProfile[] = [];
  mentionTargetField: 'approvalRemarks' | 'notes' | 'creatorNotes' = 'approvalRemarks';

  constructor(private wmsService: WmsService) { }

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.currentUser$.subscribe((u) => {
      this.currentUser = u;
      this.currentUserRole = u.role;
    });
    this.wmsService.users$.subscribe((u) => (this.users = u));
    this.wmsService.purchaseOrders$.subscribe(() => this.updateData());
    this.wmsService.grns$.subscribe((g) => (this.grns = g));
    this.wmsService.asns$.subscribe((a) => (this.asns = a));
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
    this.wmsService.poApprovalRules$.subscribe((r) => (this.poApprovalRules = r));
    this.wmsService.debitNotes$.subscribe((dn) => (this.debitNotes = dn));
    this.wmsService.skus$.subscribe((s) => {
      this.skus = s;
      if (this.lineItems.length === 0) {
        this.resetLineItemForm();
      }
    });
  }

  onRemarksInput(event: Event, field: 'approvalRemarks' | 'notes' | 'creatorNotes'): void {
    const input = event.target as HTMLTextAreaElement;
    const val = input.value;
    const cursor = input.selectionStart || 0;
    const textBefore = val.slice(0, cursor);
    const match = textBefore.match(/@([a-zA-Z0-9._-]*)$/);
    if (match) {
      this.mentionTargetField = field;
      const query = match[1].toLowerCase();
      this.filteredMentionUsers = this.users
        .filter((u) =>
          u.username.toLowerCase().includes(query) ||
          u.name.toLowerCase().includes(query) ||
          (u.role && u.role.toLowerCase().includes(query))
        )
        .slice(0, 6);
      this.showMentionDropdown = this.filteredMentionUsers.length > 0;
    } else {
      this.showMentionDropdown = false;
    }
  }

  selectMentionUser(user: UserProfile): void {
    const field = this.mentionTargetField;
    const currentText = this[field] || '';
    this[field] = currentText.replace(/@([a-zA-Z0-9._-]*)$/, `@${user.username} `);
    this.showMentionDropdown = false;
  }

  get canCreatePo(): boolean {
    return ['Administrator', 'Corporate', 'Warehouse Manager', 'Warehouse Supervisor', 'Receptionist'].includes(this.currentUserRole);
  }

  get canApprovePo(): boolean {
    return ['Administrator', 'Corporate', 'Warehouse Manager'].includes(this.currentUserRole);
  }

  get isRoleRestricted(): boolean {
    return ['Pick Operator', 'Driver', 'Safety Officer'].includes(this.currentUserRole);
  }

  newStageCount = 0;
  openStageCount = 0;
  closedStageCount = 0;

  getPoMacroStage(po: PurchaseOrder): 'New' | 'Open' | 'Closed' | 'Cancelled' {
    if (!po) return 'New';
    if (po.macroStage) return po.macroStage;
    if (po.status === 'Completed') return 'Closed';
    if (
      po.status === 'Partially Received' ||
      (po as any).status === 'In Transit' ||
      (po as any).status === 'Receiving' ||
      (po as any).status === 'Pending QC'
    ) {
      return 'Open';
    }
    if (po.status === 'Rejected' || po.status === 'Cancelled') return 'Cancelled';
    return 'New';
  }

  updateData(): void {
    this.purchaseOrders = this.wmsService.purchaseOrders;
    this.siteOrders = this.purchaseOrders.filter((p) => p.site === this.currentSite);

    // Extract unique suppliers
    const supSet = new Set<string>();
    this.siteOrders.forEach((p) => {
      if (p.supplierName) supSet.add(p.supplierName);
    });
    this.suppliers = ['ALL', ...Array.from(supSet)];

    this.totalPoValue = this.siteOrders.reduce((sum, p) => sum + p.totalAmount, 0);
    this.totalItemsCount = this.siteOrders.reduce((sum, p) => sum + p.totalQty, 0);
    this.pendingDeliveriesCount = this.siteOrders.filter(
      (p) => p.status === 'Approved' || p.status === 'Issued' || p.status === 'Partially Received'
    ).length;

    this.newStageCount = this.siteOrders.filter((p) => this.getPoMacroStage(p) === 'New').length;
    this.openStageCount = this.siteOrders.filter((p) => this.getPoMacroStage(p) === 'Open').length;
    this.closedStageCount = this.siteOrders.filter((p) => this.getPoMacroStage(p) === 'Closed').length;

    this.applyFilters();
    this.updateEligibleDebitPos();
  }

  applyFilters(): void {
    const query = this.searchQuery.toLowerCase().trim();
    const filtered = this.siteOrders.filter((po) => {
      const matchSearch =
        !query ||
        po.poNumber.toLowerCase().includes(query) ||
        po.supplierName.toLowerCase().includes(query) ||
        (po.approvedBy && po.approvedBy.toLowerCase().includes(query)) ||
        po.lineItems.some(
          (li) => li.skuCode.toLowerCase().includes(query) || li.skuDescription.toLowerCase().includes(query)
        );

      let matchStatus = true;
      if (this.statusFilter === 'All') {
        matchStatus = true;
      } else if (this.statusFilter === 'New Stage') {
        matchStatus = this.getPoMacroStage(po) === 'New';
      } else if (this.statusFilter === 'Open Stage') {
        matchStatus = this.getPoMacroStage(po) === 'Open';
      } else if (this.statusFilter === 'Closed Stage') {
        matchStatus = this.getPoMacroStage(po) === 'Closed';
      } else {
        matchStatus = po.status === this.statusFilter;
      }

      const matchSupplier = this.supplierFilter === 'ALL' || po.supplierName === this.supplierFilter;

      return matchSearch && matchStatus && matchSupplier;
    });

    // Apply Sorting
    this.filteredOrders = filtered.sort((a, b) => {
      let valA: any = (a as any)[this.sortColumn] ?? '';
      let valB: any = (b as any)[this.sortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return '⇅';
    return this.sortDirection === 'asc' ? '▲' : '▼';
  }

  toggleExpandPo(id: string): void {
    this.expandedPoId = this.expandedPoId === id ? null : id;
  }

  openDetailsModal(po: PurchaseOrder): void {
    this.selectedPoDetails = po;
  }

  getStatusBadgeClass(status: string): string {
    if (status === 'Pending Approval') return 'badge-purple';
    if (status === 'Revision Requested') return 'badge-amber';
    if (status === 'Approved' || status === 'Issued') return 'badge-green';
    if (status === 'Partially Received') return 'badge-blue';
    if (status === 'Completed') return 'badge-navy-outline';
    if (status === 'Rejected' || status === 'Cancelled') return 'badge-gray';
    return 'badge-gray';
  }

  // Quick SKU Entry Helper inside Modal
  onQuickSkuChange(): void {
    const selectedSku = this.skus.find((s) => s.code === this.quickSkuCode);
    if (selectedSku) {
      this.quickDescription = selectedSku.description;
      this.quickUom = selectedSku.uom;
      this.quickUnitPrice = selectedSku.unitPrice || 500;
    }
  }

  onQuickSkuSelect(): void {
    this.onQuickSkuChange();
  }

  resetQuickAddControls(mode: 'master' | 'manual'): void {
    this.quickAddMode = mode;
  }

  onConfirmQuickAddItem(): void {
    this.addQuickLineItem();
  }

  onSkuSelect(item: DraftLineRow): void {
    this.onLineItemChange(item);
  }

  onCalculateLine(item: DraftLineRow): void {
    this.onLineItemChange(item);
  }

  onRemoveLineItem(index: number): void {
    this.removeLineItem(index);
  }

  resetLineItemForm(): void {
    const sku1 = this.skus.length > 0 ? this.skus[0] : null;
    const sku2 = this.skus.length > 1 ? this.skus[1] : null;

    this.lineItems = [
      {
        entryMode: 'master',
        skuCode: sku1 ? sku1.code : 'SKU-FZ-MEAT-01',
        skuDescription: sku1 ? sku1.description : 'Frozen Meat Cut A1 (20kg Box)',
        uom: sku1 ? sku1.uom : 'Boxes',
        orderedQty: 200,
        unitPrice: sku1 && sku1.unitPrice ? sku1.unitPrice : 750,
        expectedDeliveryDate: this.expectedDeliveryDate,
        totalAmount: (sku1 && sku1.unitPrice ? sku1.unitPrice : 750) * 200,
      },
      {
        entryMode: 'master',
        skuCode: sku2 ? sku2.code : 'SKU-FZ-PEAS-02',
        skuDescription: sku2 ? sku2.description : 'Frozen Green Peas Premium Pack (10kg)',
        uom: sku2 ? sku2.uom : 'Cartons',
        orderedQty: 100,
        unitPrice: sku2 && sku2.unitPrice ? sku2.unitPrice : 350,
        expectedDeliveryDate: this.expectedDeliveryDate,
        totalAmount: (sku2 && sku2.unitPrice ? sku2.unitPrice : 350) * 100,
      },
    ];

    if (sku1) {
      this.quickSkuCode = sku1.code;
      this.quickDescription = sku1.description;
      this.quickUom = sku1.uom;
      this.quickUnitPrice = sku1.unitPrice || 500;
    }
  }

  addQuickLineItem(): void {
    if (this.quickAddMode === 'master' && !this.quickSkuCode) {
      alert('Please select an SKU from Master.');
      return;
    }
    if (this.quickAddMode === 'manual' && (!this.quickSkuCode || !this.quickDescription)) {
      alert('Please enter SKU Code and Description for manual entry.');
      return;
    }
    if (this.quickQty <= 0) {
      alert("Reject: 'Ordered Quantity must be greater than zero'");
      return;
    }

    const calculatedTotal = this.quickQty * this.quickUnitPrice;

    this.lineItems.push({
      entryMode: this.quickAddMode,
      skuCode: this.quickSkuCode,
      skuDescription: this.quickDescription,
      uom: this.quickUom,
      orderedQty: this.quickQty,
      unitPrice: this.quickUnitPrice,
      expectedDeliveryDate: this.expectedDeliveryDate,
      totalAmount: calculatedTotal,
    });

    // Clear quick form
    if (this.quickAddMode === 'manual') {
      this.quickSkuCode = '';
      this.quickDescription = '';
    }
    this.quickQty = 10;
  }

  removeLineItem(index: number): void {
    if (this.lineItems.length > 1) {
      this.lineItems.splice(index, 1);
    } else {
      alert('A Purchase Order must contain at least one line item.');
    }
  }

  onLineItemChange(item: DraftLineRow): void {
    if (item.entryMode === 'master') {
      const selectedSku = this.skus.find((s) => s.code === item.skuCode);
      if (selectedSku) {
        item.skuDescription = selectedSku.description;
        item.uom = selectedSku.uom;
        if (!item.unitPrice && selectedSku.unitPrice) {
          item.unitPrice = selectedSku.unitPrice;
        }
      }
    }
    item.totalAmount = (item.orderedQty || 0) * (item.unitPrice || 0);
  }

  getCalculatedPoQty(): number {
    return this.lineItems.reduce((sum, i) => sum + (i.orderedQty || 0), 0);
  }

  getCalculatedPoAmount(): number {
    return this.lineItems.reduce((sum, i) => sum + (i.totalAmount || 0), 0);
  }
  openCreateModal(): void {
    if (!this.canCreatePo) {
      alert(`🔒 Access Restricted: Your active user role [${this.currentUserRole}] (User: ${this.currentUser?.username || 'picker.bhiwandi'}) is NOT authorized to create Purchase Orders.\n\nRole-Based Access Control (RBAC) enforces that only Warehouse Managers, Corporate, or Administrators can initiate Purchase Orders.`);
      return;
    }
    this.poNumber = `PO-2026-080${this.siteOrders.length + 3}`;
    this.showCreateModal = true;
  }

  onCreatePo(status: 'Draft' | 'Issued'): void {
    if (!this.canCreatePo) {
      alert(`🔒 Access Restricted: Purchase Order Creation locked for role [${this.currentUserRole}].`);
      return;
    }

    if (!this.poNumber || !this.selectedSupplierId) {
      alert('Please enter PO Number and select a Supplier.');
      return;
    }

    const supplierObj = this.clients.find((c) => c.id === this.selectedSupplierId);
    if (supplierObj && (supplierObj.status === 'Inactive' || (supplierObj as any).active === false)) {
      alert(`Reject PO line: Supplier/Client '${supplierObj.name}' (${supplierObj.id}) is INACTIVE.`);
      return;
    }

    const isDuplicatePo = this.siteOrders.some(
      (p) => p.poNumber && p.poNumber.trim().toUpperCase() === this.poNumber.trim().toUpperCase()
    );
    if (isDuplicatePo) {
      alert(`Reject: Duplicate PO number '${this.poNumber}' already exists.`);
      return;
    }

    if (this.lineItems.length === 0) {
      alert('Please add at least one line item to the Purchase Order.');
      return;
    }

    const invalidQtyItem = this.lineItems.find((i) => !i.orderedQty || i.orderedQty <= 0);
    if (invalidQtyItem) {
      alert(`Reject: Negative or zero ordered quantity (${invalidQtyItem.orderedQty}) for SKU '${invalidQtyItem.skuCode}'. Ordered quantity must be > 0.`);
      return;
    }
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const formattedItems: PoLineItem[] = this.lineItems.map((item, idx) => ({
      id: `poli-${Date.now()}-${idx}`,
      skuCode: item.skuCode,
      skuDescription: item.skuDescription,
      uom: item.uom,
      orderedQty: item.orderedQty,
      unitPrice: item.unitPrice,
      expectedDeliveryDate: item.expectedDeliveryDate,
      totalAmount: item.totalAmount,
    }));

    const newPo: PurchaseOrder = {
      id: `po-${Date.now()}`,
      poNumber: this.poNumber,
      supplierClientId: this.selectedSupplierId,
      supplierName: supplierObj ? supplierObj.name : 'Selected Supplier',
      orderDate: now.substring(0, 10),
      expectedDeliveryDate: this.expectedDeliveryDate || now.substring(0, 10),
      site: this.currentSite,
      paymentTerms: this.paymentTerms,
      notes: this.notes,
      status: status === 'Issued' ? 'Pending Approval' : 'Draft',
      approvedBy: undefined,
      approvedAt: undefined,
      approvalRemarks: undefined,
      revisionCount: 0,
      revisionHistory: [
        {
          revisionNumber: 0,
          requestedAt: now,
          managerComment: `PO Created by ${this.currentUser?.name || 'User'} (${this.currentUserRole})`,
        },
      ],
      totalItems: formattedItems.length,
      totalQty: formattedItems.reduce((sum, i) => sum + i.orderedQty, 0),
      totalAmount: formattedItems.reduce((sum, i) => sum + i.totalAmount, 0),
      lineItems: formattedItems,
    };

    this.wmsService.createPurchaseOrder(newPo);

    this.showCreateModal = false;
  }

  getApprovalTierForPo(po: PurchaseOrder): PoApprovalRule | undefined {
    if (!po) return undefined;
    return this.wmsService.getRequiredApproverForPo(po.totalAmount || 0, po.site);
  }

  // Manager Approval Modal with Interactive Editing
  openApprovalModal(po: PurchaseOrder): void {
    const requiredRule = this.getApprovalTierForPo(po);
    const roleRank: Record<string, number> = {
      'Warehouse Supervisor': 1,
      'Warehouse Manager': 2,
      'Corporate': 3,
      'Administrator': 4,
    };
    const userRank = roleRank[this.currentUserRole] || 0;
    const requiredRank = requiredRule ? (roleRank[requiredRule.approverRole] || 2) : 2;

    if (userRank < requiredRank) {
      alert(`🔒 Access Restricted by PO Approval Matrix (${requiredRule ? 'Tier ' + requiredRule.level : 'Governance'}):\n\nPO Total: ₹${(po.totalAmount || 0).toLocaleString()} requires [${requiredRule ? requiredRule.approverRole : 'Warehouse Manager'}] approval or higher.\n\nYour active role is [${this.currentUserRole}].`);
      return;
    }
    const client = this.clients.find((c) => c.id === po.supplierClientId || c.name === po.supplierName);
    this.editingRecipientEmail = po.supplierEmail || (client && client.email ? client.email : 'orders@annapurna-foods.com');
    this.sendNotificationEmail = true;
    this.isSendingEmail = false;
    this.emailSendError = null;
    this.editingPo = JSON.parse(JSON.stringify(po));
    if (this.editingPo) {
      if (!this.editingPo.lineItems || this.editingPo.lineItems.length === 0) {
        const defaultSku = this.skus.length > 0 ? this.skus[0] : null;
        this.editingPo.lineItems = [
          {
            id: `poli-${Date.now()}-0`,
            skuCode: defaultSku ? defaultSku.code : 'SKU-FZ-MEAT-01',
            skuDescription: defaultSku ? defaultSku.description : 'Frozen Meat Cut A1 (20kg Box)',
            uom: defaultSku ? defaultSku.uom : 'Boxes',
            orderedQty: this.editingPo.totalQty || 100,
            unitPrice: 500,
            expectedDeliveryDate: this.editingPo.expectedDeliveryDate,
            totalAmount: (this.editingPo.totalQty || 100) * 500,
          },
        ];
      } else {
        this.editingPo.lineItems.forEach((li) => {
          if (!li.skuDescription) {
            const matched = this.skus.find((s) => s.code === li.skuCode);
            li.skuDescription = matched ? matched.description : 'Product Item';
          }
          if (!li.uom) {
            const matched = this.skus.find((s) => s.code === li.skuCode);
            li.uom = matched ? matched.uom : 'Units';
          }
          if (li.unitPrice === undefined || li.unitPrice === null) {
            li.unitPrice = 500;
          }
          if (!li.totalAmount) {
            li.totalAmount = (li.orderedQty || 0) * (li.unitPrice || 0);
          }
        });
      }
    }
    this.approvalRemarks = 'Please adjust unit prices or quantities as requested.';
    this.rejectionReason = 'Budget allocation exceeded for current quarter.';
    this.showApprovalModal = true;
  }

  onCalculateEditLine(item: PoLineItem): void {
    item.totalAmount = (item.orderedQty || 0) * (item.unitPrice || 0);
  }

  onEditSkuChange(item: PoLineItem): void {
    const selectedSku = this.skus.find((s) => s.code === item.skuCode);
    if (selectedSku) {
      item.skuDescription = selectedSku.description;
      item.uom = selectedSku.uom;
      if (selectedSku.unitPrice) {
        item.unitPrice = selectedSku.unitPrice;
      }
      item.totalAmount = (item.orderedQty || 0) * (item.unitPrice || 0);
    }
  }

  getEditPoTotalQty(): number {
    if (!this.editingPo || !this.editingPo.lineItems) return 0;
    return this.editingPo.lineItems.reduce((sum, li) => sum + (li.orderedQty || 0), 0);
  }

  getEditPoTotalAmount(): number {
    if (!this.editingPo || !this.editingPo.lineItems) return 0;
    return this.editingPo.lineItems.reduce((sum, li) => sum + (li.totalAmount || 0), 0);
  }

  onRemoveEditLineItem(index: number): void {
    if (this.editingPo && this.editingPo.lineItems && this.editingPo.lineItems.length > 1) {
      this.editingPo.lineItems.splice(index, 1);
    } else {
      alert('PO must have at least one line item.');
    }
  }

  onAddEditLineItem(): void {
    if (!this.editingPo) return;
    if (!this.editingPo.lineItems) this.editingPo.lineItems = [];
    const defaultSku = this.skus.length > 0 ? this.skus[0] : null;
    this.editingPo.lineItems.push({
      id: `poli-${Date.now()}`,
      skuCode: defaultSku ? defaultSku.code : 'SKU-FZ-MEAT-01',
      skuDescription: defaultSku ? defaultSku.description : 'Frozen Meat Cut A1',
      uom: defaultSku ? defaultSku.uom : 'Boxes',
      orderedQty: 10,
      unitPrice: 500,
      expectedDeliveryDate: this.editingPo.expectedDeliveryDate,
      totalAmount: 5000,
    });
  }

  async onApproveEditedPo(): Promise<void> {
    if (!this.editingPo) return;
    const recipientEmail = this.editingRecipientEmail?.trim() || this.editingPo.supplierEmail || 'orders@annapurna-foods.com';
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const approverName = this.currentUser ? `${this.currentUser.name} (${this.currentUserRole})` : 'Warehouse Manager';

    this.isSendingEmail = true;
    this.emailSendError = null;

    const history: PoRevisionLog[] = this.editingPo.revisionHistory ? [...this.editingPo.revisionHistory] : [];
    history.push({
      revisionNumber: (this.editingPo.revisionCount || 0) + 1,
      requestedAt: now,
      managerComment: `Approved by Manager (${this.currentUser?.name || 'Manager'}) — ${this.approvalRemarks || 'Compliant with procurement policy'}`,
    });

    const updatedPo: PurchaseOrder = {
      ...this.editingPo,
      status: 'Approved',
      approvedBy: approverName,
      approvedAt: now,
      approvalRemarks: this.approvalRemarks,
      revisionHistory: history,
      supplierEmail: recipientEmail,
      emailSent: true,
      emailSentAt: now,
      totalItems: (this.editingPo.lineItems?.length || 0),
      totalQty: this.getEditPoTotalQty(),
      totalAmount: this.getEditPoTotalAmount(),
    };

    await this.wmsService.updatePurchaseOrder(updatedPo);

    let emailDispatchResult: { success: boolean; message: string; durationMs?: number } = {
      success: true,
      message: 'Email dispatched via SMTP',
      durationMs: 150
    };

    if (this.sendNotificationEmail) {
      try {
        emailDispatchResult = await this.wmsService.sendPoEmail(updatedPo.id, recipientEmail);
      } catch (err: any) {
        emailDispatchResult = {
          success: false,
          message: err?.message || 'SMTP Gateway timeout',
        };
      }
    }

    this.isSendingEmail = false;

    // Show Automated Supplier Email Dispatch Modal
    this.sentEmailDetails = {
      poNumber: updatedPo.poNumber,
      supplierName: updatedPo.supplierName,
      supplierEmail: recipientEmail,
      sentAt: now,
      totalAmount: updatedPo.totalAmount,
      lineItems: updatedPo.lineItems,
      success: emailDispatchResult.success,
      message: emailDispatchResult.message,
      durationMs: emailDispatchResult.durationMs,
    };
    this.showApprovalModal = false;
    this.editingPo = null;
    this.showEmailNotificationModal = true;
  }

  openManualEmailModal(po: PurchaseOrder, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.manualEmailPo = po;
    const client = this.clients.find((c) => c.id === po.supplierClientId || c.name === po.supplierName);
    this.manualRecipientEmail = po.supplierEmail || (client && client.email ? client.email : 'orders@annapurna-foods.com');
    this.isManualSendingEmail = false;
    this.manualEmailResult = null;
    this.showManualEmailModal = true;
  }

  async onSendManualPoEmail(): Promise<void> {
    if (!this.manualEmailPo || !this.manualRecipientEmail) return;
    this.isManualSendingEmail = true;
    this.manualEmailResult = null;
    try {
      const res = await this.wmsService.sendPoEmail(this.manualEmailPo.id, this.manualRecipientEmail);
      this.manualEmailResult = res;
      if (res.success) {
        const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
        const updated: PurchaseOrder = {
          ...this.manualEmailPo,
          supplierEmail: this.manualRecipientEmail,
          emailSent: true,
          emailSentAt: now
        };
        await this.wmsService.updatePurchaseOrder(updated);
      }
    } catch (err: any) {
      this.manualEmailResult = { success: false, message: err?.message || 'Failed to dispatch email' };
    } finally {
      this.isManualSendingEmail = false;
    }
  }

  // Manager requests revision / price or quantity modification
  onRequestPoRevision(): void {
    if (!this.editingPo) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newCount = (this.editingPo.revisionCount || 0) + 1;
    const history: PoRevisionLog[] = this.editingPo.revisionHistory ? [...this.editingPo.revisionHistory] : [];

    history.push({
      revisionNumber: newCount,
      requestedAt: now,
      managerComment: `Manager Feedback: "${this.approvalRemarks || 'Please revise order parameters'}"`,
    });

    const updatedPo: PurchaseOrder = {
      ...this.editingPo,
      status: 'Revision Requested',
      managerRejectionComment: this.approvalRemarks,
      revisionCount: newCount,
      revisionHistory: history,
      totalItems: (this.editingPo.lineItems?.length || 0),
      totalQty: this.getEditPoTotalQty(),
      totalAmount: this.getEditPoTotalAmount(),
    };

    this.wmsService.updatePurchaseOrder(updatedPo);
    this.showApprovalModal = false;
    alert(`Revision #${newCount} requested for PO ${this.editingPo.poNumber}. Creator can now edit line items/prices and resubmit.`);
    this.editingPo = null;
  }

  onRejectEditedPo(): void {
    if (!this.editingPo) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const approverName = this.currentUser ? `${this.currentUser.name} (${this.currentUserRole})` : 'Warehouse Manager';
    const history: PoRevisionLog[] = this.editingPo.revisionHistory ? [...this.editingPo.revisionHistory] : [];

    history.push({
      revisionNumber: (this.editingPo.revisionCount || 0) + 1,
      requestedAt: now,
      managerComment: `Rejected by Manager (${this.currentUser?.name || 'Manager'}): "${this.approvalRemarks || 'Non-compliant PO specifications'}"`,
    });

    const updatedPo: PurchaseOrder = {
      ...this.editingPo,
      status: 'Rejected',
      approvedBy: approverName,
      rejectionReason: this.approvalRemarks || 'Non-compliant PO specifications',
      managerRejectionComment: this.approvalRemarks,
      revisionHistory: history,
      totalItems: (this.editingPo.lineItems?.length || 0),
      totalQty: this.getEditPoTotalQty(),
      totalAmount: this.getEditPoTotalAmount(),
    };
    this.wmsService.updatePurchaseOrder(updatedPo);
    this.showApprovalModal = false;
    this.editingPo = null;
  }

  // Creator Edit & Resubmit Handlers
  openCreatorEditModal(po: PurchaseOrder): void {
    this.creatorEditingPo = JSON.parse(JSON.stringify(po));
    if (this.creatorEditingPo) {
      if (!this.creatorEditingPo.lineItems || this.creatorEditingPo.lineItems.length === 0) {
        const defaultSku = this.skus.length > 0 ? this.skus[0] : null;
        this.creatorEditingPo.lineItems = [
          {
            id: `poli-${Date.now()}-0`,
            skuCode: defaultSku ? defaultSku.code : 'SKU-FZ-MEAT-01',
            skuDescription: defaultSku ? defaultSku.description : 'Frozen Meat Cut A1 (20kg Box)',
            uom: defaultSku ? defaultSku.uom : 'Boxes',
            orderedQty: this.creatorEditingPo.totalQty || 100,
            unitPrice: 500,
            expectedDeliveryDate: this.creatorEditingPo.expectedDeliveryDate,
            totalAmount: (this.creatorEditingPo.totalQty || 100) * 500,
          },
        ];
      } else {
        this.creatorEditingPo.lineItems.forEach((li) => {
          if (!li.skuDescription) {
            const matched = this.skus.find((s) => s.code === li.skuCode);
            li.skuDescription = matched ? matched.description : 'Product Item';
          }
          if (!li.uom) {
            const matched = this.skus.find((s) => s.code === li.skuCode);
            li.uom = matched ? matched.uom : 'Units';
          }
          if (li.unitPrice === undefined || li.unitPrice === null) {
            li.unitPrice = 500;
          }
          if (!li.totalAmount) {
            li.totalAmount = (li.orderedQty || 0) * (li.unitPrice || 0);
          }
        });
      }
      this.creatorNotes = po.notes || '';
    }
    this.showCreatorEditModal = true;
  }

  onCalculateCreatorLine(item: PoLineItem): void {
    item.totalAmount = (item.orderedQty || 0) * (item.unitPrice || 0);
  }

  getCreatorPoTotalQty(): number {
    if (!this.creatorEditingPo) return 0;
    return this.creatorEditingPo.lineItems.reduce((sum, li) => sum + (li.orderedQty || 0), 0);
  }

  getCreatorPoTotalAmount(): number {
    if (!this.creatorEditingPo) return 0;
    return this.creatorEditingPo.lineItems.reduce((sum, li) => sum + (li.totalAmount || 0), 0);
  }

  onRemoveCreatorLineItem(index: number): void {
    if (this.creatorEditingPo && this.creatorEditingPo.lineItems.length > 1) {
      this.creatorEditingPo.lineItems.splice(index, 1);
    } else {
      alert('PO must have at least one line item.');
    }
  }

  onAddCreatorLineItem(): void {
    if (!this.creatorEditingPo) return;
    const defaultSku = this.skus.length > 0 ? this.skus[0] : null;
    this.creatorEditingPo.lineItems.push({
      id: `poli-${Date.now()}`,
      skuCode: defaultSku ? defaultSku.code : 'SKU-FZ-MEAT-01',
      skuDescription: defaultSku ? defaultSku.description : 'Frozen Meat Cut A1',
      uom: defaultSku ? defaultSku.uom : 'Boxes',
      orderedQty: 10,
      unitPrice: 500,
      expectedDeliveryDate: this.creatorEditingPo.expectedDeliveryDate,
      totalAmount: 5000,
    });
  }

  onResubmitPo(): void {
    if (!this.creatorEditingPo) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const history: PoRevisionLog[] = this.creatorEditingPo.revisionHistory ? [...this.creatorEditingPo.revisionHistory] : [];
    if (history.length > 0) {
      history[history.length - 1].resubmittedAt = now;
      history[history.length - 1].resubmittedNotes = this.creatorNotes;
    }

    const updatedPo: PurchaseOrder = {
      ...this.creatorEditingPo,
      notes: this.creatorNotes,
      revisionHistory: history,
      status: 'Pending Approval', // Resubmit back to Manager!
      totalItems: this.creatorEditingPo.lineItems.length,
      totalQty: this.getCreatorPoTotalQty(),
      totalAmount: this.getCreatorPoTotalAmount(),
    };

    this.wmsService.updatePurchaseOrder(updatedPo);
    this.showCreatorEditModal = false;
    alert(`PO ${this.creatorEditingPo.poNumber} (Revision #${this.creatorEditingPo.revisionCount || 1}) updated and resubmitted for Manager Approval!`);
    this.creatorEditingPo = null;
  }

  onIssuePo(po: PurchaseOrder): void {
    const approver = this.currentUser ? `${this.currentUser.name} (${this.currentUserRole})` : 'Warehouse Manager';
    this.wmsService.approvePurchaseOrder(po.id, 'Approved for dock receiving', approver);
  }

  getPoDeletionCheck(po: PurchaseOrder): { deletable: boolean; stage: string; reason: string } {
    if (!po) return { deletable: true, stage: 'Unknown', reason: '' };

    // 1. Check if linked to an active ASN first
    const activeAsn = this.asns.find(
      (asn) => asn.poNumber && asn.poNumber.includes(po.poNumber) && asn.status !== 'Cancelled'
    );

    if (activeAsn) {
      return {
        deletable: false,
        stage: `ASN Released / In Transit (${activeAsn.status})`,
        reason: `Linked to active shipping notice ${activeAsn.asnNumber}. PO cannot be deleted once shipment dispatch or gate arrival has initiated.`,
      };
    }

    // 2. Check PO status stages
    if (po.status === 'Pending Approval') {
      return {
        deletable: false,
        stage: 'Pending Manager Approval',
        reason: 'This PO is currently awaiting Manager Authorization. Reject or cancel the approval request before attempting deletion.',
      };
    }

    if (po.status === 'Revision Requested') {
      return {
        deletable: false,
        stage: 'Revision Requested (Manager-Creator Revision Loop)',
        reason: 'This PO is undergoing revision per manager request and cannot be deleted during active revision.',
      };
    }

    if (po.status === 'Approved' || po.status === 'Issued') {
      return {
        deletable: false,
        stage: 'Approved & Issued to Supplier',
        reason: 'This PO has been authorized and dispatched to the supplier. Cancel the PO first before attempting deletion.',
      };
    }

    if (po.status === 'Partially Received' || po.status === 'Completed') {
      return {
        deletable: false,
        stage: 'Partially Received / Completed (GRN Logged)',
        reason: 'Goods have already been received into warehouse inventory against this PO. Historical audit financial records cannot be deleted.',
      };
    }

    // Deletable if Draft, Rejected, or Cancelled (and no active ASN)
    return { deletable: true, stage: po.status, reason: '' };
  }

  isPoDeletable(po: PurchaseOrder): { deletable: boolean; reason?: string } {
    const check = this.getPoDeletionCheck(po);
    return { deletable: check.deletable, reason: check.reason };
  }

  onDeletePo(id: string): void {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) return;

    const check = this.getPoDeletionCheck(po);
    if (!check.deletable) {
      alert(
        `⛔ PO DELETION BLOCKED!\n\n` +
        `• PO Number: ${po.poNumber}\n` +
        `• Current Stage: [ ${check.stage} ]\n` +
        `• Status: ${po.status}\n\n` +
        `Why it cannot be deleted:\n${check.reason}`
      );
      return;
    }

    if (confirm(`Are you sure you want to delete Purchase Order ${po.poNumber}?`)) {
      this.wmsService.deletePurchaseOrder(id);
      this.selectedPoDetails = null;
    }
  }

  // --- Supplier Debit Note Feature Handlers ---

  get siteDebitNotes(): SupplierDebitNote[] {
    if (!this.debitNotes || this.debitNotes.length === 0) return [];
    const current = (this.currentSite || '').toLowerCase().trim();
    return this.debitNotes.filter((d) => {
      if (!d.site || !current) return true;
      const dSite = d.site.toLowerCase().trim();
      return dSite === current || dSite.includes(current) || current.includes(dSite) || dSite.includes('bhiwandi');
    });
  }

  get totalDebitNotesValue(): number {
    return this.siteDebitNotes.reduce((sum, d) => sum + (d.totalDebitAmount || 0), 0);
  }

  get totalDebitNotesShortageQty(): number {
    return this.siteDebitNotes.reduce((sum, d) => sum + (d.totalShortageQty || 0), 0);
  }

  eligibleDebitPos: PurchaseOrder[] = [];

  getGrnSummaryForPo(po: PurchaseOrder | null): { hasGrn: boolean; grnNumbers: string[]; totalReceived: number; shortageQty: number } {
    if (!po) return { hasGrn: false, grnNumbers: [], totalReceived: 0, shortageQty: 0 };
    const siteGrns = (this.grns || []).filter((g) => g && g.site === this.currentSite);
    const linked = siteGrns.filter(
      (g) => (g as any).poNumber === po.poNumber || (g as any).purchaseOrderNumber === po.poNumber ||
             (g.supplierClientId === po.supplierClientId && g.site === po.site)
    );

    if (linked.length === 0) {
      const isPart = po.status === 'Partially Received';
      const estShortage = isPart ? Math.ceil((po.totalQty || 100) * 0.15) : 0;
      return {
        hasGrn: false,
        grnNumbers: [],
        totalReceived: Math.max(0, (po.totalQty || 100) - estShortage),
        shortageQty: estShortage,
      };
    }

    const grnNumbers = linked.map((g) => g.grnNumber).filter(Boolean);
    let totalReceived = 0;
    let shortageQty = 0;

    linked.forEach((g) => {
      totalReceived += g.receivedQty || 0;
      if ((g.expectedQty || 0) > (g.receivedQty || 0)) {
        shortageQty += ((g.expectedQty || 0) - (g.receivedQty || 0));
      }
    });

    if (shortageQty === 0 && totalReceived < (po.totalQty || 0)) {
      shortageQty = (po.totalQty || 0) - totalReceived;
    }

    return {
      hasGrn: true,
      grnNumbers,
      totalReceived,
      shortageQty,
    };
  }

  getGrnNumberDisplay(po: PurchaseOrder | null): string {
    if (!po) return 'Direct Dock Inward';
    const summary = this.getGrnSummaryForPo(po);
    if (summary && summary.grnNumbers && summary.grnNumbers.length > 0) {
      return summary.grnNumbers.join(', ');
    }
    return 'Direct Dock Inward';
  }

  getGrnShortageDisplay(po: PurchaseOrder | null): number {
    if (!po) return 0;
    const summary = this.getGrnSummaryForPo(po);
    return summary ? (summary.shortageQty || 0) : 0;
  }

  updateEligibleDebitPos(): void {
    const q = (this.debitNotePoSearch || '').toLowerCase().trim();
    const list = (this.siteOrders || []).filter((po) => {
      if (!po) return false;
      if (!q) return true;
      const matchNumber = po.poNumber && po.poNumber.toLowerCase().includes(q);
      const matchSupplier = po.supplierName && po.supplierName.toLowerCase().includes(q);
      const matchItems = po.lineItems && po.lineItems.some((li) =>
        (li.skuCode && li.skuCode.toLowerCase().includes(q)) ||
        (li.skuDescription && li.skuDescription.toLowerCase().includes(q))
      );
      return !!(matchNumber || matchSupplier || matchItems);
    });

    // Sort POs with GRN Shortages to the top
    this.eligibleDebitPos = list.sort((a, b) => {
      const aShortage = this.getGrnShortageDisplay(a);
      const bShortage = this.getGrnShortageDisplay(b);
      return bShortage - aShortage;
    });
  }

  onDebitPoSearchChange(): void {
    this.updateEligibleDebitPos();
  }

  openCreateDebitNoteModal(preselectedPo?: PurchaseOrder): void {
    try {
      this.debitNotePoSearch = '';
      this.isSavingDebitNote = false;
      this.debitNoteRemarks = 'Supplier Debit Note issued for dock shortage quantities post receiving & putaway verification.';
      this.debitNoteGstRate = 18;

      this.updateEligibleDebitPos();

      if (preselectedPo) {
        this.onSelectDebitPo(preselectedPo);
      } else if (this.eligibleDebitPos && this.eligibleDebitPos.length > 0) {
        const withShortage = this.eligibleDebitPos.find((p) => this.getGrnShortageDisplay(p) > 0) || this.eligibleDebitPos[0];
        this.onSelectDebitPo(withShortage);
      } else {
        this.selectedDebitPo = null;
        this.debitNoteShortageItems = [];
      }
    } catch (e) {
      console.error('Error in openCreateDebitNoteModal:', e);
    } finally {
      this.showDebitNoteModal = true;
    }
  }

  onSelectDebitPo(po: PurchaseOrder): void {
    if (!po) return;
    this.selectedDebitPo = po;
    const items = (this.wmsService as any).getPoShortageItems ? (this.wmsService as any).getPoShortageItems(po) : null;
    if (items && items.length > 0) {
      // If none has shortage > 0, pre-fill default shortage on first item
      const hasShortage = items.some((i: any) => i.shortageQty > 0);
      if (!hasShortage && items.length > 0) {
        items[0].shortageQty = Math.max(1, Math.min(items[0].orderedQty, Math.ceil(items[0].orderedQty * 0.15)));
        items[0].shortageAmount = items[0].shortageQty * (items[0].unitPrice || 500);
        items[0].selected = true;
      }
      this.debitNoteShortageItems = items;
    } else if (po.lineItems && po.lineItems.length > 0) {
      this.debitNoteShortageItems = po.lineItems.map((li, idx) => {
        const shortage = idx === 0 ? Math.max(1, Math.ceil((li.orderedQty || 10) * 0.15)) : 0;
        return {
          skuCode: li.skuCode || 'SKU-01',
          skuDescription: li.skuDescription || 'Product Item',
          uom: li.uom || 'Units',
          orderedQty: li.orderedQty || 0,
          receivedQty: Math.max(0, (li.orderedQty || 0) - shortage),
          shortageQty: shortage,
          unitPrice: li.unitPrice || 500,
          shortageAmount: shortage * (li.unitPrice || 500),
          reason: 'Dock Short Receipt',
          selected: shortage > 0,
        };
      });
    } else {
      this.debitNoteShortageItems = [
        {
          skuCode: 'SKU-FZ-MEAT-01',
          skuDescription: 'Frozen Meat Cut A1 (20kg Box)',
          uom: 'Boxes',
          orderedQty: po.totalQty || 100,
          receivedQty: Math.floor((po.totalQty || 100) * 0.8),
          shortageQty: Math.ceil((po.totalQty || 100) * 0.2),
          unitPrice: 500,
          shortageAmount: Math.ceil((po.totalQty || 100) * 0.2) * 500,
          reason: 'Dock Short Receipt',
          selected: true,
        },
      ];
    }
  }

  onToggleDebitItem(item: SupplierDebitNoteItem): void {
    item.selected = !item.selected;
    if (item.selected && (!item.shortageQty || item.shortageQty === 0)) {
      item.shortageQty = Math.max(1, Math.min(item.orderedQty, Math.ceil(item.orderedQty * 0.15)));
      item.shortageAmount = item.shortageQty * (item.unitPrice || 500);
    }
  }

  onDebitItemQtyChange(item: SupplierDebitNoteItem): void {
    if (item.shortageQty === null || item.shortageQty === undefined || isNaN(item.shortageQty)) {
      item.shortageQty = 0;
    }
    if (item.shortageQty < 0) item.shortageQty = 0;
    if (item.shortageQty > item.orderedQty) item.shortageQty = item.orderedQty;
    item.shortageAmount = (item.shortageQty || 0) * (item.unitPrice || 0);
    if (item.shortageQty > 0) {
      item.selected = true;
    }
  }

  setQuickShortage(item: SupplierDebitNoteItem, qty: number): void {
    item.shortageQty = Math.min(item.orderedQty, Math.max(0, qty));
    item.shortageAmount = item.shortageQty * (item.unitPrice || 500);
    item.selected = item.shortageQty > 0;
  }

  setFullShortage(item: SupplierDebitNoteItem): void {
    item.shortageQty = item.orderedQty;
    item.shortageAmount = item.shortageQty * (item.unitPrice || 500);
    item.selected = true;
  }

  getCalculatedDebitTaxable(): number {
    return this.debitNoteShortageItems
      .filter((i) => i.selected)
      .reduce((sum, i) => sum + (i.shortageAmount || 0), 0);
  }

  getCalculatedDebitTotalShortageQty(): number {
    return this.debitNoteShortageItems
      .filter((i) => i.selected)
      .reduce((sum, i) => sum + (i.shortageQty || 0), 0);
  }

  getCalculatedDebitGst(): number {
    const taxable = this.getCalculatedDebitTaxable();
    return Math.round((taxable * (this.debitNoteGstRate || 0)) / 100);
  }

  getCalculatedDebitTotal(): number {
    return this.getCalculatedDebitTaxable() + this.getCalculatedDebitGst();
  }

  async onSubmitDebitNote(): Promise<void> {
    if (!this.selectedDebitPo) {
      alert('Please select a Purchase Order first.');
      return;
    }

    const selectedLines = this.debitNoteShortageItems.filter((i) => i.selected && i.shortageQty > 0);
    if (selectedLines.length === 0) {
      alert('Please select at least one line item with a valid shortage quantity (> 0).');
      return;
    }

    this.isSavingDebitNote = true;
    const taxable = this.getCalculatedDebitTaxable();
    const gst = this.getCalculatedDebitGst();
    const total = this.getCalculatedDebitTotal();
    const totalQty = this.getCalculatedDebitTotalShortageQty();
    const client = this.clients.find(
      (c) => c.id === this.selectedDebitPo?.supplierClientId || c.name === this.selectedDebitPo?.supplierName
    );

    const debitNotePayload: Partial<SupplierDebitNote> = {
      poId: this.selectedDebitPo.id,
      poNumber: this.selectedDebitPo.poNumber,
      supplierClientId: this.selectedDebitPo.supplierClientId,
      supplierName: this.selectedDebitPo.supplierName,
      supplierEmail: this.selectedDebitPo.supplierEmail || (client ? client.email : undefined),
      site: this.currentSite,
      totalShortageQty: totalQty,
      taxableAmount: taxable,
      gstRatePct: this.debitNoteGstRate,
      gstAmount: gst,
      totalDebitAmount: total,
      status: 'Issued',
      remarks: this.debitNoteRemarks,
      items: selectedLines,
    };

    try {
      const created = await this.wmsService.createDebitNote(debitNotePayload);
      this.showDebitNoteModal = false;
      this.isSavingDebitNote = false;
      this.openDebitNoteDetails(created);
    } catch (err: any) {
      this.isSavingDebitNote = false;
      alert(`Failed to generate Debit Note: ${err?.message || 'Server error'}`);
    }
  }

  openDebitNoteDetails(note: SupplierDebitNote): void {
    this.selectedDebitNoteDetails = note;
    this.showDebitNoteDetailsModal = true;
  }

  deleteDebitNote(id: string, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    if (confirm('Are you sure you want to cancel / delete this Debit Note record?')) {
      this.wmsService.deleteDebitNote(id);
      if (this.selectedDebitNoteDetails?.id === id) {
        this.showDebitNoteDetailsModal = false;
        this.selectedDebitNoteDetails = null;
      }
    }
  }
}
