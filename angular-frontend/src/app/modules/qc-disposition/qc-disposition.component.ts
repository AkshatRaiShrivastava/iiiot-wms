import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { FuaItem, QcDispositionRecord, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-qc-disposition',
  standalone: false,
  templateUrl: './qc-disposition.component.html',
  styleUrl: './qc-disposition.component.css',
})
export class QcDispositionComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  heldItems: FuaItem[] = [];
  filteredItems: FuaItem[] = [];
  dispositionHistory: QcDispositionRecord[] = [];

  activeTab: 'all' | 'hold' | 'quarantine' | 'history' = 'all';
  searchTerm = '';

  // KPI Metrics
  totalHeldCount = 0;
  totalQuarantineCount = 0;
  totalScrappedCount = 0;
  totalRtvCount = 0;

  // Modal States
  showScrapModal = false;
  showRtvModal = false;
  showReleaseModal = false;

  selectedItemForAction: FuaItem | null = null;

  // Scrape Form
  scrapReason = 'Temperature Anomaly / Spoilage';
  scrapCertNumber = `SCR-2026-${Math.floor(1000 + Math.random() * 8999)}`;
  scrapNotes = '';

  // RTV Form
  rtvRmaNumber = `RMA-VENDOR-${Math.floor(10000 + Math.random() * 89999)}`;
  rtvCarrier = 'Apex Cold Logistics Fleet';
  rtvCreditNote = `CN-2026-${Math.floor(5000 + Math.random() * 4999)}`;

  // Release & Repack Form
  repackType = 'Outer Carton Replacement & Re-labeling';
  releaseRemarks = 'Outer damaged carton repacked into fresh corrugated box, inner seals verified intact, re-labeled with LPN barcode.';

  constructor(public wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.fuas$.subscribe(() => this.updateData());
    this.wmsService.qcDispositions$.subscribe((history) => {
      this.dispositionHistory = history.filter((h) => h.site === this.currentSite);
      this.totalScrappedCount = this.dispositionHistory.filter((h) => h.action === 'Scrapped').length;
      this.totalRtvCount = this.dispositionHistory.filter((h) => h.action === 'Returned to Vendor').length;
    });
  }

  updateData(): void {
    const siteFuas = this.wmsService.fuas.filter((f) => f.site === this.currentSite);
    
    this.heldItems = siteFuas.filter((f) => f.status === 'QC Hold' || f.status === 'Quarantined');
    this.totalHeldCount = siteFuas.filter((f) => f.status === 'QC Hold').length;
    this.totalQuarantineCount = siteFuas.filter((f) => f.status === 'Quarantined').length;

    this.applyFilters();
  }

  setTab(tab: 'all' | 'hold' | 'quarantine' | 'history'): void {
    this.activeTab = tab;
    this.applyFilters();
  }

  applyFilters(): void {
    let result = [...this.heldItems];

    if (this.activeTab === 'hold') {
      result = result.filter((item) => item.status === 'QC Hold');
    } else if (this.activeTab === 'quarantine') {
      result = result.filter((item) => item.status === 'Quarantined');
    }

    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(
        (item) =>
          item.code.toLowerCase().includes(term) ||
          item.skuCode.toLowerCase().includes(term) ||
          item.skuDescription.toLowerCase().includes(term) ||
          item.clientName.toLowerCase().includes(term) ||
          item.lot.toLowerCase().includes(term)
      );
    }

    this.filteredItems = result;
  }

  openScrapModal(item: FuaItem): void {
    this.selectedItemForAction = item;
    this.scrapReason = 'Temperature Anomaly / Spoilage';
    this.scrapCertNumber = `SCR-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    this.scrapNotes = 'Cargo condemned due to quality inspection failure. Sent for bio-disposal.';
    this.showScrapModal = true;
  }

  openRtvModal(item: FuaItem): void {
    this.selectedItemForAction = item;
    this.rtvRmaNumber = `RMA-VENDOR-${Math.floor(10000 + Math.random() * 89999)}`;
    this.rtvCarrier = 'Apex Cold Freight Fleet';
    this.rtvCreditNote = `CN-2026-${Math.floor(5000 + Math.random() * 4999)}`;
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
  }

  onConfirmRelease(): void {
    if (!this.selectedItemForAction) return;
    this.wmsService.releaseFuaItemToStock(
      this.selectedItemForAction.id,
      this.releaseRemarks,
      this.repackType
    );
    this.showReleaseModal = false;
  }
}
