import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { WmsService } from '../../core/services/wms.service';
import type { FuaItem, GrnItem, GrnLineItem, QcDispositionRecord, SiteName, UserProfile } from '../../core/models/wms.types';

export interface InspectionLineItemDraft {
  id: string;
  skuCode: string;
  description: string;
  expectedQty: number;
  receivedQty: number;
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
  type: 'Inbound Inspection' | 'Scrap Disposal' | 'Vendor Return (RTV)' | 'Repack & Release' | 'Hold Placed';
  referenceId: string;
  skuSummary: string;
  inspector: string;
  status: 'Passed' | 'Hold' | 'Quarantined' | 'Disposed' | 'Returned' | 'Released';
  details: string;
  site: SiteName;
}

@Component({
  selector: 'app-qc-disposition',
  standalone: false,
  templateUrl: './qc-disposition.component.html',
  styleUrl: './qc-disposition.component.css',
})
export class QcDispositionComponent implements OnInit, OnDestroy {
  currentSite: SiteName = 'CFS Bhiwandi';
  currentUser: UserProfile | null = null;
  private subs: Subscription = new Subscription();

  // Navigation Tabs
  activeTab: 'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs' = 'inbound-qc';

  // Inbound QC Queue Data
  allGrns: GrnItem[] = [];
  filteredGrns: GrnItem[] = [];
  grnFilter: 'all' | 'pending' | 'hold' | 'completed' = 'pending';
  grnSearchTerm = '';

  // Active Quarantine / Held Items Data
  heldItems: FuaItem[] = [];
  filteredHeldItems: FuaItem[] = [];
  heldFilter: 'all' | 'hold' | 'quarantine' = 'all';
  heldSearchTerm = '';

  // Disposition History Data
  dispositionHistory: QcDispositionRecord[] = [];
  dispositionSearchTerm = '';

  // Audit Logs Data
  auditLogs: QcAuditEntry[] = [];
  auditSearchTerm = '';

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

  constructor(public wmsService: WmsService) {}

