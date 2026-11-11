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
import type { GrnItem, GrnLineItem, SiteName, ClientCompany, SkuItem, PurchaseOrder, AsnNotice, GrnPalletDetail, UserProfile } from '../../core/models/wms.types';
import { printPalletQrLabel, printLpnQrLabel } from '../../core/utils/qr-label-printer';

export interface GrnReceivingItemRow {
  selected: boolean;
  poLineItemId?: string;
  skuCode: string;
  description: string;
  uom: string;
  expectedQty: number;
  receivedQty: number;
  conversionFactor?: number;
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
  templateUrl: './inbound-grn.component.html',
  styleUrl: './inbound-grn.component.css',
})
export class InboundGrnComponent implements OnInit {
  getStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch (status) {
      case 'Passed':
      case 'Putaway Done':
        return 'success';
      case 'Pending QC':
      case 'Hold':
      case 'Pending Manager Verification':
        return 'warn';
      case 'Failed':
      case 'Quarantined':
        return 'danger';
      default:
        return 'info';
    }
  }
  currentSite: SiteName = 'CFS Bhiwandi';
  siteGrns: GrnItem[] = [];
  clients: ClientCompany[] = [];
  skus: SkuItem[] = [];

  // Search, Filter & Sort
  searchQuery = '';
  statusFilter = 'ALL';
  supplierFilter = 'ALL';
  dockFilter = 'ALL';
  suppliers: string[] = ['ALL'];
  uniqueDocks: string[] = ['ALL'];
  showFilterPopover = false;
  sortColumn: string = 'grnNumber';
  sortDirection: 'asc' | 'desc' = 'desc';

  get passedCount(): number {
    return this.siteGrns.filter((g) => g.qcStatus === 'Passed').length;
  }

  get holdCount(): number {
    return this.siteGrns.filter((g) => g.qcStatus === 'Hold' || g.qcStatus === 'Pending QC').length;
  }

  get failedCount(): number {
    return this.siteGrns.filter((g) => g.qcStatus === 'Failed' || g.overallStatus === 'Quarantined').length;
  }

  get pendingVerificationCount(): number {
    return this.siteGrns.filter((g) => g.qcStatus === 'Pending Manager Verification').length;
  }

  get totalSiteReceivedQty(): number {
    return this.siteGrns.reduce((sum, g) => sum + (g.receivedQty || 0), 0);
  }

  get totalSiteExpectedQty(): number {
    return this.siteGrns.reduce((sum, g) => sum + (g.expectedQty || 0), 0);
  }

  get openCrossDockDemandCount(): number {
    return this.wmsService.orders.filter(
      (o) => o.status === 'Unallocated' || o.status === 'In Progress' || o.status === 'Allocated'
    ).length;
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.searchQuery.trim()) count++;
    if (this.statusFilter !== 'ALL') count++;
    if (this.supplierFilter !== 'ALL') count++;
    if (this.dockFilter !== 'ALL') count++;
    return count;
  }

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  setStatusFilter(val: string): void {
    this.statusFilter = val;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.supplierFilter = 'ALL';
    this.dockFilter = 'ALL';
    this.searchQuery = '';
  }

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

  // Email Notification Modal State
  showEmailModal = false;
  selectedGrnForEmail: GrnItem | null = null;
  emailRecipient = '';
  isSendingEmail = false;
  emailResult: { success: boolean; message: string; durationMs?: number } | null = null;

  // Pallet Item Dimension & Unit Cost Modal State
  showPalletDimModal = false;
  selectedPalletForDim: GrnPalletDetail | null = null;
  selectedPalletIndex = -1;
  tempPalletDim = {
    unit_cost: 100,
    unit_length: 0.35,
    unit_width: 0.25,
    unit_height: 0.20,
    unit_weight: 10,
    unit_volume: 0.0175,
    applyToAllSameSku: true
  };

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

  // Pallet Configuration & Breakdown State
  createModalTab: 'manifest' | 'pallets' = 'manifest';
  palletCount = 4;
  palletType: 'Euro (1200x800mm)' | 'Industrial (1200x1000mm)' | 'Plastic Hygienic Pallet' | 'Wooden ISPM-15' | 'Custom' = 'Euro (1200x800mm)';
  palletHeightM = 1.6;
  palletGrossWeightKg = 850;
  stackability: 'Stackable (Max 2 Tiers)' | 'Non-Stackable (Fragile)' | 'Heavy Bottom Base Only' = 'Stackable (Max 2 Tiers)';
  targetTemperatureZone: 'Deep Freeze (-25°C to -18°C)' | 'Chilled (+2°C to +4°C)' | 'Controlled Ambient (+15°C to +25°C)' = 'Deep Freeze (-25°C to -18°C)';
  preAssignedZone = 'Blast Freezer A1';
  putawayStrategyDirective: 'FEFO (First-Expired-First-Out)' | 'FIFO (First-In-First-Out)' | 'Velocity Fast-Pick' = 'FEFO (First-Expired-First-Out)';
  hasTempLog = true;

  palletBreakdown: GrnPalletDetail[] = [];

  autoDistributePallets(): void {
    const selected = this.grnLineItems.filter((i) => i.selected);
    if (selected.length === 0 || this.totalReceivedQty <= 0) {
      this.palletBreakdown = [];
      this.palletCount = 0;
      return;
    }

    const pallets: GrnPalletDetail[] = [];
    let pCounter = 1;

    selected.forEach((item) => {
      const skuMatch = (this.skus || []).find((s) => s.code === item.skuCode);
      const factor = (item.conversionFactor && item.conversionFactor > 0)
        ? item.conversionFactor
        : (skuMatch?.conversionFactor || 25);
      
      const unitCost = skuMatch?.unit_cost ?? skuMatch?.unitCost ?? skuMatch?.unitPrice ?? 100;
      const unitLength = skuMatch?.unit_length ?? skuMatch?.unitLength ?? 0.35;
      const unitWidth = skuMatch?.unit_width ?? skuMatch?.unitWidth ?? 0.25;
      const unitHeight = skuMatch?.unit_height ?? skuMatch?.unitHeight ?? 0.20;
      const unitWeight = skuMatch?.unit_weight ?? skuMatch?.weightKg ?? 10.0;
      const unitVolume = skuMatch?.unit_volume ?? skuMatch?.unitVolume ?? Number((unitLength * unitWidth * unitHeight).toFixed(4));

      let remaining = item.receivedQty;

      while (remaining > 0) {
        const qtyOnPallet = Math.min(remaining, factor);
        const isFull = qtyOnPallet >= factor;
        pallets.push({
          palletNumber: pCounter,
          palletLpn: '[Auto-Allocated on Save]',
          skuCode: item.skuCode,
          skuDescription: item.description,
          qty: qtyOnPallet,
          uom: item.uom,
          conversionFactor: factor,
          isFullPallet: isFull,
          lotNumber: item.lot || 'LOT-2026-001',
          expiryDate: item.expiry || '2026-12-31',
          targetZone: this.preAssignedZone,
          targetBin: `${this.preAssignedZone} - Bin 1${pCounter} (Auto-FEFO)`,
          weightKg: Math.round(qtyOnPallet * unitWeight),
          palletType: this.palletType,
          stackable: this.stackability.includes('Stackable'),
          unit_cost: unitCost,
          unit_length: unitLength,
          unit_width: unitWidth,
          unit_height: unitHeight,
          unit_weight: unitWeight,
          unit_volume: unitVolume,
          total_cost: Math.round(qtyOnPallet * unitCost),
          total_weight_kg: Math.round(qtyOnPallet * unitWeight),
          total_volume: Number((qtyOnPallet * unitVolume).toFixed(4)),
        });
        remaining -= qtyOnPallet;
        pCounter++;
      }
    });

    this.palletBreakdown = pallets;
    this.palletCount = pallets.length;
  }

  onPalletCountChange(): void {
    this.autoDistributePallets();
  }

  onPalletSkuChange(p: GrnPalletDetail): void {
    const found = this.grnLineItems.find((i) => i.skuCode === p.skuCode);
    if (found) {
      p.skuDescription = found.description;
      p.uom = found.uom;
      p.lotNumber = found.lot;
      p.expiryDate = found.expiry;
    }
    const skuMatch = (this.skus || []).find((s) => s.code === p.skuCode);
    if (skuMatch) {
      p.unit_cost = skuMatch.unit_cost ?? skuMatch.unitCost ?? skuMatch.unitPrice ?? 100;
      p.unit_length = skuMatch.unit_length ?? skuMatch.unitLength ?? 0.35;
      p.unit_width = skuMatch.unit_width ?? skuMatch.unitWidth ?? 0.25;
      p.unit_height = skuMatch.unit_height ?? skuMatch.unitHeight ?? 0.20;
      p.unit_weight = skuMatch.unit_weight ?? skuMatch.weightKg ?? 10.0;
      p.unit_volume = skuMatch.unit_volume ?? skuMatch.unitVolume ?? Number((p.unit_length * p.unit_width * p.unit_height).toFixed(4));
      p.weightKg = Math.round((p.qty || 1) * p.unit_weight);
      p.total_cost = Math.round((p.qty || 1) * p.unit_cost);
      p.total_weight_kg = Math.round((p.qty || 1) * p.unit_weight);
      p.total_volume = Number(((p.qty || 1) * p.unit_volume).toFixed(4));
    }
  }

  onPalletDimChange(p: GrnPalletDetail): void {
    const l = Number(p.unit_length || 0);
    const w = Number(p.unit_width || 0);
    const h = Number(p.unit_height || 0);
    p.unit_volume = Number((l * w * h).toFixed(4));
    p.total_volume = Number(((p.qty || 1) * p.unit_volume).toFixed(4));
    p.total_cost = Math.round((p.qty || 1) * Number(p.unit_cost || 0));
    if (p.unit_weight) {
      p.weightKg = Math.round((p.qty || 1) * Number(p.unit_weight));
      p.total_weight_kg = p.weightKg;
    }
    const factor = p.conversionFactor || 25;
    p.isFullPallet = (p.qty || 0) >= factor;
  }

  openPalletDimModal(p: GrnPalletDetail, index: number): void {
    this.selectedPalletForDim = p;
    this.selectedPalletIndex = index;
    const l = p.unit_length ?? 0.35;
    const w = p.unit_width ?? 0.25;
    const h = p.unit_height ?? 0.20;
    this.tempPalletDim = {
      unit_cost: p.unit_cost ?? 100,
      unit_length: l,
      unit_width: w,
      unit_height: h,
      unit_weight: p.unit_weight ?? 10,
      unit_volume: p.unit_volume ?? Number((l * w * h).toFixed(4)),
      applyToAllSameSku: true
    };
    this.showPalletDimModal = true;
  }

  closePalletDimModal(): void {
    this.showPalletDimModal = false;
    this.selectedPalletForDim = null;
    this.selectedPalletIndex = -1;
  }

  onTempPalletDimChange(): void {
    const l = Number(this.tempPalletDim.unit_length || 0);
    const w = Number(this.tempPalletDim.unit_width || 0);
    const h = Number(this.tempPalletDim.unit_height || 0);
    this.tempPalletDim.unit_volume = Number((l * w * h).toFixed(4));
  }

  savePalletDimModal(): void {
    if (!this.selectedPalletForDim) return;
    const l = Number(this.tempPalletDim.unit_length || 0);
    const w = Number(this.tempPalletDim.unit_width || 0);
    const h = Number(this.tempPalletDim.unit_height || 0);
    const vol = Number((l * w * h).toFixed(4));
    const cost = Number(this.tempPalletDim.unit_cost || 0);
    const weight = Number(this.tempPalletDim.unit_weight || 10);

    const updateTarget = (target: GrnPalletDetail) => {
      target.unit_length = l;
      target.unit_width = w;
      target.unit_height = h;
      target.unit_volume = vol;
      target.unit_cost = cost;
      target.unit_weight = weight;
      target.weightKg = Math.round((target.qty || 1) * weight);
      target.total_cost = Math.round((target.qty || 1) * cost);
      target.total_weight_kg = target.weightKg;
      target.total_volume = Number(((target.qty || 1) * vol).toFixed(4));
    };

    if (this.tempPalletDim.applyToAllSameSku) {
      const sku = this.selectedPalletForDim.skuCode;
      this.palletBreakdown.forEach(p => {
        if (p.skuCode === sku) {
          updateTarget(p);
        }
      });
    } else {
      updateTarget(this.selectedPalletForDim);
    }

    this.closePalletDimModal();
  }

  addPalletRow(): void {
    const selected = this.grnLineItems.filter((i) => i.selected);
    const defaultItem = selected[0] || this.grnLineItems[0] || {
      skuCode: 'SKU-FZ-MEAT-01',
      description: 'Frozen Meat Cut A1 (20kg Box)',
      uom: 'Units',
      lot: 'LOT-2026-001',
      expiry: '2026-12-31',
      receivedQty: 50,
      conversionFactor: 25
    };

    const skuMatch = (this.skus || []).find((s) => s.code === defaultItem.skuCode);
    const factor = defaultItem.conversionFactor || skuMatch?.conversionFactor || 25;
    const unitCost = skuMatch?.unit_cost ?? skuMatch?.unitCost ?? skuMatch?.unitPrice ?? 100;
    const unitLength = skuMatch?.unit_length ?? skuMatch?.unitLength ?? 0.35;
    const unitWidth = skuMatch?.unit_width ?? skuMatch?.unitWidth ?? 0.25;
    const unitHeight = skuMatch?.unit_height ?? skuMatch?.unitHeight ?? 0.20;
    const unitWeight = skuMatch?.unit_weight ?? skuMatch?.weightKg ?? 10.0;
    const unitVolume = skuMatch?.unit_volume ?? skuMatch?.unitVolume ?? Number((unitLength * unitWidth * unitHeight).toFixed(4));

    const nextPalletNum = this.palletBreakdown.length + 1;
    this.palletBreakdown.push({
      palletNumber: nextPalletNum,
      palletLpn: '[Auto-Allocated on Save]',
      skuCode: defaultItem.skuCode,
      skuDescription: defaultItem.description,
      qty: factor,
      uom: defaultItem.uom,
      conversionFactor: factor,
      isFullPallet: true,
      lotNumber: defaultItem.lot || 'LOT-2026-001',
      expiryDate: defaultItem.expiry || '2026-12-31',
      targetZone: this.preAssignedZone,
      targetBin: `${this.preAssignedZone} - Bin 1${nextPalletNum}`,
      weightKg: Math.round(factor * unitWeight),
      palletType: this.palletType,
      stackable: this.stackability.includes('Stackable'),
      unit_cost: unitCost,
      unit_length: unitLength,
      unit_width: unitWidth,
      unit_height: unitHeight,
      unit_weight: unitWeight,
      unit_volume: unitVolume,
      total_cost: Math.round(factor * unitCost),
      total_weight_kg: Math.round(factor * unitWeight),
      total_volume: Number((factor * unitVolume).toFixed(4)),
    });
    this.palletCount = this.palletBreakdown.length;
  }

  removePalletRow(index: number): void {
    this.palletBreakdown.splice(index, 1);
    this.palletBreakdown.forEach((p, idx) => {
      p.palletNumber = idx + 1;
    });
    this.palletCount = this.palletBreakdown.length;
  }

  getPalletBreakdownTotalQty(): number {
    return this.palletBreakdown.reduce((sum, p) => sum + (p.qty || 0), 0);
  }

  getSelectedItemsTotalQty(): number {
    return this.grnLineItems.filter((i) => i.selected).reduce((sum, i) => sum + (i.receivedQty || 0), 0);
  }

  getSelectedItemsCount(): number {
    return this.grnLineItems.filter((i) => i.selected).length;
  }

  users: UserProfile[] = [];
  showMentionDropdown = false;
  filteredMentionUsers: UserProfile[] = [];
  mentionTargetField: 'varianceManagerRemarks' | 'qcRemarksInput' = 'varianceManagerRemarks';

  constructor(public wmsService: WmsService) { }

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.grns$.subscribe(() => this.updateData());
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
    this.wmsService.skus$.subscribe((s) => (this.skus = s));
    this.wmsService.users$.subscribe((u) => (this.users = u));
    this.wmsService.purchaseOrders$.subscribe(() => this.updateData());
    this.wmsService.asns$.subscribe(() => this.updateData());
  }

  onRemarksInput(event: Event, field: 'varianceManagerRemarks' | 'qcRemarksInput'): void {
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

    // Extract unique suppliers and docks for filter
    const supSet = new Set<string>();
    const dockSet = new Set<string>();
    this.siteGrns.forEach((g) => {
      if (g.supplierName) supSet.add(g.supplierName);
      if (g.dock) dockSet.add(g.dock);
      if (g.assignedGateNumber) dockSet.add(g.assignedGateNumber);
    });
    this.suppliers = ['ALL', ...Array.from(supSet)];
    this.uniqueDocks = ['ALL', ...Array.from(dockSet)];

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

  get filteredGrns(): GrnItem[] {
    const q = this.searchQuery.toLowerCase().trim();
    const filtered = this.siteGrns.filter((grn) => {
      const matchSearch =
        !q ||
        grn.grnNumber.toLowerCase().includes(q) ||
        grn.supplierName.toLowerCase().includes(q) ||
        grn.dock.toLowerCase().includes(q) ||
        grn.truckPlate.toLowerCase().includes(q) ||
        grn.qcStatus.toLowerCase().includes(q) ||
        (grn.overallStatus && grn.overallStatus.toLowerCase().includes(q)) ||
        (grn.qcRemarks && grn.qcRemarks.toLowerCase().includes(q)) ||
        (grn.assignedGateNumber && grn.assignedGateNumber.toLowerCase().includes(q));

      let matchStatus = true;
      if (this.statusFilter === 'Passed') {
        matchStatus = grn.qcStatus === 'Passed';
      } else if (this.statusFilter === 'Hold') {
        matchStatus = grn.qcStatus === 'Hold' || grn.qcStatus === 'Pending QC';
      } else if (this.statusFilter === 'Failed') {
        matchStatus = grn.qcStatus === 'Failed' || grn.overallStatus === 'Quarantined';
      } else if (this.statusFilter === 'Pending Manager Verification') {
        matchStatus = grn.qcStatus === 'Pending Manager Verification';
      }

      const matchSupplier = this.supplierFilter === 'ALL' || grn.supplierName === this.supplierFilter;
      const matchDock = this.dockFilter === 'ALL' || grn.dock === this.dockFilter || grn.assignedGateNumber === this.dockFilter;

      return matchSearch && matchStatus && matchSupplier && matchDock;
    });

    // Apply Sorting
    return filtered.sort((a, b) => {
      let valA: any;
      let valB: any;

      if (this.sortColumn === 'variance') {
        valA = (a.receivedQty || 0) - (a.expectedQty || 0);
        valB = (b.receivedQty || 0) - (b.expectedQty || 0);
      } else if (this.sortColumn === 'damagedQty') {
        valA = this.getGrnDamagedQty(a);
        valB = this.getGrnDamagedQty(b);
      } else {
        valA = (a as any)[this.sortColumn] ?? '';
        valB = (b as any)[this.sortColumn] ?? '';
        if (typeof valA === 'string') {
          valA = valA.toLowerCase();
          valB = (valB as string).toLowerCase();
        }
      }

      if (valA < valB) return this.sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  getGrnVarianceQty(grn: GrnItem): number {
    return (grn.receivedQty || 0) - (grn.expectedQty || 0);
  }

  getGrnVarianceText(grn: GrnItem): string {
    const diff = (grn.receivedQty || 0) - (grn.expectedQty || 0);
    if (diff === 0) return '✓ Matched';
    if (diff < 0) return `Shortage (${diff})`;
    return `Excess (+${diff})`;
  }

  getGrnVarianceBadgeClass(grn: GrnItem): string {
    const diff = (grn.receivedQty || 0) - (grn.expectedQty || 0);
    if (diff === 0) return 'badge-mono-outline';
    if (diff < 0) return 'badge-mono-shortage';
    return 'badge-mono-excess';
  }

  getGrnDamagedQty(grn: GrnItem): number {
    if (!grn.lineItems || grn.lineItems.length === 0) return 0;
    return grn.lineItems.reduce((sum, item) => sum + (item.damagedQty || 0), 0);
  }

  toggleSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return '⇅';
    return this.sortDirection === 'asc' ? '▲' : '▼';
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
      this.grnLineItems = foundPo.lineItems.map((item, idx) => {
        const skuMatch = this.skus.find((s) => s.code === item.skuCode);
        return {
          selected: true,
          poLineItemId: item.id,
          skuCode: item.skuCode,
          description: item.skuDescription,
          uom: item.uom,
          expectedQty: item.orderedQty,
          receivedQty: item.orderedQty,
          conversionFactor: skuMatch?.conversionFactor || 25,
          damagedQty: 0,
          lot: `LOT-20260902-0${idx + 1}`,
          expiry: '2026-12-31',
        };
      });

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
        this.grnLineItems = foundAsn.items.map((item, idx) => {
          const skuMatch = this.skus.find((s) => s.code === item.skuCode);
          return {
            selected: true,
            poLineItemId: item.id,
            skuCode: item.skuCode,
            description: item.skuDescription,
            uom: item.uom,
            expectedQty: item.shippedQty,
            receivedQty: item.shippedQty,
            conversionFactor: skuMatch?.conversionFactor || 25,
            damagedQty: 0,
            lot: item.lotNumber || `LOT-20260902-0${idx + 1}`,
            expiry: item.expiryDate || '2026-12-31',
          };
        });
      } else if (this.asnAssociatedPos.length > 0) {
        const combinedRows: GrnReceivingItemRow[] = [];
        this.asnAssociatedPos.forEach((po) => {
          po.lineItems.forEach((item, idx) => {
            const skuMatch = this.skus.find((s) => s.code === item.skuCode);
            combinedRows.push({
              selected: true,
              poLineItemId: item.id,
              skuCode: item.skuCode,
              description: item.skuDescription,
              uom: item.uom,
              expectedQty: item.orderedQty,
              receivedQty: item.orderedQty,
              conversionFactor: skuMatch?.conversionFactor || 25,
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
        conversionFactor: defaultSku?.conversionFactor || 25,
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
      conversionFactor: defaultSku?.conversionFactor || 25,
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
      if (foundSku.conversionFactor) {
        row.conversionFactor = foundSku.conversionFactor;
      }
      this.calculateTotals();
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
    this.autoDistributePallets();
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


    // NEG-027 Over-receipt tolerance: +5% tolerance limit
    const overReceiptItem = selectedRows.find(
      (r) => r.expectedQty > 0 && r.receivedQty > r.expectedQty * 1.05
    );
    if (overReceiptItem) {
      const overPct = (((overReceiptItem.receivedQty - overReceiptItem.expectedQty) / overReceiptItem.expectedQty) * 100).toFixed(1);
      const allowOverride = confirm(
        `🚨 OVER-RECEIPT ALERT (NEG-027): Received quantity (${overReceiptItem.receivedQty}) exceeds PO (${overReceiptItem.expectedQty}) by +${overPct}% (Above +5% tolerance limit).\n\nRequires Shift Supervisor Override to accept. Confirm supervisor override to route to Manager Verification?`
      );
      if (!allowOverride) {
        return;
      }
    }

    // NEG-028 Mandatory Lot Number for lot-tracked SKU
    const missingLotItem = selectedRows.find((r) => {
      const sku = (this.skus || []).find((s) => s.code === r.skuCode);
      const isLotTracked = sku ? sku.lotTracked !== false : true;
      return isLotTracked && (!r.lot || !r.lot.trim());
    });
    if (missingLotItem) {
      alert(`Reject: Cannot confirm GRN. Missing mandatory Lot Number for lot-tracked SKU '${missingLotItem.skuCode}'.`);
      return;
    }

    // NEG-031 Mandatory Temperature Log for FROZEN cargo
    const isFrozen = this.targetTemperatureZone.includes('Freeze') || this.dock.toLowerCase().includes('frozen');
    if (isFrozen && !this.hasTempLog) {
      alert("Reject: 'Mandatory Temperature Log missing for FROZEN cargo. GRN cannot be confirmed.'");
      return;
    }

    // NEG-030 Check Remaining Shelf Life (RSL) at receipt
    selectedRows.forEach((r) => {
      const sku = (this.skus || []).find((s) => s.code === r.skuCode);
      const minRsl = sku?.minRslAtReceiptPct ?? 75;
      const shelfDays = sku?.shelfLifeDays ?? 365;
      if (r.expiry && shelfDays > 0) {
        const expiryDate = new Date(r.expiry).getTime();
        const today = new Date().getTime();
        const diffDays = Math.max(0, (expiryDate - today) / (1000 * 60 * 60 * 24));
        const rslPct = Math.round((diffDays / shelfDays) * 100);
        if (rslPct < minRsl) {
          (r as any).qcStatus = 'Hold';
          (r as any).qcRemarks = `[AUTO QC-R03 HOLD] RSL ${rslPct}% is below required minimum ${minRsl}%. Cargo quarantined.`;
        }
      }
    });
    // Validated selected rows at step start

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
      conversionFactor: row.conversionFactor || 25,
      damagedQty: row.damagedQty || 0,
      damageType: row.damageType,
      damageProofUrls: row.damageProofUrls,
      lot: row.lot,
      expiry: row.expiry,
      visionStatus: (row.receivedQty < row.expectedQty ? 'Shortage' : row.receivedQty > row.expectedQty ? 'Overage' : 'Matched') as 'Pending' | 'Shortage' | 'Matched' | 'Overage',
      qcStatus: initialQcStatus as any,
      qcRemarks: initialRemarks.trim(),
    }));

    const finalPallets = this.palletBreakdown.length > 0 ? this.palletBreakdown.map((p) => ({
      ...p,
      conversionFactor: p.conversionFactor || 25,
      isFullPallet: p.isFullPallet ?? (p.qty >= (p.conversionFactor || 25))
    })) : [];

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
      palletCount: finalPallets.length,
      palletType: this.palletType,
      palletHeightM: this.palletHeightM,
      palletGrossWeightKg: this.palletGrossWeightKg,
      stackability: this.stackability,
      targetTemperatureZone: this.targetTemperatureZone,
      preAssignedZone: this.preAssignedZone,
      putawayStrategyDirective: this.putawayStrategyDirective,
      pallets: finalPallets,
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
    document.body.classList.remove('printing-grn-report');
    this.showGrnReportModal = false;
    this.submittedGrnReport = null;
  }

  printGrnReport(): void {
    document.body.classList.add('printing-grn-report');
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-grn-report');
      }, 1000);
    }, 100);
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
    this.wmsService.taskConfirmationService.taskApproved('Approved: Inbound Shortage Variance Approved', `GRN ${updatedGrn.grnNumber} variance approved by Shift Manager for QC inspection.`);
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
    this.wmsService.taskConfirmationService.taskRejected('Rejected: Variance Rejected', `GRN ${updatedGrn.grnNumber} cargo recount required at dock.`);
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

    // NEG-032 Mandatory Reason Code for QC Rejected items
    const rejectedWithoutReason = this.qcLineItems.find(
      (row) => (row.qcStatus === 'Failed' || (row.qcStatus as string) === 'Rejected') && (!row.qcRemarks || !row.qcRemarks.trim())
    );
    if (rejectedWithoutReason) {
      alert(`Reject action: Mandatory reason code is required for rejected SKU '${rejectedWithoutReason.skuCode}'.`);
      return;
    }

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
    this.wmsService.taskConfirmationService.taskDone('Task Done: QC Inspection Submitted', `Line item QC results recorded for GRN ${this.selectedGrnForQc.grnNumber}.`);
    this.showQcModal = false;
  }

  // Email Notification Handlers
  openEmailModal(grn: GrnItem, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.selectedGrnForEmail = grn;
    const client = this.clients.find((c) => c.id === grn.supplierClientId || c.name === grn.supplierName);
    this.emailRecipient = grn.supplierEmail || (client && client.email ? client.email : 'orders@annapurna-foods.com');
    this.isSendingEmail = false;
    this.emailResult = null;
    this.showEmailModal = true;
  }

  async sendGrnEmailToSupplier(): Promise<void> {
    if (!this.selectedGrnForEmail || !this.emailRecipient) return;
    this.isSendingEmail = true;
    this.emailResult = null;
    try {
      const res = await this.wmsService.sendGrnEmail(this.selectedGrnForEmail.id, this.emailRecipient);
      this.emailResult = res;
      if (res.success) {
        const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
        const updated: GrnItem = {
          ...this.selectedGrnForEmail,
          supplierEmail: this.emailRecipient,
          emailSent: true,
          emailSentAt: now
        };
        await this.wmsService.updateGrn(updated);
      }
    } catch (err: any) {
      this.emailResult = { success: false, message: err?.message || 'Email dispatch failed' };
    } finally {
      this.isSendingEmail = false;
    }
  }

  onPrintPalletQr(p: any, idx: number): void {
    printPalletQrLabel({
      palletId: p.palletLpn || `PLT-GRN-${idx + 1}`,
      skuCode: p.skuCode,
      skuDescription: p.skuDescription,
      caseCount: p.isFullPallet ? p.conversionFactor : Math.ceil(p.qty / (p.conversionFactor || 25)),
      totalUnits: p.qty,
      grossWeightKg: p.weightKg || (p.qty * 2.5),
      lotNumber: p.lotNumber,
      expiryDate: p.expiryDate,
      destination: p.targetBin || 'Reserve Cold Storage',
    });
  }

  onPrintLpnQr(p: any): void {
    printLpnQrLabel({
      lpnNumber: p.palletLpn || 'LPN-BHW-2026-PLT-01',
      skuCode: p.skuCode,
      skuDescription: p.skuDescription,
      quantity: p.qty,
      lotNumber: p.lotNumber,
      expiryDate: p.expiryDate,
      location: p.targetBin,
    });
  }
}
