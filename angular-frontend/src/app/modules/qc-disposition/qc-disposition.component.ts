import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { QrScannerComponent } from '../../core/components/qr-scanner/qr-scanner.component';
import { parseQRCodeData } from '../../core/utils/qr-label-printer';
import { Subscription } from 'rxjs';
import { WmsService } from '../../core/services/wms.service';
import { ApiService } from '@/_services/api.service';
import type { 
  FuaItem, 
  GrnItem, 
  GrnLineItem, 
  QcDispositionRecord, 
  SiteName, 
  UserProfile,
  WmsRtvOrder,
  WmsRtvLine,
  WmsRtvPickTask,
  CreateRtvOrderDto,
  CreateRtvLineDto,
  RtvPickConfirmDto,
  RtvShipConfirmDto,
  RtvCreditReconciliationDto
} from '@/_models/wms.types';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { BadgeModule } from 'primeng/badge';

export interface InspectionLineItemDraft {
  id: string;
  skuCode: string;
  description: string;
  expectedQty: number;
  receivedQty: number;
  passedQty: number;
  holdQty: number;
  failedQty: number;
  lot: string;
  expiry: string;
  sampleQty: number;
  defectQty: number;
  defectCategory: string;
  qcStatus: 'Passed' | 'Hold' | 'Failed';
  qcRemarks: string;
}

export interface QcAuditEntry {
  id: string;
  timestamp: string;
  type: 'Inbound Inspection' | 'Scrap Disposal' | 'Vendor Return (RTV)' | 'Repack & Release' | 'Hold Placed' | 'Outbound Pre-Ship Audit' | 'Outbound Pre-Ship Hold';
  referenceId: string;
  skuSummary: string;
  inspector: string;
  status: 'Passed' | 'Hold' | 'Quarantined' | 'Disposed' | 'Returned' | 'Released';
  details: string;
  site: SiteName;
}

