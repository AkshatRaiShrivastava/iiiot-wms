import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { FuaItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-inventory-search',
  standalone: false,
  templateUrl: './inventory-search.component.html',
  styleUrl: './inventory-search.component.css',
})
export class InventorySearchComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteFuas: FuaItem[] = [];
  searchQuery = '';
  statusFilter = 'ALL';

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
  }

  get filteredFuas(): FuaItem[] {
    const query = this.searchQuery.toLowerCase().trim();
    return this.siteFuas.filter((f) => {
      const matchQuery =
        !query ||
        f.code.toLowerCase().includes(query) ||
        f.skuCode.toLowerCase().includes(query) ||
        f.skuDescription.toLowerCase().includes(query) ||
        f.lot.toLowerCase().includes(query) ||
        f.binLocation.toLowerCase().includes(query);
      const matchStatus = this.statusFilter === 'ALL' || f.status === this.statusFilter;
      return matchQuery && matchStatus;
    });
  }
}
