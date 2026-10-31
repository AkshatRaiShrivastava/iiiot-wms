import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import type { FuaItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-inventory-search',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    ButtonModule,
    InputTextModule,
    TagModule,
    TooltipModule
  ],
  templateUrl: './inventory-search.component.html',
  styleUrl: './inventory-search.component.css',
})
export class InventorySearchComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteFuas: FuaItem[] = [];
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
    if (this.statusFilter !== 'ALL') count++;
    if (this.zoneFilter !== 'ALL') count++;
    return count;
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
    const query = this.searchQuery.toLowerCase().trim();
    const filtered = this.siteFuas.filter((f) => {
      const matchQuery =
        !query ||
        f.code.toLowerCase().includes(query) ||
        f.skuCode.toLowerCase().includes(query) ||
        f.skuDescription.toLowerCase().includes(query) ||
        f.lot.toLowerCase().includes(query) ||
        f.binLocation.toLowerCase().includes(query) ||
        f.zone.toLowerCase().includes(query);
      
      const matchStatus = this.statusFilter === 'ALL' || f.status === this.statusFilter;
      const matchZone = this.zoneFilter === 'ALL' || f.zone === this.zoneFilter;

      return matchQuery && matchStatus && matchZone;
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
}
