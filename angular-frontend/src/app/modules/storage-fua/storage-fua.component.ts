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
import type { FuaItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-storage-fua',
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
    TooltipModule
  ],
  templateUrl: './storage-fua.component.html',
  styleUrl: './storage-fua.component.css',
})
export class StorageFuaComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteFuas: FuaItem[] = [];

  // Search & Filter
  searchQuery = '';
  statusFilter = 'ALL';
  zoneFilter = 'ALL';
  zones: string[] = ['ALL'];

  // Filter Popover State
  showFilterPopover = false;

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  setStatusFilter(status: string): void {
    this.statusFilter = status;
  }

  setZoneFilter(zone: string): void {
    this.zoneFilter = zone;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.zoneFilter = 'ALL';
    this.searchQuery = '';
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.searchQuery.trim()) count++;
    if (this.statusFilter !== 'ALL') count++;
    if (this.zoneFilter !== 'ALL') count++;
    return count;
  }

  get totalUnitsStored(): number {
    return this.siteFuas.reduce((sum, f) => sum + (f.qty || 0), 0);
  }

  get availableCount(): number {
    return this.siteFuas.filter((f) => f.status === 'Available').length;
  }

  get reservedCount(): number {
    return this.siteFuas.filter((f) => f.status === 'Reserved').length;
  }

  get qcHoldCount(): number {
    return this.siteFuas.filter((f) => f.status === 'QC Hold').length;
  }

  get quarantinedCount(): number {
    return this.siteFuas.filter((f) => f.status === 'Quarantined').length;
  }

  // Sorting
  sortColumn: string = 'code';
  sortDirection: 'asc' | 'desc' = 'asc';

  showSplitModal = false;
  selectedFuaId: string | null = null;
  splitQty = 10;

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.fuas$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteFuas = this.wmsService.fuas.filter((f) => f.site === this.currentSite);
    
    // Extract unique zones for filter
    const zSet = new Set<string>();
    this.siteFuas.forEach((f) => {
      if (f.zone) zSet.add(f.zone);
    });
    this.zones = ['ALL', ...Array.from(zSet)];
  }

  get filteredFuas(): FuaItem[] {
    const q = this.searchQuery.toLowerCase().trim();
    const filtered = this.siteFuas.filter((f) => {
      const matchSearch =
        !q ||
        f.code.toLowerCase().includes(q) ||
        f.skuCode.toLowerCase().includes(q) ||
        f.skuDescription.toLowerCase().includes(q) ||
        f.lot.toLowerCase().includes(q) ||
        f.binLocation.toLowerCase().includes(q) ||
        f.zone.toLowerCase().includes(q);

      const matchStatus = this.statusFilter === 'ALL' || f.status === this.statusFilter;
      const matchZone = this.zoneFilter === 'ALL' || f.zone === this.zoneFilter;

      return matchSearch && matchStatus && matchZone;
    });

    // Apply Sorting
    return filtered.sort((a, b) => {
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
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return '⇅';
    return this.sortDirection === 'asc' ? '▲' : '▼';
  }

  onToggleQcHold(id: string): void {
    this.wmsService.toggleFuaQcHold(id);
  }

  // LPN Rule Engine Generator & Tester State
  showRuleGeneratorModal = false;
  genFacility = 'BHW';
  genContainerType = 'PLT';
  genStorageSubtype = 'FZ';
  genCount = 3;
  isGeneratingLpns = false;
  generatedLpnsList: string[] = [];
  lpnRulePreview: any = null;
  copiedLpn: string | null = null;

  async openRuleGenerator(): Promise<void> {
    this.genFacility = this.currentSite.includes('Noida') ? 'NOD' : 'BHW';
    this.showRuleGeneratorModal = true;
    await this.loadRulePreview();
  }

  closeRuleGenerator(): void {
    this.showRuleGeneratorModal = false;
  }

  async loadRulePreview(): Promise<void> {
    try {
      this.lpnRulePreview = await this.wmsService.previewLpnRule(
        this.genFacility,
        this.genContainerType,
        this.genStorageSubtype
      );
    } catch (e) {
      console.warn('Failed to load LPN rule preview', e);
    }
  }

  async onGenerateBatchLpns(): Promise<void> {
    this.isGeneratingLpns = true;
    try {
      const results = await this.wmsService.generateLpns(
        this.genFacility,
        this.genContainerType,
        this.genStorageSubtype,
        this.genCount
      );
      this.generatedLpnsList = results;
      await this.loadRulePreview();
    } catch (e) {
      console.error('LPN generation failed', e);
    } finally {
      this.isGeneratingLpns = false;
    }
  }

  copyToClipboard(lpn: string): void {
    navigator.clipboard?.writeText(lpn);
    this.copiedLpn = lpn;
    setTimeout(() => {
      if (this.copiedLpn === lpn) this.copiedLpn = null;
    }, 2000);
  }

  onOpenSplitModal(id: string): void {
    this.selectedFuaId = id;
    this.showSplitModal = true;
  }

  onConfirmSplit(): void {
    if (this.selectedFuaId && this.splitQty > 0) {
      const fua = this.siteFuas.find((f) => f.id === this.selectedFuaId);
      if (fua) {
        const passQty = Math.max(0, fua.qty - this.splitQty);
        this.wmsService.splitLpn(this.selectedFuaId, passQty, this.splitQty, 'Quality Inspection Split');
      }
      this.showSplitModal = false;
    }
  }
}