  ngOnInit(): void {
    this.subs.add(
      this.wmsService.currentSite$.subscribe((s) => {
        this.currentSite = s;
        this.refreshAllData();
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

  refreshAllData(): void {
    // 1. Inbound GRNs
    this.allGrns = this.wmsService.grns.filter((g) => g.site === this.currentSite);
    this.pendingInboundQcCount = this.allGrns.filter(
      (g) => g.qcStatus === 'Pending QC' || g.qcStatus === 'Pending Manager Verification' || g.qcStatus === 'Hold'
    ).length;
    this.passedTodayCount = this.allGrns.filter((g) => g.qcStatus === 'Passed').length;
    this.applyGrnFilters();

    // 2. FUAs in Hold or Quarantine
    const siteFuas = this.wmsService.fuas.filter((f) => f.site === this.currentSite);
    this.heldItems = siteFuas.filter((f) => f.status === 'QC Hold' || f.status === 'Quarantined');
    this.totalHeldCount = siteFuas.filter((f) => f.status === 'QC Hold').length;
    this.totalQuarantineCount = siteFuas.filter((f) => f.status === 'Quarantined').length;
    this.applyHeldFilters();

    // 3. Rebuild Audit Logs
    this.rebuildAuditLogs();
  }

  setTab(tab: 'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs'): void {
    this.activeTab = tab;
    this.wmsService.setQcActiveTab(tab);
  }

  // --- Inbound QC Queue Filtering ---
  setGrnFilter(filter: 'all' | 'pending' | 'hold' | 'completed'): void {
    this.grnFilter = filter;
    this.applyGrnFilters();
  }

  applyGrnFilters(): void {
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

    if (this.grnSearchTerm.trim()) {
      const q = this.grnSearchTerm.toLowerCase();
      list = list.filter(
        (g) =>
          g.grnNumber.toLowerCase().includes(q) ||
          g.supplierName.toLowerCase().includes(q) ||
          g.dock.toLowerCase().includes(q) ||
          g.truckPlate.toLowerCase().includes(q) ||
          g.lineItems.some((l) => l.skuCode.toLowerCase().includes(q) || l.description.toLowerCase().includes(q))
      );
    }

    this.filteredGrns = list;
  }

  // --- Held Items Filtering ---
  setHeldFilter(filter: 'all' | 'hold' | 'quarantine'): void {
    this.heldFilter = filter;
    this.applyHeldFilters();
  }

  applyHeldFilters(): void {
    let list = [...this.heldItems];

    if (this.heldFilter === 'hold') {
      list = list.filter((item) => item.status === 'QC Hold');
    } else if (this.heldFilter === 'quarantine') {
      list = list.filter((item) => item.status === 'Quarantined');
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
          item.binLocation.toLowerCase().includes(term)
      );
    }

    this.filteredHeldItems = list;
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
    this.inspectionLineItems = grn.lineItems.map((l) => {
      const sample = Math.max(1, Math.min(l.receivedQty, Math.ceil(l.receivedQty * 0.1)));
      const existingStatus = l.qcStatus === 'Failed' ? 'Failed' : l.qcStatus === 'Hold' ? 'Hold' : 'Passed';
      return {
        id: l.id,
        skuCode: l.skuCode,
        description: l.description,
        expectedQty: l.expectedQty,
        receivedQty: l.receivedQty,
        lot: l.lot,
        expiry: l.expiry,
        sampleQty: sample,
        defectQty: l.qcStatus === 'Failed' ? l.receivedQty : 0,
        defectCategory: l.qcStatus === 'Failed' ? (l.damageType || 'Temperature Abuse / Spoilage') : 'None',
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
        row.defectQty = 0;
        row.defectCategory = 'None';
        row.qcRemarks = 'Conforming batch sample verified';
      } else if (status === 'Hold') {
        row.qcRemarks = 'Placed on Hold awaiting chemical/microbial lab test';
      } else {
        row.defectQty = row.receivedQty;
        row.defectCategory = 'Non-Conformance / Defect';
        row.qcRemarks = 'Rejected due to quality defect';
      }
    });
  }

  onLineStatusChange(line: InspectionLineItemDraft): void {
    if (line.qcStatus === 'Passed') {
      line.defectQty = 0;
      line.defectCategory = 'None';
      line.qcRemarks = 'Conforming batch sample';
    } else if (line.qcStatus === 'Hold') {
      if (line.defectCategory === 'None') line.defectCategory = 'Lab Retest Required';
      line.qcRemarks = 'Awaiting lab validation';
    } else if (line.qcStatus === 'Failed') {
      if (line.defectQty === 0) line.defectQty = line.receivedQty;
      if (line.defectCategory === 'None') line.defectCategory = 'Packaging Damage / Spoilage';
      line.qcRemarks = 'Defect item flagged for Quarantine Isolation';
    }
  }

  async submitInspection(): Promise<void> {
    if (!this.selectedGrnForInspection) return;

    const grnId = this.selectedGrnForInspection.id;
    const updatedLines: GrnLineItem[] = this.selectedGrnForInspection.lineItems.map((originalLine) => {
      const draft = this.inspectionLineItems.find((d) => d.id === originalLine.id);
      if (!draft) return originalLine;

      return {
        ...originalLine,
        qcStatus: draft.qcStatus,
        qcRemarks: draft.qcRemarks,
        damagedQty: draft.defectQty,
        damageType: draft.defectCategory !== 'None' ? draft.defectCategory : undefined,
        visionStatus: draft.qcStatus === 'Failed' ? 'Shortage' : originalLine.visionStatus,
      };
    });

    const checklistSummary = `[QC Passed: Temp ${this.coreTempReading}°C (${this.tempCompliant ? 'Compliant' : 'Breach'}), Pkg: ${this.packagingCondition}, Seal: ${this.sealIntegrity}, COA: ${this.coaVerified ? 'Verified' : 'Missing'}] - ${this.generalQcRemarks}`;

    await this.wmsService.updateGrnIndividualQc(grnId, updatedLines, checklistSummary);

    this.showInspectionModal = false;
    this.refreshAllData();

    // Offer Certificate View if passed
    const finishedGrn = this.allGrns.find((g) => g.id === grnId);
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
    this.selectedItemForAction = item;
    this.rtvRmaNumber = `RMA-VENDOR-${Math.floor(10000 + Math.random() * 89999)}`;
    this.rtvCarrier = 'Apex Cold Freight Fleet';
    this.rtvCreditNote = `CN-2026-${Math.floor(5000 + Math.random() * 4999)}`;
    this.rtvReason = 'Supplier Quality Non-Conformance';
    this.showRtvModal = true;
  }

  openReleaseModal(item: FuaItem): void {
    this.selectedItemForAction = item;
    this.repackType = 'Outer Carton Replacement & Re-labeling';
    this.releaseRemarks = 'Outer damaged carton repacked into fresh corrugated box, inner seals verified intact, re-labeled with LPN barcode.';
    this.showReleaseModal = true;
  }

  onConfirmScrap(): void {
    if (!this.selectedItemForAction) return;
    this.wmsService.scrapeFuaItem(
      this.selectedItemForAction.id,
      this.scrapReason,
      this.scrapCertNumber,
      this.scrapNotes
    );
    this.showScrapModal = false;
    this.refreshAllData();
  }

  onConfirmRtv(): void {
    if (!this.selectedItemForAction) return;
    this.wmsService.returnToVendorFuaItem(
      this.selectedItemForAction.id,
      this.rtvRmaNumber,
      this.rtvCarrier,
      this.rtvCreditNote
    );
    this.showRtvModal = false;
    this.refreshAllData();
  }

  onConfirmRelease(): void {
    if (!this.selectedItemForAction) return;
    this.wmsService.releaseFuaItemToStock(
      this.selectedItemForAction.id,
      this.releaseRemarks,
      this.repackType
    );
    this.showReleaseModal = false;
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
    if (!this.auditSearchTerm.trim()) return this.auditLogs;
    const q = this.auditSearchTerm.toLowerCase();
    return this.auditLogs.filter(
      (log) =>
        log.referenceId.toLowerCase().includes(q) ||
        log.skuSummary.toLowerCase().includes(q) ||
        log.type.toLowerCase().includes(q) ||
        log.status.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q)
    );
  }

  get filteredDispositionHistory(): QcDispositionRecord[] {
    if (!this.dispositionSearchTerm.trim()) return this.dispositionHistory;
    const q = this.dispositionSearchTerm.toLowerCase();
    return this.dispositionHistory.filter(
      (h) =>
        h.fuaCode.toLowerCase().includes(q) ||
        h.skuCode.toLowerCase().includes(q) ||
        h.description.toLowerCase().includes(q) ||
        h.action.toLowerCase().includes(q) ||
        h.reason.toLowerCase().includes(q) ||
        (h.certOrRmaNumber && h.certOrRmaNumber.toLowerCase().includes(q))
    );
  }
}