@Component({
  selector: 'app-qc-disposition',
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
    BadgeModule,
    QrScannerComponent
  ],
  templateUrl: './qc-disposition.component.html',
  styleUrl: './qc-disposition.component.css',
})
export class QcDispositionComponent implements OnInit, OnDestroy {
  getQcStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch (status) {
      case 'Passed':
      case 'Released':
      case 'Released to Stock':
      case 'Repacked & Released':
        return 'success';
      case 'Pending QC':
      case 'Pending Manager Verification':
      case 'Hold':
      case 'QC Hold':
        return 'warn';
      case 'Failed':
      case 'Quarantined':
      case 'Scrapped':
      case 'Disposed':
        return 'danger';
      case 'Returned to Vendor':
      case 'Returned':
        return 'info';
      default:
        return 'secondary';
    }
  }
  currentSite: SiteName = 'CFS Bhiwandi';
  currentUser: UserProfile | null = null;
  private subs: Subscription = new Subscription();

  // Navigation Tabs
  activeTab: 'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs' | 'rtv-console' | 'outbound-audit' = 'inbound-qc';

  // Outbound Pre-Ship Quality & Security Audit State
  outboundDispatches: any[] = [];
  selectedDispatchForAudit: any = null;
  showOutboundAuditModal: boolean = false;
  auditTempReading: number = -21.4;
  auditSealIntact: boolean = true;
  auditPackagingPassed: boolean = true;
  auditRemarks: string = 'Pre-ship temperature and cold-chain seal verification verified compliant.';
  outboundAuditSearchTerm: string = '';

  // Return to Vendor (RTV) State
  rtvOrders: WmsRtvOrder[] = [];
  rtvPickTasks: WmsRtvPickTask[] = [];
  rtvSearchTerm: string = '';
  rtvStatusFilter: string = 'ALL';
  isLoadingRtv: boolean = false;

  // Modal 1: Authorize RTV Order
  showCreateRtvModal: boolean = false;
  selectedQuarantineFua: FuaItem | null = null;
  newRtvVendorRma: string = '';
  newRtvSupplierName: string = '';
  newRtvSupplierId: string = 'cli-02';
  newRtvPoNumber: string = '';
  newRtvGrnNumber: string = '';
  newRtvQty: number = 0;
  newRtvUnitPrice: number = 420;
  newRtvCarrier: string = 'ColdLogistics Express';
  newRtvRemarks: string = 'Defective cargo authorized for Return To Vendor under warranty agreement';
  newRtvDefectCategory: string = 'Cold Chain Breach';
  isSubmittingRtv: boolean = false;

  // Modal 2: RF Mobile Pick Scanner
  showRfPickModal: boolean = false;
  selectedRtvForPick: WmsRtvOrder | null = null;
  activePickTask: WmsRtvPickTask | null = null;
  rfScannedBarcode: string = '';
  rfScanSuccess: boolean = false;
  rfScanError: string = '';
  isSubmittingRfPick: boolean = false;

  // Modal 3: Outbound Dock Door Ship Confirm
  showShipConfirmModal: boolean = false;
  selectedRtvForShip: WmsRtvOrder | null = null;
  shipDockDoor: string = 'DOCK-03';
  shipCarrier: string = 'ColdLogistics Express Fleet';
  shipVehicleNumber: string = 'MH-04-AZ-9988';
  shipTrackingNumber: string = 'TRK-EXP-44129';
  shipRemarks: string = 'Gate pass issued. Defective cargo dispatched to supplier.';
  isSubmittingShip: boolean = false;

  // Modal 4: Accounts Payable Credit Note Reconciliation
  showCreditReconcileModal: boolean = false;
  selectedRtvForCredit: WmsRtvOrder | null = null;
  vendorCreditNoteNumber: string = '';
  vendorCreditAmount: number = 0;
  creditSettlementRemarks: string = 'Full credit note received and matched against debit note in Accounts Payable.';
  isSubmittingCredit: boolean = false;

  // Modal 5: View RTV Order Details
  showRtvDetailsModal: boolean = false;
  viewingRtvOrder: WmsRtvOrder | null = null;

  // Inbound QC Queue Data
  allGrns: GrnItem[] = [];
  grnFilter: 'all' | 'pending' | 'hold' | 'completed' = 'pending';
  grnSearchTerm = '';
  grnSupplierFilter = 'ALL';
  grnSuppliers: string[] = ['ALL'];
  grnSortColumn: string = 'grnNumber';
  grnSortDirection: 'asc' | 'desc' = 'desc';
  showGrnFilterPopover = false;

  // Active Quarantine / Held Items Data
  heldItems: FuaItem[] = [];
  heldFilter: 'all' | 'hold' | 'quarantine' = 'all';
  heldSearchTerm = '';
  heldClientFilter = 'ALL';
  heldClients: string[] = ['ALL'];
  heldZoneFilter = 'ALL';
  heldZones: string[] = ['ALL'];
  heldSortColumn: string = 'code';
  heldSortDirection: 'asc' | 'desc' = 'asc';
  showHeldFilterPopover = false;

  // Disposition History Data
  dispositionHistory: QcDispositionRecord[] = [];
  dispositionSearchTerm = '';
  dispositionActionFilter = 'ALL';
  dispSortColumn: string = 'actionDate';
  dispSortDirection: 'asc' | 'desc' = 'desc';
  showDispFilterPopover = false;

  // Audit Logs Data
  auditLogs: QcAuditEntry[] = [];
  auditSearchTerm = '';
  auditTypeFilter = 'ALL';
  auditStatusFilter = 'ALL';
  auditSortColumn: string = 'timestamp';
  auditSortDirection: 'asc' | 'desc' = 'desc';
  showAuditFilterPopover = false;

  // KPI Metrics
  pendingInboundQcCount = 0;
  totalHeldCount = 0;
  totalQuarantineCount = 0;
  totalScrappedCount = 0;
  totalRtvCount = 0;
  passedTodayCount = 0;

  // --- Live Inspection Console State ---
  showInspectionModal = false;
  selectedGrnForInspection: GrnItem | null = null;
  inspectionLineItems: InspectionLineItemDraft[] = [];
  isSubmittingInspection = false;

  // Inspection Checklist Parameters
  inspectorName = 'Rajesh Sharma (Senior Safety & QC Lead)';
  inspectionDate = new Date().toISOString().substring(0, 10);
  samplingStandard: 'ANSI/ASQ Z1.4 Normal II (10%)' | '100% Complete Inspection' | 'Random 5-Unit Spot Check' = 'ANSI/ASQ Z1.4 Normal II (10%)';
  coreTempReading = -18.4;
  tempCompliant = true;
  packagingCondition: 'Intact & Clean' | 'Minor Outer Scuff' | 'Crushed / Damaged' | 'Punctured / Leaking' = 'Intact & Clean';
  sealIntegrity: 'Verified Match' | 'Discrepancy Detected' | 'Missing Seal' = 'Verified Match';
  barcodeScannable = true;
  coaVerified = true;
  fssaiCompliance = true;
  vehicleHygiene: 'Sanitary / Clean' | 'Unsatisfactory Odor / Soil' = 'Sanitary / Clean';
  generalQcRemarks = 'Goods inspected against standard quality specifications. Core temperatures and packaging integrity verified.';

  // --- Certificate View Modal ---
  showCertificateModal = false;
  certificateGrn: GrnItem | null = null;
  certificateNumber = '';

  // --- Scrap Modal State ---
  showScrapModal = false;
  selectedItemForAction: FuaItem | null = null;
  scrapReason = 'Cold Chain Anomaly / Physical Contamination';
  scrapCertNumber = `SCR-2026-${Math.floor(1000 + Math.random() * 8999)}`;
  scrapNotes = 'Cargo condemned due to quality inspection failure. Sent for bio-disposal.';

  // --- RTV Modal State ---
  showRtvModal = false;
  rtvRmaNumber = `RMA-VENDOR-${Math.floor(10000 + Math.random() * 89999)}`;
  rtvCarrier = 'Apex Cold Freight Fleet';
  rtvCreditNote = `CN-2026-${Math.floor(5000 + Math.random() * 4999)}`;
  rtvReason = 'Supplier Quality Non-Conformance';

  // --- Release & Repack Modal State ---
  showReleaseModal = false;
  repackType = 'Outer Carton Replacement & Re-labeling';
  releaseRemarks = 'Outer damaged carton repacked into fresh corrugated box, inner seals verified intact, re-labeled with LPN barcode.';

  constructor(public wmsService: WmsService, public apiService: ApiService) {}

  ngOnInit(): void {
    this.loadRtvOrders();
    this.loadOutboundDispatches();

    this.subs.add(
      this.wmsService.dispatches$.subscribe(() => {
        this.loadOutboundDispatches();
      })
    );

    this.subs.add(
      this.wmsService.currentSite$.subscribe((s) => {
        this.currentSite = s;
        this.refreshAllData();
        this.loadRtvOrders();
      })
    );

    this.subs.add(
      this.wmsService.currentUser$.subscribe((u) => {
        this.currentUser = u;
        if (u) {
          this.inspectorName = `${u.name} (${u.role})`;
        }
      })
    );

    this.subs.add(
      this.wmsService.grns$.subscribe(() => {
        this.refreshAllData();
      })
    );

    this.subs.add(
      this.wmsService.fuas$.subscribe(() => {
        this.refreshAllData();
      })
    );

    this.subs.add(
      this.wmsService.qcDispositions$.subscribe((history) => {
        this.dispositionHistory = history.filter((h) => h.site === this.currentSite);
        this.totalScrappedCount = this.dispositionHistory.filter((h) => h.action === 'Scrapped').length;
        this.totalRtvCount = this.dispositionHistory.filter((h) => h.action === 'Returned to Vendor').length;
        this.rebuildAuditLogs();
      })
    );

    this.subs.add(
      this.wmsService.qcActiveTab$.subscribe((tab) => {
        if (tab) {
          this.activeTab = tab;
        }
      })
    );

    this.subs.add(
      this.wmsService.selectedQcGrnId$.subscribe((grnId) => {
        if (grnId) {
          const target = this.allGrns.find((g) => g.id === grnId);
          if (target) {
            this.setTab('inbound-qc');
            this.openInspection(target);
          }
          this.wmsService.setSelectedQcGrnId(null);
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  isFuaQuarantined(f: FuaItem): boolean {
    if (!f) return false;
    if (f.dispositionAction || f.status === 'Scrapped' || f.status === 'Returned to Vendor' || f.status === 'Available') {
      return false;
    }
    return f.status === 'Quarantined' ||
      (f.code && f.code.toUpperCase().includes('QUAR')) ||
      (f.zone && f.zone.toUpperCase().includes('QUAR')) ||
      (f.binLocation && f.binLocation.toUpperCase().includes('QUAR'));
  }

  isFuaHeld(f: FuaItem): boolean {
    if (!f) return false;
    if (f.dispositionAction || f.status === 'Scrapped' || f.status === 'Returned to Vendor' || f.status === 'Available') {
      return false;
    }
    if (this.isFuaQuarantined(f)) return false;
    return f.status === 'QC Hold' ||
      (f.code && f.code.toUpperCase().includes('HOLD')) ||
      (f.zone && f.zone.toUpperCase().includes('HOLD')) ||
      (f.binLocation && f.binLocation.toUpperCase().includes('HOLD'));
  }

  getItemQcStatus(item: FuaItem): string {
    if (item.dispositionAction) return item.dispositionAction;
    if (this.isFuaQuarantined(item)) return 'Quarantined';
    if (this.isFuaHeld(item)) return 'QC Hold';
    return item.status || 'Available';
  }

  refreshAllData(): void {
    // 1. Inbound GRNs
    this.allGrns = this.wmsService.grns.filter((g) => g.site === this.currentSite);
    this.pendingInboundQcCount = this.allGrns.filter(
      (g) => g.qcStatus === 'Pending QC' || g.qcStatus === 'Pending Manager Verification' || g.qcStatus === 'Hold'
    ).length;
    this.passedTodayCount = this.allGrns.filter((g) => g.qcStatus === 'Passed').length;
    this.grnSuppliers = ['ALL', ...Array.from(new Set(this.allGrns.map((g) => g.supplierName).filter(Boolean)))];

    // 2. FUAs in Hold or Quarantine
    const siteFuas = this.wmsService.fuas.filter((f) => f.site === this.currentSite);
    this.heldItems = siteFuas.filter((f) => this.isFuaHeld(f) || this.isFuaQuarantined(f));
    this.totalHeldCount = siteFuas.filter((f) => this.isFuaHeld(f)).length;
    this.totalQuarantineCount = siteFuas.filter((f) => this.isFuaQuarantined(f)).length;
    this.heldClients = ['ALL', ...Array.from(new Set(this.heldItems.map((f) => f.clientName).filter(Boolean)))];
    this.heldZones = ['ALL', ...Array.from(new Set(this.heldItems.map((f) => f.zone).filter(Boolean)))];

    // 3. Load Outbound Dispatches
    this.loadOutboundDispatches();

    // 4. Rebuild Audit Logs
    this.rebuildAuditLogs();
  }

  setTab(tab: 'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs' | 'rtv-console' | 'outbound-audit'): void {
    this.activeTab = tab;
    this.wmsService.setQcActiveTab(tab as any);
    if (tab === 'rtv-console') {
      this.loadRtvOrders();
    } else if (tab === 'outbound-audit') {
      this.loadOutboundDispatches();
    }
  }

  // --- Inbound QC Queue Filtering & Sorting ---
  toggleGrnFilterPopover(): void {
    this.showGrnFilterPopover = !this.showGrnFilterPopover;
  }

  setGrnFilter(filter: 'all' | 'pending' | 'hold' | 'completed'): void {
    this.grnFilter = filter;
  }

  setGrnSupplierFilter(s: string): void {
    this.grnSupplierFilter = s;
  }

  resetGrnFilters(): void {
    this.grnFilter = 'all';
    this.grnSupplierFilter = 'ALL';
    this.grnSearchTerm = '';
  }

  get activeGrnFiltersCount(): number {
    let count = 0;
    if (this.grnFilter !== 'all') count++;
    if (this.grnSupplierFilter !== 'ALL') count++;
    return count;
  }

  get filteredGrns(): GrnItem[] {
    let list = [...this.allGrns];

    if (this.grnFilter === 'pending') {
      list = list.filter(
        (g) => g.qcStatus === 'Pending QC' || g.qcStatus === 'Pending Manager Verification'
      );
    } else if (this.grnFilter === 'hold') {
      list = list.filter((g) => g.qcStatus === 'Hold');
    } else if (this.grnFilter === 'completed') {
      list = list.filter((g) => g.qcStatus === 'Passed' || g.qcStatus === 'Failed');
    }

    if (this.grnSupplierFilter && this.grnSupplierFilter !== 'ALL') {
      list = list.filter((g) => g.supplierName === this.grnSupplierFilter);
    }

    if (this.grnSearchTerm.trim()) {
      const q = this.grnSearchTerm.toLowerCase();
      list = list.filter(
        (g) =>
          g.grnNumber.toLowerCase().includes(q) ||
          g.supplierName.toLowerCase().includes(q) ||
          g.dock.toLowerCase().includes(q) ||
          g.truckPlate.toLowerCase().includes(q) ||
          (g.qcStatus && g.qcStatus.toLowerCase().includes(q)) ||
          (g.qcRemarks && g.qcRemarks.toLowerCase().includes(q)) ||
          (g.date && g.date.toLowerCase().includes(q)) ||
          g.lineItems.some(
            (l) =>
              l.skuCode.toLowerCase().includes(q) ||
              l.description.toLowerCase().includes(q) ||
              (l.lot && l.lot.toLowerCase().includes(q))
          )
      );
    }

    return list.sort((a, b) => {
      let valA: any = (a as any)[this.grnSortColumn] ?? '';
      let valB: any = (b as any)[this.grnSortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.grnSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.grnSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleGrnSort(column: string): void {
    if (this.grnSortColumn === column) {
      this.grnSortDirection = this.grnSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.grnSortColumn = column;
      this.grnSortDirection = 'asc';
    }
  }

  getGrnSortIcon(column: string): string {
    if (this.grnSortColumn !== column) return '⇅';
    return this.grnSortDirection === 'asc' ? '▲' : '▼';
  }

  // --- Held Items Filtering & Sorting ---
  toggleHeldFilterPopover(): void {
    this.showHeldFilterPopover = !this.showHeldFilterPopover;
  }

  setHeldFilter(filter: 'all' | 'hold' | 'quarantine'): void {
    this.heldFilter = filter;
  }

  setHeldClientFilter(c: string): void {
    this.heldClientFilter = c;
  }

  setHeldZoneFilter(z: string): void {
    this.heldZoneFilter = z;
  }

  resetHeldFilters(): void {
    this.heldFilter = 'all';
    this.heldClientFilter = 'ALL';
    this.heldZoneFilter = 'ALL';
    this.heldSearchTerm = '';
  }

  get activeHeldFiltersCount(): number {
    let count = 0;
    if (this.heldFilter !== 'all') count++;
    if (this.heldClientFilter !== 'ALL') count++;
    if (this.heldZoneFilter !== 'ALL') count++;
    return count;
  }

  get filteredHeldItems(): FuaItem[] {
    let list = [...this.heldItems];

    if (this.heldFilter === 'hold') {
      list = list.filter((item) => this.isFuaHeld(item));
    } else if (this.heldFilter === 'quarantine') {
      list = list.filter((item) => this.isFuaQuarantined(item));
    }

    if (this.heldClientFilter && this.heldClientFilter !== 'ALL') {
      list = list.filter((item) => item.clientName === this.heldClientFilter);
    }

    if (this.heldZoneFilter && this.heldZoneFilter !== 'ALL') {
      list = list.filter((item) => item.zone === this.heldZoneFilter);
    }

    if (this.heldSearchTerm.trim()) {
      const term = this.heldSearchTerm.toLowerCase();
      list = list.filter(
        (item) =>
          item.code.toLowerCase().includes(term) ||
          item.skuCode.toLowerCase().includes(term) ||
          item.skuDescription.toLowerCase().includes(term) ||
          item.clientName.toLowerCase().includes(term) ||
          item.lot.toLowerCase().includes(term) ||
          item.binLocation.toLowerCase().includes(term) ||
          (item.zone && item.zone.toLowerCase().includes(term)) ||
          (item.status && item.status.toLowerCase().includes(term))
      );
    }

    return list.sort((a, b) => {
      let valA: any = (a as any)[this.heldSortColumn] ?? '';
      let valB: any = (b as any)[this.heldSortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.heldSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.heldSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleHeldSort(column: string): void {
    if (this.heldSortColumn === column) {
      this.heldSortDirection = this.heldSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.heldSortColumn = column;
      this.heldSortDirection = 'asc';
    }
  }

  getHeldSortIcon(column: string): string {
    if (this.heldSortColumn !== column) return '⇅';
    return this.heldSortDirection === 'asc' ? '▲' : '▼';
  }

  // --- Live Inbound Inspection Console ---
  openInspection(grn: GrnItem): void {
    this.selectedGrnForInspection = grn;
    this.generalQcRemarks = grn.qcRemarks || 'Inbound physical and temperature compliance inspection performed.';
    this.tempCompliant = true;
    this.coreTempReading = -18.2;
    this.packagingCondition = 'Intact & Clean';
    this.sealIntegrity = 'Verified Match';
    this.barcodeScannable = true;
    this.coaVerified = true;
    this.fssaiCompliance = true;
    this.vehicleHygiene = 'Sanitary / Clean';

    // Build editable draft line items
    const rawLines: GrnLineItem[] = (grn.lineItems && grn.lineItems.length > 0)
      ? grn.lineItems
      : [
          {
            id: `gli-${grn.id}-default`,
            skuCode: 'SKU-FZ-MEAT-01',
            description: 'Frozen Meat Cut A1 (20kg Box)',
            expectedQty: grn.expectedQty || 100,
            receivedQty: grn.receivedQty || 100,
            lot: 'LOT-20260902-01',
            expiry: '2026-12-31',
            visionStatus: 'Matched',
            qcStatus: grn.qcStatus as any,
            qcRemarks: grn.qcRemarks || '',
            damageType: 'None',
          }
        ];

    if (!grn.lineItems || grn.lineItems.length === 0) {
      grn.lineItems = [...rawLines];
    }
    this.selectedGrnForInspection.lineItems = grn.lineItems;

    this.inspectionLineItems = rawLines.map((l) => {
      const sample = Math.max(1, Math.min(l.receivedQty, Math.ceil(l.receivedQty * 0.1)));
      const existingStatus = l.qcStatus === 'Failed' ? 'Failed' : l.qcStatus === 'Hold' ? 'Hold' : 'Passed';
      const initialFailed = l.failedQty ?? (existingStatus === 'Failed' ? l.receivedQty : (l.damagedQty || 0));
      const initialHold = l.holdQty ?? (existingStatus === 'Hold' ? l.receivedQty : 0);
      const initialPassed = l.passedQty ?? (existingStatus === 'Passed' ? Math.max(0, l.receivedQty - initialFailed - initialHold) : 0);

      return {
        id: l.id,
        skuCode: l.skuCode,
        description: l.description,
        expectedQty: l.expectedQty,
        receivedQty: l.receivedQty,
        passedQty: initialPassed,
        holdQty: initialHold,
        failedQty: initialFailed,
        lot: l.lot,
        expiry: l.expiry,
        sampleQty: sample,
        defectQty: initialFailed,
        defectCategory: initialFailed > 0 ? (l.damageType || 'Temperature Abuse / Spoilage') : 'None',
        qcStatus: existingStatus,
        qcRemarks: l.qcRemarks || (existingStatus === 'Passed' ? 'Conforming batch sample' : 'Flagged for inspection review'),
      };
    });

    this.showInspectionModal = true;
  }

  closeInspection(): void {
    this.showInspectionModal = false;
    this.selectedGrnForInspection = null;
    this.inspectionLineItems = [];
  }

  markAllLines(status: 'Passed' | 'Hold' | 'Failed'): void {
    this.inspectionLineItems.forEach((row) => {
      row.qcStatus = status;
      if (status === 'Passed') {
        row.passedQty = row.receivedQty;
        row.holdQty = 0;
        row.failedQty = 0;
        row.defectQty = 0;
        row.defectCategory = 'None';
        row.qcRemarks = 'Conforming batch sample verified';
      } else if (status === 'Hold') {
        row.passedQty = 0;
        row.holdQty = row.receivedQty;
        row.failedQty = 0;
        row.defectQty = 0;
        if (row.defectCategory === 'None') row.defectCategory = 'Lab Retest Required';
        row.qcRemarks = 'Placed on Hold awaiting chemical/microbial lab test';
      } else {
        row.passedQty = 0;
        row.holdQty = 0;
        row.failedQty = row.receivedQty;
        row.defectQty = row.receivedQty;
        if (row.defectCategory === 'None') row.defectCategory = 'Packaging Damage / Crush';
        row.qcRemarks = 'Rejected due to quality defect';
      }
    });
  }

  onQtyBreakdownChange(item: InspectionLineItemDraft, changedField: 'passed' | 'hold' | 'failed'): void {
    item.passedQty = Math.max(0, item.passedQty || 0);
    item.holdQty = Math.max(0, item.holdQty || 0);
    item.failedQty = Math.max(0, item.failedQty || 0);
    item.defectQty = item.failedQty;

    const totalAssigned = item.passedQty + item.holdQty + item.failedQty;
    if (totalAssigned > item.receivedQty) {
      if (changedField === 'failed' || changedField === 'hold') {
        item.passedQty = Math.max(0, item.receivedQty - item.holdQty - item.failedQty);
      } else if (changedField === 'passed') {
        const excess = totalAssigned - item.receivedQty;
        if (item.holdQty >= excess) {
          item.holdQty -= excess;
        } else {
          item.failedQty = Math.max(0, item.failedQty - (excess - item.holdQty));
          item.holdQty = 0;
        }
      }
    }

    if (item.failedQty > 0 && item.defectCategory === 'None') {
      item.defectCategory = 'Packaging Damage / Crush';
    } else if (item.failedQty === 0) {
      item.defectCategory = 'None';
    }

    // Determine status
    if (item.failedQty === item.receivedQty) {
      item.qcStatus = 'Failed';
    } else if (item.holdQty === item.receivedQty) {
      item.qcStatus = 'Hold';
    } else if (item.passedQty === item.receivedQty) {
      item.qcStatus = 'Passed';
    } else if (item.failedQty > 0) {
      item.qcStatus = 'Failed';
    } else if (item.holdQty > 0) {
      item.qcStatus = 'Hold';
    } else {
      item.qcStatus = 'Passed';
    }
  }

  onLineStatusChange(line: InspectionLineItemDraft): void {
    if (line.qcStatus === 'Passed') {
      line.passedQty = line.receivedQty;
      line.holdQty = 0;
      line.failedQty = 0;
      line.defectQty = 0;
      line.defectCategory = 'None';
      line.qcRemarks = 'Conforming batch sample';
    } else if (line.qcStatus === 'Hold') {
      line.passedQty = 0;
      line.holdQty = line.receivedQty;
      line.failedQty = 0;
      line.defectQty = 0;
      if (line.defectCategory === 'None') line.defectCategory = 'Lab Retest Required';
      line.qcRemarks = 'Awaiting lab validation';
    } else if (line.qcStatus === 'Failed') {
      line.passedQty = 0;
      line.holdQty = 0;
      line.failedQty = line.receivedQty;
      line.defectQty = line.receivedQty;
      if (line.defectCategory === 'None') line.defectCategory = 'Packaging Damage / Spoilage';
      line.qcRemarks = 'Defect item flagged for Quarantine Isolation';
    }
  }

  async submitInspection(): Promise<void> {
    if (!this.selectedGrnForInspection || this.isSubmittingInspection) return;

    this.isSubmittingInspection = true;
    const targetGrn = this.selectedGrnForInspection;
    const grnId = targetGrn.id;
    const originalLines = (targetGrn.lineItems && targetGrn.lineItems.length > 0)
      ? targetGrn.lineItems
      : [];

    const updatedLines: GrnLineItem[] = this.inspectionLineItems.map((draft) => {
      const originalLine = originalLines.find((d) => d.id === draft.id || d.skuCode === draft.skuCode);
      return {
        id: draft.id || originalLine?.id || `gli-${grnId}-${draft.skuCode}`,
        skuCode: draft.skuCode,
        description: draft.description,
        expectedQty: draft.expectedQty,
        receivedQty: draft.receivedQty,
        passedQty: draft.passedQty,
        holdQty: draft.holdQty,
        failedQty: draft.failedQty,
        damagedQty: draft.failedQty,
        qcStatus: draft.qcStatus as any,
        qcRemarks: draft.qcRemarks,
        damageType: draft.defectCategory !== 'None' ? draft.defectCategory : undefined,
        visionStatus: draft.qcStatus === 'Failed' ? 'Shortage' : (originalLine?.visionStatus || 'Matched'),
        lot: draft.lot,
        expiry: draft.expiry,
      };
    });

    const checklistSummary = `[QC Passed: Temp ${this.coreTempReading}°C (${this.tempCompliant ? 'Compliant' : 'Breach'}), Pkg: ${this.packagingCondition}, Seal: ${this.sealIntegrity}, COA: ${this.coaVerified ? 'Verified' : 'Missing'}] - ${this.generalQcRemarks}`;

    try {
      await this.wmsService.updateGrnIndividualQc(grnId, updatedLines, checklistSummary);
    } catch (err) {
      console.error('Error submitting QC inspection:', err);
    } finally {
      this.isSubmittingInspection = false;
      this.showInspectionModal = false;
      this.selectedGrnForInspection = null;
      this.refreshAllData();
    }

    // Offer Certificate View if passed
    const finishedGrn = this.allGrns.find((g) => g.id === grnId || g.grnNumber === grnId || (targetGrn.grnNumber && g.grnNumber === targetGrn.grnNumber));
    if (finishedGrn && finishedGrn.qcStatus === 'Passed') {
      this.viewInspectionCertificate(finishedGrn);
    }
  }

  // --- Certificate View Modal ---
  viewInspectionCertificate(grn: GrnItem): void {
    this.certificateGrn = grn;
    this.certificateNumber = `QC-CERT-${grn.grnNumber.replace('GRN-', '')}-2026`;
    this.showCertificateModal = true;
  }

  closeCertificateModal(): void {
    this.showCertificateModal = false;
    this.certificateGrn = null;
  }

  printCertificate(): void {
    window.print();
  }

  // --- Quarantine / Held Item Actions ---
  openScrapModal(item: FuaItem): void {
    this.selectedItemForAction = item;
    this.scrapReason = 'Cold Chain Breach / Physical Defect';
    this.scrapCertNumber = `SCR-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    this.scrapNotes = 'Cargo condemned due to quality inspection failure. Sent for bio-disposal.';
    this.showScrapModal = true;
  }

  openRtvModal(item: FuaItem): void {
    // Route directly to full Authorize RTV Order & Auto Debit Note workflow
    this.openCreateRtvModal(item);
  }

  openReleaseModal(item: FuaItem): void {
    this.selectedItemForAction = item;
    this.repackType = 'Outer Carton Replacement & Re-labeling';
    this.releaseRemarks = 'Outer damaged carton repacked into fresh corrugated box, inner seals verified intact, re-labeled with LPN barcode.';
    this.showReleaseModal = true;
  }

  async onConfirmScrap(): Promise<void> {
    if (!this.selectedItemForAction) return;
    await this.wmsService.scrapeFuaItem(
      this.selectedItemForAction.id,
      this.scrapReason,
      this.scrapCertNumber,
      this.scrapNotes
    );
    this.showScrapModal = false;
    this.selectedItemForAction = null;
    this.refreshAllData();
  }

  async onConfirmRtv(): Promise<void> {
    if (!this.selectedItemForAction) return;
    await this.wmsService.returnToVendorFuaItem(
      this.selectedItemForAction.id,
      this.rtvRmaNumber,
      this.rtvCarrier,
      this.rtvCreditNote
    );
    this.showRtvModal = false;
    this.selectedItemForAction = null;
    this.refreshAllData();
  }

  async onConfirmRelease(): Promise<void> {
    if (!this.selectedItemForAction) return;
    await this.wmsService.releaseFuaItemToStock(
      this.selectedItemForAction.id,
      this.releaseRemarks,
      this.repackType
    );
    this.showReleaseModal = false;
    this.selectedItemForAction = null;
    this.refreshAllData();
  }

  // --- Audit Trail Generation ---
  rebuildAuditLogs(): void {
    const logs: QcAuditEntry[] = [];

    // 1. From GRNs
    this.allGrns.forEach((g) => {
      if (g.qcStatus === 'Passed' || g.qcStatus === 'Failed' || g.qcStatus === 'Hold') {
        const skuSummary = g.lineItems.map((l) => `${l.skuCode} (${l.receivedQty} units)`).join(', ');
        logs.push({
          id: `audit-grn-${g.id}`,
          timestamp: g.date + ' ' + (g.qcStatus === 'Passed' ? '11:30 AM' : '09:15 AM'),
          type: 'Inbound Inspection',
          referenceId: g.grnNumber,
          skuSummary: skuSummary,
          inspector: this.inspectorName,
          status: g.qcStatus === 'Passed' ? 'Passed' : g.qcStatus === 'Failed' ? 'Quarantined' : 'Hold',
          details: g.qcRemarks || `Quality inspection disposition completed for dock ${g.dock}`,
          site: g.site,
        });
      }
    });

    // 2. From Disposition History (Scrap, RTV, Release)
    this.dispositionHistory.forEach((h) => {
      logs.push({
        id: `audit-disp-${h.id}`,
        timestamp: h.actionDate,
        type: h.action === 'Scrapped' ? 'Scrap Disposal' : h.action === 'Returned to Vendor' ? 'Vendor Return (RTV)' : 'Repack & Release',
        referenceId: h.fuaCode,
        skuSummary: `${h.skuCode}: ${h.description} (${h.qty} units)`,
        inspector: h.actionBy,
        status: h.action === 'Scrapped' ? 'Disposed' : h.action === 'Returned to Vendor' ? 'Returned' : 'Released',
        details: h.reason + (h.certOrRmaNumber ? ` | Ref: ${h.certOrRmaNumber}` : ''),
        site: h.site,
      });
    });

    // Sort newest first
    logs.sort((a, b) => (a.timestamp > b.timestamp ? -1 : 1));
    this.auditLogs = logs;
  }

  get filteredAuditLogs(): QcAuditEntry[] {
    let list = [...this.auditLogs];

    if (this.auditTypeFilter && this.auditTypeFilter !== 'ALL') {
      list = list.filter((log) => log.type === this.auditTypeFilter);
    }

    if (this.auditStatusFilter && this.auditStatusFilter !== 'ALL') {
      list = list.filter((log) => log.status === this.auditStatusFilter);
    }

    if (this.auditSearchTerm.trim()) {
      const q = this.auditSearchTerm.toLowerCase();
      list = list.filter(
        (log) =>
          log.referenceId.toLowerCase().includes(q) ||
          log.skuSummary.toLowerCase().includes(q) ||
          log.type.toLowerCase().includes(q) ||
          log.status.toLowerCase().includes(q) ||
          log.details.toLowerCase().includes(q) ||
          log.inspector.toLowerCase().includes(q) ||
          log.timestamp.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => {
      let valA: any = (a as any)[this.auditSortColumn] ?? '';
      let valB: any = (b as any)[this.auditSortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.auditSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.auditSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleAuditFilterPopover(): void {
    this.showAuditFilterPopover = !this.showAuditFilterPopover;
  }

  setAuditTypeFilter(t: string): void {
    this.auditTypeFilter = t;
  }

  setAuditStatusFilter(s: string): void {
    this.auditStatusFilter = s;
  }

  resetAuditFilters(): void {
    this.auditTypeFilter = 'ALL';
    this.auditStatusFilter = 'ALL';
    this.auditSearchTerm = '';
  }

  get activeAuditFiltersCount(): number {
    let count = 0;
    if (this.auditTypeFilter !== 'ALL') count++;
    if (this.auditStatusFilter !== 'ALL') count++;
    return count;
  }

  toggleAuditSort(column: string): void {
    if (this.auditSortColumn === column) {
      this.auditSortDirection = this.auditSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.auditSortColumn = column;
      this.auditSortDirection = 'asc';
    }
  }

  getAuditSortIcon(column: string): string {
    if (this.auditSortColumn !== column) return '⇅';
    return this.auditSortDirection === 'asc' ? '▲' : '▼';
  }

  // --- Disposition Filtering & Sorting ---
  toggleDispFilterPopover(): void {
    this.showDispFilterPopover = !this.showDispFilterPopover;
  }

  setDispActionFilter(action: string): void {
    this.dispositionActionFilter = action;
  }

  resetDispFilters(): void {
    this.dispositionActionFilter = 'ALL';
    this.dispositionSearchTerm = '';
  }

  get activeDispFiltersCount(): number {
    let count = 0;
    if (this.dispositionActionFilter !== 'ALL') count++;
    return count;
  }

  get filteredDispositionHistory(): QcDispositionRecord[] {
    let list = [...this.dispositionHistory];

    if (this.dispositionActionFilter && this.dispositionActionFilter !== 'ALL') {
      list = list.filter((h) => h.action === this.dispositionActionFilter);
    }

    if (this.dispositionSearchTerm.trim()) {
      const q = this.dispositionSearchTerm.toLowerCase();
      list = list.filter(
        (h) =>
          h.fuaCode.toLowerCase().includes(q) ||
          h.skuCode.toLowerCase().includes(q) ||
          h.description.toLowerCase().includes(q) ||
          h.action.toLowerCase().includes(q) ||
          h.reason.toLowerCase().includes(q) ||
          h.actionBy.toLowerCase().includes(q) ||
          h.actionDate.toLowerCase().includes(q) ||
          (h.certOrRmaNumber && h.certOrRmaNumber.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => {
      let valA: any = (a as any)[this.dispSortColumn] ?? '';
      let valB: any = (b as any)[this.dispSortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.dispSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.dispSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleDispSort(column: string): void {
    if (this.dispSortColumn === column) {
      this.dispSortDirection = this.dispSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.dispSortColumn = column;
      this.dispSortDirection = 'asc';
    }
  }

  getDispSortIcon(column: string): string {
    if (this.dispSortColumn !== column) return '⇅';
    return this.dispSortDirection === 'asc' ? '▲' : '▼';
  }


  // =========================================================================
  // RETURN TO VENDOR (RTV) REVERSE LOGISTICS LOGIC
  // =========================================================================

  async loadRtvOrders(): Promise<void> {
    this.isLoadingRtv = true;
    try {
      this.rtvOrders = await this.apiService.getRtvOrders();
      this.rtvPickTasks = await this.apiService.getRtvPickTasks();
      this.totalRtvCount = this.rtvOrders.length;
    } catch (err) {
      console.error('Error loading RTV orders:', err);
    } finally {
      this.isLoadingRtv = false;
    }
  }

  getRtvCountByStatus(status: string): number {
    return (this.rtvOrders || []).filter((o) => o.status === status).length;
  }

  get filteredRtvOrders(): WmsRtvOrder[] {
    let list = [...this.rtvOrders];
    if (this.rtvStatusFilter && this.rtvStatusFilter !== 'ALL') {
      list = list.filter((o) => o.status === this.rtvStatusFilter);
    }
    if (this.rtvSearchTerm.trim()) {
      const q = this.rtvSearchTerm.toLowerCase();
      list = list.filter(
        (o) =>
          o.rtvNumber.toLowerCase().includes(q) ||
          o.vendorRmaNumber.toLowerCase().includes(q) ||
          o.supplierName.toLowerCase().includes(q) ||
          (o.poNumber && o.poNumber.toLowerCase().includes(q)) ||
          (o.debitNoteNumber && o.debitNoteNumber.toLowerCase().includes(q)) ||
          (o.creditNoteNumber && o.creditNoteNumber.toLowerCase().includes(q)) ||
          o.status.toLowerCase().includes(q)
      );
    }
    return list;
  }

  openCreateRtvModal(item?: FuaItem): void {
    if (item) {
      this.selectedQuarantineFua = item;
      const cleanName = (item.clientName || 'VEND').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      this.newRtvVendorRma = `RMA-${cleanName}-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      this.newRtvSupplierName = item.clientName || 'Amul Dairy Cold Foods Ltd';
      this.newRtvSupplierId = item.clientId || 'cli-02';
      this.newRtvPoNumber = item.poNumber || `PO-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      this.newRtvGrnNumber = item.code || 'GRN-2026-0012';
      this.newRtvQty = item.qty || 10;
      this.newRtvUnitPrice = item.unitCost || 420;
    } else {
      const quar = this.heldItems.find((f) => this.isFuaQuarantined(f)) || this.heldItems[0];
      if (quar) {
        this.openCreateRtvModal(quar);
        return;
      }
      this.selectedQuarantineFua = null;
      this.newRtvVendorRma = `RMA-AMUL-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      this.newRtvSupplierName = 'Amul Dairy Cold Foods Ltd';
      this.newRtvSupplierId = 'cli-02';
      this.newRtvPoNumber = 'PO-2026-8812';
      this.newRtvGrnNumber = 'GRN-2026-0012';
      this.newRtvQty = 25;
      this.newRtvUnitPrice = 420;
    }
    this.showCreateRtvModal = true;
  }

  async submitCreateRtv(): Promise<void> {
    if (!this.newRtvVendorRma.trim() || this.newRtvQty <= 0) return;
    this.isSubmittingRtv = true;
    try {
      const line: CreateRtvLineDto = {
        fuaId: this.selectedQuarantineFua?.id,
        lpnNumber: this.selectedQuarantineFua?.code || 'LPN-BHW-2026-000105-PLT-FZ',
        skuCode: this.selectedQuarantineFua?.skuCode || 'TEST-SOFT-DEL-SKU-99',
        skuName: this.selectedQuarantineFua?.skuDescription || 'Frozen Food Item Grade A',
        lotNumber: this.selectedQuarantineFua?.lot || 'LOT-20260902-01',
        expiryDate: this.selectedQuarantineFua?.expiry || '2026-12-31',
        quantity: this.newRtvQty,
        uom: this.selectedQuarantineFua?.uom || 'EA',
        unitPrice: this.newRtvUnitPrice,
        sourceZone: this.selectedQuarantineFua?.zone || 'ZN-QUAR',
        sourceBin: this.selectedQuarantineFua?.binLocation || 'BIN-QUAR-01-A01',
        defectCategory: this.newRtvDefectCategory,
        defectRemarks: this.newRtvRemarks
      };

      const dto: CreateRtvOrderDto = {
        vendorRmaNumber: this.newRtvVendorRma,
        supplierClientId: this.newRtvSupplierId,
        supplierName: this.newRtvSupplierName,
        supplierEmail: 'claims@supplier.com',
        poNumber: this.newRtvPoNumber,
        grnNumber: this.newRtvGrnNumber,
        warehouseId: 'ORG-01',
        site: this.currentSite,
        carrierName: this.newRtvCarrier,
        remarks: this.newRtvRemarks,
        lines: [line]
      };

      await this.apiService.createRtvOrder(dto);
      this.showCreateRtvModal = false;
      await this.loadRtvOrders();
    } catch (err) {
      console.error('Error creating RTV order:', err);
    } finally {
      this.isSubmittingRtv = false;
    }
  }

    @ViewChild('rtvQrScanner') rtvQrScanner?: QrScannerComponent;

  openCameraForRtvPick(order?: WmsRtvOrder): void {
    if (order) {
      this.openRfPickModal(order);
    }
    setTimeout(() => {
      this.rtvQrScanner?.openScannerDialog();
    }, 150);
  }

  onRtvCameraBarcodeScanned(code: string): void {
    if (!code) return;
    const parsed = parseQRCodeData(code);
    const extracted = (parsed['LPN'] || parsed['PALLET'] || parsed['RAW'] || code).trim();
    this.rfScannedBarcode = extracted;

    const task = this.activePickTask || this.rtvPickTasks.find((t) => t.rtvOrderId === this.selectedRtvForPick?.id);
    const expected = (task ? task.lpnNumber : (this.selectedRtvForPick?.lines?.[0]?.lpnNumber || '')).trim();

    if (extracted.toUpperCase() === expected.toUpperCase()) {
      this.rfScanSuccess = true;
      this.rfScanError = '';
      this.playAudioBeep(880, 150);
    } else {
      this.rfScanSuccess = false;
      this.rfScanError = `Barcode mismatch! Expected [${expected}], scanned [${extracted}]`;
      this.playAudioBuzz();
    }
  }

  private playAudioBeep(freq = 880, duration = 120): void {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration / 1000);
    } catch {}
  }

  private playAudioBuzz(freq = 220, duration = 200): void {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration / 1000);
    } catch {}
  }

  openRfPickModal(order: WmsRtvOrder): void {
    this.selectedRtvForPick = order;
    this.activePickTask = this.rtvPickTasks.find((t) => t.rtvOrderId === order.id && t.status === 'ASSIGNED') || null;
    this.rfScannedBarcode = '';
    this.rfScanSuccess = false;
    this.rfScanError = '';
    this.showRfPickModal = true;
  }

  simulateRfBarcodeScan(): void {
    if (this.activePickTask) {
      this.rfScannedBarcode = this.activePickTask.lpnNumber;
      this.rfScanSuccess = true;
      this.rfScanError = '';
      this.playAudioBeep(880, 120);
    } else if (this.selectedRtvForPick?.lines && this.selectedRtvForPick.lines.length > 0) {
      this.rfScannedBarcode = this.selectedRtvForPick.lines[0].lpnNumber;
      this.rfScanSuccess = true;
      this.rfScanError = '';
      this.playAudioBeep(880, 120);
    }
  }

  async submitRfPick(): Promise<void> {
    if (!this.selectedRtvForPick) return;
    const task = this.activePickTask || this.rtvPickTasks.find((t) => t.rtvOrderId === this.selectedRtvForPick?.id);
    if (!task) return;

    if (this.rfScannedBarcode.trim().toUpperCase() !== task.lpnNumber.trim().toUpperCase()) {
      this.rfScanError = `Barcode mismatch! Expected [${task.lpnNumber}], scanned [${this.rfScannedBarcode}]`;
      this.rfScanSuccess = false;
      return;
    }

    this.isSubmittingRfPick = true;
    try {
      const dto: RtvPickConfirmDto = {
        taskId: task.id,
        scannedLpn: this.rfScannedBarcode,
        targetStagingLocation: 'STAGE-OUT-RTV',
        remarks: 'Scanned at Quarantine Bin via RF Scanner'
      };
      await this.apiService.confirmRtvPick(task.id, dto);
      this.showRfPickModal = false;
      await this.loadRtvOrders();
    } catch (err: any) {
      this.rfScanError = err?.message || 'Error confirming RF pick';
    } finally {
      this.isSubmittingRfPick = false;
    }
  }

  openShipConfirmModal(order: WmsRtvOrder): void {
    this.selectedRtvForShip = order;
    this.shipDockDoor = 'DOCK-03';
    this.shipCarrier = order.carrierName || 'ColdLogistics Express Fleet';
    this.shipVehicleNumber = order.vehicleNumber || 'MH-04-AZ-9988';
    this.shipTrackingNumber = `TRK-EXP-${Math.floor(10000 + Math.random() * 89999)}`;
    this.shipRemarks = 'Gate pass issued. Pallet dispatched to vendor reefer truck.';
    this.showShipConfirmModal = true;
  }

  async submitShipConfirm(): Promise<void> {
    if (!this.selectedRtvForShip?.id) return;
    this.isSubmittingShip = true;
    try {
      const dto: RtvShipConfirmDto = {
        scannedDockDoor: this.shipDockDoor,
        carrierName: this.shipCarrier,
        vehicleNumber: this.shipVehicleNumber,
        trackingNumber: this.shipTrackingNumber,
        dispatchRemarks: this.shipRemarks
      };
      await this.apiService.confirmRtvShipDispatch(this.selectedRtvForShip.id, dto);
      this.showShipConfirmModal = false;
      await this.loadRtvOrders();
      this.refreshAllData();
    } catch (err) {
      console.error('Error confirming ship dispatch:', err);
    } finally {
      this.isSubmittingShip = false;
    }
  }

  openCreditReconcileModal(order: WmsRtvOrder): void {
    this.selectedRtvForCredit = order;
    const cleanSup = (order.supplierName || 'VEND').replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase();
    this.vendorCreditNoteNumber = `CN-${cleanSup}-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    this.vendorCreditAmount = Math.round(order.totalAmount * 1.18 * 100) / 100;
    this.creditSettlementRemarks = `Vendor Credit Note verified against Debit Note ${order.debitNoteNumber || ''}. Full account credit granted.`;
    this.showCreditReconcileModal = true;
  }

  async submitCreditReconcile(): Promise<void> {
    if (!this.selectedRtvForCredit?.id || !this.vendorCreditNoteNumber.trim()) return;
    this.isSubmittingCredit = true;
    try {
      const dto: RtvCreditReconciliationDto = {
        creditNoteNumber: this.vendorCreditNoteNumber,
        creditNoteAmount: this.vendorCreditAmount,
        settlementRemarks: this.creditSettlementRemarks
      };
      await this.apiService.reconcileRtvCreditNote(this.selectedRtvForCredit.id, dto);
      this.showCreditReconcileModal = false;
      await this.loadRtvOrders();
    } catch (err) {
      console.error('Error reconciling credit note:', err);
    } finally {
      this.isSubmittingCredit = false;
    }
  }

  viewRtvDetails(order: WmsRtvOrder): void {
    this.viewingRtvOrder = order;
    this.showRtvDetailsModal = true;
  }

  getRtvStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (status) {
      case 'RTV_AUTHORIZED': return 'warn';
      case 'RTV_PICKED': return 'info';
      case 'RTV_DISPATCHED': return 'secondary';
      case 'RTV_CLOSED': return 'success';
      case 'RTV_CANCELLED': return 'danger';
      default: return 'secondary';
    }
  }

  // =========================================================================
  // OUTBOUND PRE-SHIP QUALITY & ACCURACY AUDIT CONSOLE
  // =========================================================================
  loadOutboundDispatches(): void {
    const siteDispatches = this.wmsService.dispatches.filter(d => d.site === this.currentSite);
    this.outboundDispatches = siteDispatches;
  }

  get filteredOutboundDispatches(): any[] {
    let list = [...this.outboundDispatches];
    if (this.outboundAuditSearchTerm.trim()) {
      const q = this.outboundAuditSearchTerm.toLowerCase();
      list = list.filter(d =>
        (d.dispatchCode && d.dispatchCode.toLowerCase().includes(q)) ||
        (d.carrier && d.carrier.toLowerCase().includes(q)) ||
        (d.truckPlate && d.truckPlate.toLowerCase().includes(q)) ||
        (d.dockDoor && d.dockDoor.toLowerCase().includes(q)) ||
        (d.stagingLane && d.stagingLane.toLowerCase().includes(q)) ||
        (d.status && d.status.toLowerCase().includes(q))
      );
    }
    return list;
  }

  get outboundPassedCount(): number {
    return this.outboundDispatches.filter(d => d.qcAuditPassed).length;
  }

  get outboundHoldCount(): number {
    return this.outboundDispatches.filter(d => d.status === 'QC Hold').length;
  }

  openOutboundAudit(disp: any): void {
    this.selectedDispatchForAudit = disp;
    this.auditTempReading = -21.4;
    this.auditSealIntact = true;
    this.auditPackagingPassed = true;
    this.auditRemarks = 'Pre-ship cold chain temperature and tamper-evident seal verified compliant.';
    this.showOutboundAuditModal = true;
  }

  approveOutboundPreShip(): void {
    if (!this.selectedDispatchForAudit) return;
    this.selectedDispatchForAudit.materialStatusCheckPassed = true;
    this.selectedDispatchForAudit.qcAuditPassed = true;
    this.selectedDispatchForAudit.qcAuditedBy = this.currentUser?.name || 'QA Officer';
    this.selectedDispatchForAudit.qcAuditedAt = new Date().toISOString().substring(0, 19).replace('T', ' ');
    if (this.selectedDispatchForAudit.status === 'QC Hold') {
      this.selectedDispatchForAudit.status = 'Ready for Loading';
    }

    this.auditLogs.unshift({
      id: 'AUD-OUT-' + Date.now(),
      timestamp: new Date().toISOString().substring(0, 10) + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'Outbound Pre-Ship Audit',
      referenceId: this.selectedDispatchForAudit.dispatchCode,
      skuSummary: 'Outbound Pre-Ship Cold Chain & Tamper-Evident Seal Verified',
      inspector: this.currentUser?.name || 'QA Officer',
      status: 'Passed',
      details: `Temp: ${this.auditTempReading}°C (Compliant) | Seal: ${this.auditSealIntact ? 'INTACT' : 'BROKEN'} | Pkg: ${this.auditPackagingPassed ? 'PASSED' : 'DAMAGED'} | Notes: ${this.auditRemarks}`,
      site: this.currentSite
    });

    this.showOutboundAuditModal = false;
    alert(`Shipment ${this.selectedDispatchForAudit.dispatchCode} passed QA Pre-Ship Inspection and is cleared for dock loading!`);
  }

  placeOutboundSecurityHold(): void {
    if (!this.selectedDispatchForAudit) return;
    this.selectedDispatchForAudit.status = 'QC Hold';
    this.selectedDispatchForAudit.materialStatusCheckPassed = false;
    this.selectedDispatchForAudit.qcAuditPassed = false;
    this.selectedDispatchForAudit.qcRemarks = this.auditRemarks || 'Failed Pre-Ship Quality / Temp Audit';

    // Place related staged soft allocations or inventory on hold
    const siteFuas = this.wmsService.fuas.filter(f => f.site === this.currentSite);
    siteFuas.forEach(f => {
      if (f.binLocation && (f.binLocation.includes('STAGE') || f.binLocation.includes('DOCK') || f.binLocation.includes('OUT'))) {
        f.status = 'QC Hold';
        f.materialStatus = 'QC_HOLD';
      }
    });

    this.auditLogs.unshift({
      id: 'AUD-OUT-' + Date.now(),
      timestamp: new Date().toISOString().substring(0, 10) + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'Outbound Pre-Ship Hold',
      referenceId: this.selectedDispatchForAudit.dispatchCode,
      skuSummary: 'Outbound Security & Temp Hold Enforced',
      inspector: this.currentUser?.name || 'QA Officer',
      status: 'Hold',
      details: `CRITICAL QA HOLD: ${this.auditRemarks} (Temp: ${this.auditTempReading}°C). Final shipment blocked at dock door!`,
      site: this.currentSite
    });

    this.showOutboundAuditModal = false;
    alert(`SECURITY HOLD ENFORCED: Shipment ${this.selectedDispatchForAudit.dispatchCode} placed on QC Hold! Outbound vehicle loading is blocked!`);
  }
}
