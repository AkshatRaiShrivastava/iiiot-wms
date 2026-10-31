import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { WmsService } from '../../core/services/wms.service';
import type { ItemWiseInventory, ItemLotSummary, SiteName } from '../../core/models/wms.types';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-item-wise-inventory',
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
  ],
  templateUrl: './item-wise-inventory.component.html',
  styleUrl: './item-wise-inventory.component.css',
})
export class ItemWiseInventoryComponent implements OnInit, OnDestroy {
  currentSite: SiteName = 'CFS Bhiwandi';
  itemInventoryList: ItemWiseInventory[] = [];
  filteredItems: ItemWiseInventory[] = [];
  
  searchQuery = '';
  statusFilter: 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'HAS_HOLD' | 'HAS_QUARANTINE' = 'ALL';
  categoryFilter = 'ALL';
  categories: string[] = ['ALL'];

  // Filter Popover State
  showFilterPopover = false;

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  setStatusFilter(status: 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'HAS_HOLD' | 'HAS_QUARANTINE'): void {
    this.statusFilter = status;
    this.applyFilter();
  }

  setCategoryFilter(cat: string): void {
    this.categoryFilter = cat;
    this.applyFilter();
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.categoryFilter = 'ALL';
    this.searchQuery = '';
    this.applyFilter();
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'ALL') count++;
    if (this.categoryFilter !== 'ALL') count++;
    return count;
  }

  get inStockCount(): number {
    return this.itemInventoryList.filter((i) => i.availableQty > 0).length;
  }

  get lowStockCount(): number {
    return this.itemInventoryList.filter((i) => i.stockStatus === 'Low Stock').length;
  }

  get outOfStockCount(): number {
    return this.itemInventoryList.filter((i) => i.totalOnHandQty === 0).length;
  }

  get qcHoldCount(): number {
    return this.itemInventoryList.filter((i) => i.qcHoldQty > 0).length;
  }

  get quarantineCount(): number {
    return this.itemInventoryList.filter((i) => i.quarantinedQty > 0).length;
  }

  // Sorting
  sortColumn: string = 'skuCode';
  sortDirection: 'asc' | 'desc' = 'asc';

  // Modal Search, Filter & Sorting
  modalSearchQuery = '';
  modalStatusFilter = 'ALL';
  modalZoneFilter = 'ALL';
  modalClientFilter = 'ALL';
  modalZones: string[] = ['ALL'];
  modalClients: string[] = ['ALL'];
  modalSortColumn: string = 'fuaCode';
  modalSortDirection: 'asc' | 'desc' = 'asc';
  showModalFilterPopover = false;

  get modalActiveFiltersCount(): number {
    let count = 0;
    if (this.modalStatusFilter !== 'ALL') count++;
    if (this.modalZoneFilter !== 'ALL') count++;
    if (this.modalClientFilter !== 'ALL') count++;
    return count;
  }

  toggleModalFilterPopover(): void {
    this.showModalFilterPopover = !this.showModalFilterPopover;
  }

  setModalStatusFilter(status: string): void {
    this.modalStatusFilter = status;
  }

  setModalZoneFilter(zone: string): void {
    this.modalZoneFilter = zone;
  }

  setModalClientFilter(client: string): void {
    this.modalClientFilter = client;
  }

  resetModalFilters(): void {
    this.modalStatusFilter = 'ALL';
    this.modalZoneFilter = 'ALL';
    this.modalClientFilter = 'ALL';
    this.modalSearchQuery = '';
  }

  getModalStatusCount(status: string): number {
    if (!this.selectedItemForDetails?.lots) return 0;
    if (status === 'ALL') return this.selectedItemForDetails.lots.length;
    return this.selectedItemForDetails.lots.filter((l) => l.status === status).length;
  }

  getModalZoneCount(zone: string): number {
    if (!this.selectedItemForDetails?.lots) return 0;
    if (zone === 'ALL') return this.selectedItemForDetails.lots.length;
    return this.selectedItemForDetails.lots.filter((l) => l.zone === zone).length;
  }

  getModalClientCount(client: string): number {
    if (!this.selectedItemForDetails?.lots) return 0;
    if (client === 'ALL') return this.selectedItemForDetails.lots.length;
    return this.selectedItemForDetails.lots.filter((l) => l.clientName === client).length;
  }
  
  isLoading = false;
  private subs = new Subscription();

  // Drill-down Modal State
  selectedItemForDetails: ItemWiseInventory | null = null;
  showDetailsModal = false;

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.subs.add(
      this.wmsService.currentSite$.subscribe((site) => {
        this.currentSite = site;
        this.loadInventoryData();
      })
    );
    this.subs.add(
      this.wmsService.fuas$.subscribe(() => {
        this.loadInventoryData();
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  async loadInventoryData(): Promise<void> {
    this.isLoading = true;
    try {
      // Fetch item-wise aggregated inventory from API
      const data = await this.wmsService.fetchItemWiseInventory(this.currentSite);
      this.itemInventoryList = data || [];
      
      // Extract categories
      const catSet = new Set<string>();
      this.itemInventoryList.forEach((i) => {
        if (i.category) catSet.add(i.category);
      });
      this.categories = ['ALL', ...Array.from(catSet)];

      this.applyFilter();
    } catch (err) {
      console.error('Failed to load item-wise inventory:', err);
    } finally {
      this.isLoading = false;
    }
  }

  applyFilter(): void {
    const q = this.searchQuery.toLowerCase().trim();
    const filtered = this.itemInventoryList.filter((item) => {
      const matchSearch =
        !q ||
        item.skuCode.toLowerCase().includes(q) ||
        item.skuName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      const matchCategory = this.categoryFilter === 'ALL' || item.category === this.categoryFilter;

      let matchStatus = true;
      if (this.statusFilter === 'IN_STOCK') {
        matchStatus = item.availableQty > 0;
      } else if (this.statusFilter === 'LOW_STOCK') {
        matchStatus = item.stockStatus === 'Low Stock';
      } else if (this.statusFilter === 'OUT_OF_STOCK') {
        matchStatus = item.totalOnHandQty === 0;
      } else if (this.statusFilter === 'HAS_HOLD') {
        matchStatus = item.qcHoldQty > 0;
      } else if (this.statusFilter === 'HAS_QUARANTINE') {
        matchStatus = item.quarantinedQty > 0;
      }

      return matchSearch && matchCategory && matchStatus;
    });

    // Apply Sorting
    this.filteredItems = filtered.sort((a, b) => {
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
    this.applyFilter();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return '⇅';
    return this.sortDirection === 'asc' ? '▲' : '▼';
  }

  // Modal Methods
  get filteredModalLots(): ItemLotSummary[] {
    if (!this.selectedItemForDetails || !this.selectedItemForDetails.lots) return [];
    
    const q = this.modalSearchQuery.toLowerCase().trim();
    const filtered = this.selectedItemForDetails.lots.filter((lot) => {
      const matchSearch =
        !q ||
        lot.fuaCode.toLowerCase().includes(q) ||
        lot.lot.toLowerCase().includes(q) ||
        lot.binLocation.toLowerCase().includes(q) ||
        lot.zone.toLowerCase().includes(q) ||
        (lot.clientName && lot.clientName.toLowerCase().includes(q)) ||
        (lot.expiry && lot.expiry.toLowerCase().includes(q));

      const matchStatus = this.modalStatusFilter === 'ALL' || lot.status === this.modalStatusFilter;
      const matchZone = this.modalZoneFilter === 'ALL' || lot.zone === this.modalZoneFilter;
      const matchClient = this.modalClientFilter === 'ALL' || lot.clientName === this.modalClientFilter;

      return matchSearch && matchStatus && matchZone && matchClient;
    });

    return filtered.sort((a, b) => {
      let valA: any = (a as any)[this.modalSortColumn] ?? '';
      let valB: any = (b as any)[this.modalSortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.modalSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.modalSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleModalSort(column: string): void {
    if (this.modalSortColumn === column) {
      this.modalSortDirection = this.modalSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.modalSortColumn = column;
      this.modalSortDirection = 'asc';
    }
  }

  getModalSortIcon(column: string): string {
    if (this.modalSortColumn !== column) return '⇅';
    return this.modalSortDirection === 'asc' ? '▲' : '▼';
  }

  // Dynamic Modal Scoring Metrics (Calculated dynamically on filtered lots)
  get modalFilteredTotalQty(): number {
    return this.filteredModalLots.reduce((sum, l) => sum + (l.qty || 0), 0);
  }

  get modalFilteredAvailableQty(): number {
    return this.filteredModalLots
      .filter((l) => l.status === 'Available')
      .reduce((sum, l) => sum + (l.qty || 0), 0);
  }

  get modalFilteredQcHoldQty(): number {
    return this.filteredModalLots
      .filter((l) => l.status === 'QC Hold')
      .reduce((sum, l) => sum + (l.qty || 0), 0);
  }

  get modalFilteredQuarantineQty(): number {
    return this.filteredModalLots
      .filter((l) => l.status === 'Quarantined')
      .reduce((sum, l) => sum + (l.qty || 0), 0);
  }

  get modalFilteredPalletsCount(): number {
    return this.filteredModalLots.length;
  }

  // Summary Metrics
  get totalSkusCount(): number {
    return this.itemInventoryList.length;
  }

  get totalOnHandVolume(): number {
    return this.itemInventoryList.reduce((sum, item) => sum + (item.totalOnHandQty || 0), 0);
  }

  get totalAvailableVolume(): number {
    return this.itemInventoryList.reduce((sum, item) => sum + (item.availableQty || 0), 0);
  }

  get totalQcHoldVolume(): number {
    return this.itemInventoryList.reduce((sum, item) => sum + (item.qcHoldQty || 0), 0);
  }

  get totalQuarantineVolume(): number {
    return this.itemInventoryList.reduce((sum, item) => sum + (item.quarantinedQty || 0), 0);
  }

  get totalPalletsCount(): number {
    return this.itemInventoryList.reduce((sum, item) => sum + (item.palletCount || 0), 0);
  }

  openDetails(item: ItemWiseInventory): void {
    this.selectedItemForDetails = {
      ...item,
      lots: [...item.lots],
    };
    
    this.modalSearchQuery = '';
    this.modalStatusFilter = 'ALL';
    this.modalZoneFilter = 'ALL';
    this.modalClientFilter = 'ALL';
    this.modalSortColumn = 'fuaCode';
    this.modalSortDirection = 'asc';

    // Populate zones & clients for modal filters
    const zSet = new Set<string>();
    const cSet = new Set<string>();
    item.lots.forEach((l) => {
      if (l.zone) zSet.add(l.zone);
      if (l.clientName) cSet.add(l.clientName);
    });
    this.modalZones = ['ALL', ...Array.from(zSet)];
    this.modalClients = ['ALL', ...Array.from(cSet)];
    this.showModalFilterPopover = false;

    this.showDetailsModal = true;
  }

  closeDetails(): void {
    this.selectedItemForDetails = null;
    this.showDetailsModal = false;
    this.showModalFilterPopover = false;
  }
}
