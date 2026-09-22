import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { GrnItem, GrnLineItem, SiteName, ClientCompany, SkuItem, PurchaseOrder, AsnNotice } from '../../core/models/wms.types';

export interface GrnReceivingItemRow {
  selected: boolean;
  poLineItemId?: string;
  skuCode: string;
  description: string;
  uom: string;
  expectedQty: number;
  receivedQty: number;
  damagedQty?: number;
  damageType?: string;
  damageProofUrls?: string[];
  lot: string;
  expiry: string;
}

export interface QcInspectionItemRow {
  id: string;
  skuCode: string;
  description: string;
  receivedQty: number;
  damagedQty?: number;
  damageType?: string;
  damageProofUrls?: string[];
  lot: string;
  expiry: string;
  qcStatus: 'Passed' | 'Failed' | 'Hold';
  qcRemarks: string;
}

@Component({
  selector: 'app-inbound-grn',
  standalone: false,
  templateUrl: './inbound-grn.component.html',
  styleUrl: './inbound-grn.component.css',
})
export class InboundGrnComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteGrns: GrnItem[] = [];
  clients: ClientCompany[] = [];
  skus: SkuItem[] = [];

  // Active Inbound Receiving Dock Selection
  selectedGateNumber = 'Dock 03 (East Cargo Dock)';
  availableGates: string[] = [
    'Dock 01 (North Unloading Dock)',
    'Dock 02 (South Unloading Dock)',
    'Dock 03 (East Cargo Dock)',
    'Dock 04 (Express Ramp Dock)',
  ];

  // Gate-Arrived ASNs and POs assigned strictly to selectedGateNumber
  gateArrivedAsns: AsnNotice[] = [];
  siteAsns: AsnNotice[] = [];
  availablePos: PurchaseOrder[] = [];
  selectedAsnId = '';

  showGrnModal = false;
  showDebitNoteBanner = false;

  // Manager Variance Verification Modal State (Shortage / Excess Approval Gate)
  showVarianceModal = false;
  selectedGrnForVariance: GrnItem | null = null;

  // Damage Report Modal State
  showDamageModal = false;
  damageModalRow: GrnReceivingItemRow | null = null;
  damageModalQty = 0;
  damageModalType = '';
  damageModalProofs: string[] = [];
  damageTypes = ['Broken Packaging', 'Spoiled / Rotten', 'Water Damage', 'Temperature Excursion', 'Other'];
  varianceManagerRemarks = 'Variance verified against physical tally & delivery guide. Approved for QC release.';

  // Quality Check Modal State
  showQcModal = false;
  selectedGrnForQc: GrnItem | null = null;
  qcRemarksInput = 'Individual line item inspection completed. Automated zone routing configured.';
  qcLineItems: QcInspectionItemRow[] = [];

  // QC Damage Proof Modal State
  showProofModal = false;
  proofModalItem: QcInspectionItemRow | null = null;

  // GRN Summary Report Modal State
  showGrnReportModal = false;
  submittedGrnReport: GrnItem | null = null;

  // Supplier Email Dispatch Modal State
  showEmailModal = false;
  sentGrnEmailDetails: {
    grnNumber: string;
    supplierName: string;
    supplierEmail: string;
    sentAt: string;
    skuCount: number;
    totalReceivedQty: number;
    damagedQty: number;
    remarks: string;
  } | null = null;

  // Header Intake Form Controls
  selectedPoId = '';
  selectedPo: PurchaseOrder | null = null;
  selectedClient = 'cli-01';
  dock = 'Dock 01 (Frozen)';
  transportCompany = 'Apex Cold Logistics';
  truckPlate = 'MH-04-AB-9988';
  cargoType: 'Own Fleet' | 'Third-Party Carrier' | 'Rail Freight' = 'Third-Party Carrier';

  // Dynamic Inbound Line Items Table
  grnLineItems: GrnReceivingItemRow[] = [];

  totalExpectedQty = 0;
  totalReceivedQty = 0;

  constructor(public wmsService: WmsService) { }

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.grns$.subscribe(() => this.updateData());
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
    this.wmsService.skus$.subscribe((s) => (this.skus = s));
    this.wmsService.purchaseOrders$.subscribe(() => this.updateData());
    this.wmsService.asns$.subscribe(() => this.updateData());
  }

  openPoModule(): void {
    this.wmsService.setActiveModuleId(25);
  }

  openDispositionModule(): void {
    this.wmsService.setQcActiveTab('quarantine');
    this.wmsService.setActiveModuleId(26);
  }

  openQcInspectionScreen(grn?: GrnItem): void {
    if (grn) {
      this.wmsService.setSelectedQcGrnId(grn.id);
    }
    this.wmsService.setQcActiveTab('inbound-qc');
    this.wmsService.setActiveModuleId(26);
  }

  selectedAsn: AsnNotice | null = null;
  asnAssociatedPos: PurchaseOrder[] = [];

  updateData(): void {
    const allGrns = this.wmsService.grns.filter((g) => g.site === this.currentSite);

    // 1. Filter GRN table records for current site
    this.siteGrns = allGrns;

    // 2. Find ALL active ASNs for this site
    this.siteAsns = this.wmsService.asns.filter(
      (asn) =>
        (asn.destinationSite === this.currentSite || (asn as any).site === this.currentSite) &&
        asn.status !== 'Cancelled'
    );
    this.gateArrivedAsns = this.siteAsns.filter((asn) => asn.status === 'Arrived at Gate');

    // 3. Filter available POs: show ALL active/approved POs for current site!
    this.availablePos = this.wmsService.purchaseOrders.filter(
      (p) =>
        p.site === this.currentSite &&
        p.status !== 'Completed' &&
        p.status !== 'Cancelled' &&
        p.status !== 'Draft'
    );
  }

  onGateChange(): void {
    this.updateData();
    if (this.availablePos.length > 0) {
      this.selectedPoId = this.availablePos[0].id;
      this.onPoSelect();
    } else {
      this.selectedPoId = '';
      this.initDefaultManualRows();
    }
  }

  openCreateGrnModal(): void {
    this.updateData();
    this.showGrnModal = true;
    if (this.availablePos.length > 0) {
      this.selectedPoId = this.availablePos[0].id;
      this.onPoSelect();
    } else {
      this.selectedPoId = '';
      this.initDefaultManualRows();
    }
  }

  getLinkedAsn(po: PurchaseOrder): AsnNotice | undefined {
    if (!po) return undefined;
    return this.wmsService.asns.find(
      (a) => a.poNumber && a.poNumber.includes(po.poNumber) && a.status !== 'Cancelled'
    );
  }

  onPoSelect(): void {
    if (this.selectedPoId === 'MULTIPLE') return;

    if (!this.selectedPoId) {
      this.selectedPo = null;
      this.selectedAsn = null;
      this.asnAssociatedPos = [];
      this.initDefaultManualRows();
      return;
    }

    const foundPo = this.availablePos.find((p) => p.id === this.selectedPoId);
    if (foundPo) {
      this.selectedPo = foundPo;
      this.selectedClient = foundPo.supplierClientId;

      // Auto-fill carrier & truck from any linked ASN for this PO
      const linkedAsn = this.getLinkedAsn(foundPo);
      if (linkedAsn) {
        this.selectedAsn = linkedAsn;
        this.selectedAsnId = linkedAsn.id;
        if (linkedAsn.carrierName) this.transportCompany = linkedAsn.carrierName;
        if (linkedAsn.truckPlateNumber) this.truckPlate = linkedAsn.truckPlateNumber;
        if (linkedAsn.assignedGateNumber) this.dock = linkedAsn.assignedGateNumber;

        const rawPoNums = linkedAsn.poNumber
          ? linkedAsn.poNumber.split(',').map((s) => s.trim().toLowerCase())
          : [];
        this.asnAssociatedPos = this.availablePos.filter((p) =>
          rawPoNums.some((num) => num && p.poNumber.toLowerCase().includes(num))
        );
        if (!this.asnAssociatedPos.some((p) => p.id === foundPo.id)) {
          this.asnAssociatedPos.unshift(foundPo);
        }
      } else {
        this.selectedAsn = null;
        this.asnAssociatedPos = [foundPo];
      }

      // Load single or multiple PO line items into GRN intake table
      this.grnLineItems = foundPo.lineItems.map((item, idx) => ({
        selected: true,
        poLineItemId: item.id,
        skuCode: item.skuCode,
        description: item.skuDescription,
        uom: item.uom,
        expectedQty: item.orderedQty,
        receivedQty: item.orderedQty,
        damagedQty: 0,
        lot: `LOT-20260902-0${idx + 1}`,
        expiry: '2026-12-31',
      }));

      this.calculateTotals();
    }
  }

  onAsnSelect(): void {
    if (!this.selectedAsnId) {
      this.selectedAsn = null;
      this.asnAssociatedPos = [];
      return;
    }

    const foundAsn = this.siteAsns.find((a) => a.id === this.selectedAsnId);
    if (foundAsn) {
      this.selectedAsn = foundAsn;
      if (foundAsn.carrierName) this.transportCompany = foundAsn.carrierName;
      if (foundAsn.truckPlateNumber) this.truckPlate = foundAsn.truckPlateNumber;
      if (foundAsn.assignedGateNumber) this.dock = foundAsn.assignedGateNumber;
      if (foundAsn.supplierClientId) this.selectedClient = foundAsn.supplierClientId;

      // Extract all PO numbers associated with this ASN (comma-separated or single)
      const rawPoNums = foundAsn.poNumber
        ? foundAsn.poNumber.split(',').map((s) => s.trim().toLowerCase())
        : [];

      this.asnAssociatedPos = this.availablePos.filter((p) =>
        rawPoNums.some((num) => num && p.poNumber.toLowerCase().includes(num))
      );

      if (this.asnAssociatedPos.length > 1) {
        this.selectedPoId = 'MULTIPLE';
        this.selectedPo = null;
      } else if (this.asnAssociatedPos.length === 1) {
        this.selectedPoId = this.asnAssociatedPos[0].id;
        this.selectedPo = this.asnAssociatedPos[0];
      } else {
        this.selectedPoId = '';
        this.selectedPo = null;
      }

      // Populate GRN Line Items from ASN line items (if available) or combined PO line items
      if (foundAsn.items && foundAsn.items.length > 0) {
        this.grnLineItems = foundAsn.items.map((item, idx) => ({
          selected: true,
          poLineItemId: item.id,
          skuCode: item.skuCode,
          description: item.skuDescription,
          uom: item.uom,
          expectedQty: item.shippedQty,
          receivedQty: item.shippedQty,
          damagedQty: 0,
          lot: item.lotNumber || `LOT-20260902-0${idx + 1}`,
          expiry: item.expiryDate || '2026-12-31',
        }));
      } else if (this.asnAssociatedPos.length > 0) {
        const combinedRows: GrnReceivingItemRow[] = [];
        this.asnAssociatedPos.forEach((po) => {
          po.lineItems.forEach((item, idx) => {
            combinedRows.push({
              selected: true,
              poLineItemId: item.id,
              skuCode: item.skuCode,
              description: item.skuDescription,
              uom: item.uom,
              expectedQty: item.orderedQty,
              receivedQty: item.orderedQty,
              damagedQty: 0,
              lot: `LOT-20260902-${po.poNumber.slice(-4)}-0${idx + 1}`,
              expiry: '2026-12-31',
            });
          });
        });
        this.grnLineItems = combinedRows;
      } else {
        this.initDefaultManualRows();
      }

      this.calculateTotals();
    }
  }

  selectAllItems(status: boolean): void {
    this.grnLineItems.forEach((row) => (row.selected = status));
    this.calculateTotals();
  }

  setFullQty(row: GrnReceivingItemRow): void {
    row.selected = true;
    row.receivedQty = row.expectedQty;
    this.calculateTotals();
  }

  setZeroQty(row: GrnReceivingItemRow): void {
    row.receivedQty = 0;
    this.calculateTotals();
  }

  incrementQty(row: GrnReceivingItemRow, delta: number): void {
    const next = (row.receivedQty || 0) + delta;
    row.receivedQty = next < 0 ? 0 : next;
    if (row.receivedQty > 0) {
      row.selected = true;
    }
    this.calculateTotals();
  }

  getItemVarianceText(row: GrnReceivingItemRow): string {
    if (!row.selected || row.receivedQty === 0) return 'Excluded';
    const diff = (row.receivedQty || 0) - (row.expectedQty || 0);
    if (diff === 0) return 'Full Match';
    if (diff < 0) return `Shortage (${diff} ${row.uom})`;
    return `Overage (+${diff} ${row.uom})`;
  }

  getItemVarianceBadgeClass(row: GrnReceivingItemRow): string {
    if (!row.selected || row.receivedQty === 0) return 'badge-gray';
    const diff = (row.receivedQty || 0) - (row.expectedQty || 0);
    if (diff === 0) return 'badge-green';
    if (diff < 0) return 'badge-red';
    return 'badge-amber';
  }

  initDefaultManualRows(): void {
    const defaultSku = this.skus.length > 0 ? this.skus[0] : null;
    this.grnLineItems = [
      {
        selected: true,
        skuCode: defaultSku ? defaultSku.code : 'SKU-FZ-MEAT-01',
        description: defaultSku ? defaultSku.description : 'Frozen Meat Cut A1',
        uom: defaultSku ? defaultSku.uom : 'Boxes',
        expectedQty: 100,
        receivedQty: 90,
        damagedQty: 0,
        lot: 'LOT-20260804-01',
        expiry: '2026-11-30',
      },
    ];
    this.calculateTotals();
  }

  onAddManualRow(): void {
    const defaultSku = this.skus.length > 0 ? this.skus[0] : null;
    this.grnLineItems.push({
      selected: true,
      skuCode: defaultSku ? defaultSku.code : 'SKU-DY-MILK-200M',
      description: defaultSku ? defaultSku.description : 'Pastuerized Milk Pack',
      uom: defaultSku ? defaultSku.uom : 'Crates',
      expectedQty: 50,
      receivedQty: 50,
      damagedQty: 0,
      lot: `LOT-20260804-${this.grnLineItems.length + 1}`,
      expiry: '2026-11-30',
    });
    this.calculateTotals();
  }

  onRemoveRow(index: number): void {
    if (this.grnLineItems.length > 1) {
      this.grnLineItems.splice(index, 1);
      this.calculateTotals();
    } else {
      alert('Inbound GRN receipt must contain at least one line item.');
    }
  }

  onSkuSelect(row: GrnReceivingItemRow): void {
    const foundSku = this.skus.find((s) => s.code === row.skuCode);
    if (foundSku) {
      row.description = foundSku.description;
      row.uom = foundSku.uom;
    }
  }

  openDamageModal(row: GrnReceivingItemRow): void {
    this.damageModalRow = row;
    this.damageModalQty = row.damagedQty || 0;
    this.damageModalType = row.damageType || '';
    this.damageModalProofs = row.damageProofUrls ? [...row.damageProofUrls] : [];
    this.showDamageModal = true;
  }

  onUploadDamageProof(event: any): void {
    if (event.target.files && event.target.files.length > 0) {
      this.damageModalProofs.push(event.target.files[0].name);
    }
  }

  removeDamageProof(index: number): void {
    this.damageModalProofs.splice(index, 1);
  }

  saveDamageReport(): void {
    if (this.damageModalRow) {
      this.damageModalRow.damagedQty = this.damageModalQty;
      this.damageModalRow.damageType = this.damageModalType;
      this.damageModalRow.damageProofUrls = [...this.damageModalProofs];
    }
    this.closeDamageModal();
  }

  closeDamageModal(): void {
    this.showDamageModal = false;
    this.damageModalRow = null;
  }

  calculateTotals(): void {
    const checkedRows = this.grnLineItems.filter((r) => r.selected);
    this.totalExpectedQty = checkedRows.reduce((sum, r) => sum + (r.expectedQty || 0), 0);
    this.totalReceivedQty = checkedRows.reduce((sum, r) => sum + (r.receivedQty || 0), 0);
    this.showDebitNoteBanner = this.totalReceivedQty < this.totalExpectedQty;
  }

  // Submit Inbound Receipt
  // If Received Qty !== Expected Qty (Shortage or Excess), set status to 'Pending Manager Verification'
  // If Received Qty === Expected Qty (Exact Match), set status directly to 'Pending QC'
  async onCreateGrn(): Promise<void> {
    const selectedRows = this.grnLineItems.filter((r) => r.selected);
    if (selectedRows.length === 0) {
      alert('Please check at least one line item to receive in this GRN.');
      return;
    }

    const clientObj = this.clients.find((c) => c.id === this.selectedClient);
    const hasVariance = this.totalReceivedQty !== this.totalExpectedQty;
    const hasDamage = selectedRows.some(r => r.damagedQty && r.damagedQty > 0);
    const initialQcStatus = hasVariance ? 'Pending Manager Verification' : 'Pending QC';
    const varianceTypeStr = this.totalReceivedQty < this.totalExpectedQty ? 'Shortage' : 'Excess/Overage';
    
    let initialRemarks = '';
    if (hasVariance) {
      initialRemarks += `⚠ ${varianceTypeStr} Variance Detected (Received ${this.totalReceivedQty} vs Expected ${this.totalExpectedQty}). Awaiting Manager Verification before QC release. `;
    }
    if (hasDamage) {
      initialRemarks += `[DAMAGE REPORTED] - Please check attached proofs. `;
    }

    const formattedLineItems = selectedRows.map((row, idx) => ({
      id: `gli-${Date.now()}-${idx}`,
      skuCode: row.skuCode,
      description: row.description,
      expectedQty: row.expectedQty,
      receivedQty: row.receivedQty,
      damagedQty: row.damagedQty || 0,
      damageType: row.damageType,
      damageProofUrls: row.damageProofUrls,
      lot: row.lot,
      expiry: row.expiry,
      visionStatus: (row.receivedQty < row.expectedQty ? 'Shortage' : row.receivedQty > row.expectedQty ? 'Overage' : 'Matched') as 'Pending' | 'Shortage' | 'Matched' | 'Overage',
      qcStatus: initialQcStatus as any,
      qcRemarks: initialRemarks.trim(),
    }));

    const grnPayload: Omit<GrnItem, 'id' | 'grnNumber'> = {
      date: `2026-08-04 ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      site: this.currentSite,
      supplierClientId: this.selectedClient,
      supplierName: clientObj ? clientObj.name : (this.selectedPo ? this.selectedPo.supplierName : 'Annapurna Frozen Foods'),
      transportCompany: this.transportCompany,
      truckPlate: this.truckPlate,
      cargoType: this.cargoType,
      dock: this.dock,
      assignedGateNumber: this.selectedGateNumber,
      skuCount: formattedLineItems.length,
      expectedQty: this.totalExpectedQty,
      receivedQty: this.totalReceivedQty,
      qcStatus: initialQcStatus,
      qcRemarks: initialRemarks,
      docStatus: 'Complete',
      overallStatus: 'In Progress',
      requiredDocs: [
        { name: 'Delivery Guide / Invoice', received: true, mandatory: true },
        { name: 'Cold Chain Temperature Log', received: true, mandatory: true },
        { name: 'Certificate of Analysis (COA)', received: true, mandatory: true },
      ],
      lineItems: formattedLineItems,
    };

    const createdGrn = await this.wmsService.addGrn(grnPayload);

    // Update Purchase Order status if PO was linked
    if (this.selectedPo) {
      const allPoItemsReceivedFull = selectedRows.every((r) => r.receivedQty >= r.expectedQty) && selectedRows.length === this.selectedPo.lineItems.length;
      const updatedStatus = allPoItemsReceivedFull ? 'Completed' : 'Partially Received';
      this.wmsService.updatePurchaseOrder({ ...this.selectedPo, status: updatedStatus });
    }

    // Update linked ASN status to 'Received & Docked'
    if (this.selectedPo) {
      const linkedAsn = this.wmsService.asns.find(
        (a) => a.poNumber === this.selectedPo?.poNumber && a.assignedGateNumber === this.selectedGateNumber
      );
      if (linkedAsn) {
        this.wmsService.updateAsn({ ...linkedAsn, status: 'Received & Docked' });
      }
    }

    this.showGrnModal = false;
    this.submittedGrnReport = createdGrn;
    this.showGrnReportModal = true;
  }

  openGrnReportModal(grn: GrnItem): void {
    this.submittedGrnReport = grn;
    this.showGrnReportModal = true;
  }

  closeGrnReportModal(): void {
    this.showGrnReportModal = false;
    this.submittedGrnReport = null;
  }

  printGrnReport(): void {
    window.print();
  }

  sendGrnEmailToSupplier(grnTarget?: GrnItem | null): void {
    const grn = grnTarget || this.submittedGrnReport;
    if (!grn) return;

    const client = this.clients.find((c) => c.id === grn.supplierClientId || c.name === grn.supplierName);
    const supplierEmail = grn.supplierEmail || (client && client.email ? client.email : 'orders@annapurna-foods.com');
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const damagedCount = grn.lineItems?.reduce((sum, item) => sum + (item.damagedQty || 0), 0) || 0;

    const updatedGrn: GrnItem = {
      ...grn,
      supplierEmail: supplierEmail,
      emailSent: true,
      emailSentAt: now,
    };

    this.wmsService.updateGrn(updatedGrn);

    if (this.submittedGrnReport && this.submittedGrnReport.id === grn.id) {
      this.submittedGrnReport = updatedGrn;
    }

    this.sentGrnEmailDetails = {
      grnNumber: grn.grnNumber,
      supplierName: grn.supplierName,
      supplierEmail: supplierEmail,
      sentAt: now,
      skuCount: grn.skuCount,
      totalReceivedQty: grn.receivedQty,
      damagedQty: damagedCount,
      remarks: grn.qcRemarks || 'GRN receipt copy verified & dispatched to vendor ledger.',
    };

    this.showEmailModal = true;
  }

  // Manager Variance Verification Handlers (Shortage / Excess Approval Gate)
  openVarianceVerificationModal(grn: GrnItem): void {
    this.selectedGrnForVariance = grn;
    this.varianceManagerRemarks = `Variance verified against supplier delivery invoice. Approved by Shift Manager for QC inspection.`;
    this.showVarianceModal = true;
  }

  onApproveVariance(): void {
    if (!this.selectedGrnForVariance) return;

    const updatedGrn: GrnItem = {
      ...this.selectedGrnForVariance,
      qcStatus: 'Pending QC',
      qcRemarks: this.varianceManagerRemarks,
    };

    this.wmsService.updateGrn(updatedGrn);
    this.showVarianceModal = false;
    this.selectedGrnForVariance = null;
  }

  onRejectVariance(): void {
    if (!this.selectedGrnForVariance) return;

    const updatedGrn: GrnItem = {
      ...this.selectedGrnForVariance,
      overallStatus: 'Mismatch',
      qcRemarks: 'Variance rejected by manager. Cargo recount required at dock.',
    };

    this.wmsService.updateGrn(updatedGrn);
    this.showVarianceModal = false;
    this.selectedGrnForVariance = null;
  }

  // Quality Check Inspection Handler
  openQcInspectionModal(grn: GrnItem): void {
    this.selectedGrnForQc = grn;
    this.qcLineItems = grn.lineItems.map((item) => ({
      id: item.id,
      skuCode: item.skuCode,
      description: item.description,
      receivedQty: item.receivedQty,
      damagedQty: item.damagedQty,
      damageType: item.damageType,
      damageProofUrls: item.damageProofUrls,
      lot: item.lot,
      expiry: item.expiry,
      qcStatus: (item.qcStatus === 'Failed' ? 'Failed' : item.qcStatus === 'Hold' ? 'Hold' : 'Passed') as 'Passed' | 'Failed' | 'Hold',
      qcRemarks: item.qcRemarks || 'Packaging intact, temperature verified.',
    }));
    this.qcRemarksInput = 'Individual line item inspection completed. Zone routing configured.';
    this.showQcModal = true;
  }

  onSetAllItemQc(status: 'Passed' | 'Failed' | 'Hold'): void {
    this.qcLineItems.forEach((row) => (row.qcStatus = status));
  }

  openProofModal(item: QcInspectionItemRow): void {
    this.proofModalItem = item;
    this.showProofModal = true;
  }

  closeProofModal(): void {
    this.showProofModal = false;
    this.proofModalItem = null;
  }

  getRouteDestinationText(item: QcInspectionItemRow): string {
    if (item.qcStatus === 'Passed') return '➡ Storage Rack (Blast A1 / Ambient)';
    if (item.qcStatus === 'Hold') return '➡ QC Hold Zone (Bin H-01)';
    return '➡ Quarantine Zone (Bin QZ-01-A)';
  }

  getRouteBadgeClass(item: QcInspectionItemRow): string {
    if (item.qcStatus === 'Passed') return 'badge-green';
    if (item.qcStatus === 'Hold') return 'badge-amber';
    return 'badge-red';
  }

  onSubmitIndividualQc(): void {
    if (!this.selectedGrnForQc) return;

    const updatedItems: GrnLineItem[] = this.qcLineItems.map((row) => ({
      id: row.id,
      skuCode: row.skuCode,
      description: row.description,
      expectedQty: row.receivedQty, // The previous expectedQty wasn't passed, defaulting to receivedQty for this mapping
      receivedQty: row.receivedQty,
      damagedQty: row.damagedQty,
      damageType: row.damageType,
      damageProofUrls: row.damageProofUrls,
      lot: row.lot,
      expiry: row.expiry,
      visionStatus: row.qcStatus === 'Failed' ? 'Shortage' : 'Matched',
      qcStatus: row.qcStatus,
      qcRemarks: row.qcRemarks,
    }));

    this.wmsService.updateGrnIndividualQc(this.selectedGrnForQc.id, updatedItems, this.qcRemarksInput);
    this.showQcModal = false;
  }
}
