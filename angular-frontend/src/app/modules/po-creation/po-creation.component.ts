import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { PurchaseOrder, PoLineItem, SiteName, ClientCompany, SkuItem, PoRevisionLog, AsnNotice, UserRole, UserProfile } from '../../core/models/wms.types';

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
  standalone: false,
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

  searchQuery = '';
  statusFilter = 'All';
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
  } | null = null;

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
    this.wmsService.purchaseOrders$.subscribe(() => this.updateData());
    this.wmsService.asns$.subscribe((a) => (this.asns = a));
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
    this.wmsService.skus$.subscribe((s) => {
      this.skus = s;
      if (this.lineItems.length === 0) {
        this.resetLineItemForm();
      }
    });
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

    this.totalPoValue = this.siteOrders.reduce((sum, p) => sum + p.totalAmount, 0);
    this.totalItemsCount = this.siteOrders.reduce((sum, p) => sum + p.totalQty, 0);
    this.pendingDeliveriesCount = this.siteOrders.filter(
      (p) => p.status === 'Approved' || p.status === 'Issued' || p.status === 'Partially Received'
    ).length;

    this.newStageCount = this.siteOrders.filter((p) => this.getPoMacroStage(p) === 'New').length;
    this.openStageCount = this.siteOrders.filter((p) => this.getPoMacroStage(p) === 'Open').length;
    this.closedStageCount = this.siteOrders.filter((p) => this.getPoMacroStage(p) === 'Closed').length;

    this.applyFilters();
  }

  applyFilters(): void {
    const query = this.searchQuery.toLowerCase().trim();
    this.filteredOrders = this.siteOrders.filter((po) => {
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

      return matchSearch && matchStatus;
    });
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
      alert('Please enter a valid Ordered Quantity.');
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
      status: status === 'Issued' ? 'Issued' : 'Draft',
      approvedBy: status === 'Issued' ? `${this.currentUser?.name || 'Manager'} (${this.currentUserRole})` : undefined,
      approvedAt: status === 'Issued' ? now : undefined,
      approvalRemarks: status === 'Issued' ? 'Approved upon creation.' : undefined,
      revisionCount: 0,
      revisionHistory: [
        {
          revisionNumber: 0,
          requestedAt: now,
          managerComment: `PO Created as ${status} by ${this.currentUser?.name || 'User'} (${this.currentUserRole})`,
        },
      ],
      totalItems: formattedItems.length,
      totalQty: formattedItems.reduce((sum, i) => sum + i.orderedQty, 0),
      totalAmount: formattedItems.reduce((sum, i) => sum + i.totalAmount, 0),
      lineItems: formattedItems,
    };

    this.wmsService.createPurchaseOrder(newPo);

    if (status === 'Issued') {
      this.wmsService.createAsnFromPo(newPo);
    }

    this.showCreateModal = false;
  }

  // Manager Approval Modal with Interactive Editing
  openApprovalModal(po: PurchaseOrder): void {
    if (!this.canApprovePo) {
      alert(`🔒 Access Restricted: PO Approval & Governance Review requires Warehouse Manager, Corporate, or Administrator role.\n\nYour active role is [${this.currentUserRole}].`);
      return;
    }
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

  onApproveEditedPo(): void {
    if (!this.editingPo) return;
    const client = this.clients.find((c) => c.id === this.editingPo?.supplierClientId || c.name === this.editingPo?.supplierName);
    const supplierEmail = this.editingPo.supplierEmail || (client && client.email ? client.email : 'orders@annapurna-foods.com');
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const history: PoRevisionLog[] = this.editingPo.revisionHistory ? [...this.editingPo.revisionHistory] : [];
    history.push({
      revisionNumber: (this.editingPo.revisionCount || 0) + 1,
      requestedAt: now,
      managerComment: `Approved by Manager (Rohit Sharma) — ${this.approvalRemarks || 'Compliant with procurement policy'}`,
    });

    const updatedPo: PurchaseOrder = {
      ...this.editingPo,
      status: 'Approved',
      approvedBy: 'Rohit Sharma (Manager)',
      approvedAt: now,
      approvalRemarks: this.approvalRemarks,
      revisionHistory: history,
      supplierEmail: supplierEmail,
      emailSent: true,
      emailSentAt: now,
      totalItems: (this.editingPo.lineItems?.length || 0),
      totalQty: this.getEditPoTotalQty(),
      totalAmount: this.getEditPoTotalAmount(),
    };

    this.wmsService.updatePurchaseOrder(updatedPo);

    // Show Automated Supplier Email Dispatch Modal
    this.sentEmailDetails = {
      poNumber: updatedPo.poNumber,
      supplierName: updatedPo.supplierName,
      supplierEmail: supplierEmail,
      sentAt: now,
      totalAmount: updatedPo.totalAmount,
      lineItems: updatedPo.lineItems,
    };
    this.showApprovalModal = false;
    this.editingPo = null;
    this.showEmailNotificationModal = true;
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
    const history: PoRevisionLog[] = this.editingPo.revisionHistory ? [...this.editingPo.revisionHistory] : [];

    history.push({
      revisionNumber: (this.editingPo.revisionCount || 0) + 1,
      requestedAt: now,
      managerComment: `Rejected by Manager (Rohit Sharma): "${this.approvalRemarks || 'Non-compliant PO specifications'}"`,
    });

    const updatedPo: PurchaseOrder = {
      ...this.editingPo,
      status: 'Rejected',
      approvedBy: 'Rohit Sharma (Manager)',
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
    this.wmsService.approvePurchaseOrder(po.id, 'Approved for dock receiving', 'Rohit Sharma (Manager)');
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
}
