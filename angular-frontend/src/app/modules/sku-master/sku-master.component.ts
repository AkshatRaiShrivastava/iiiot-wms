import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SkuItem } from '../../core/models/wms.types';

@Component({
  selector: 'app-sku-master',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
  ],
  templateUrl: './sku-master.component.html',
  styleUrl: './sku-master.component.css',
})
export class SkuMasterComponent implements OnInit {
  skus: SkuItem[] = [];
  showModal = false;

  // Search, Filter & Sort State
  searchTerm = '';
  statusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  tempFilter = 'ALL';
  fefoFilter: 'ALL' | 'enabled' | 'disabled' = 'ALL';
  clientFilter = 'ALL';
  sortColumn: string = 'code';
  sortDirection: 'asc' | 'desc' = 'asc';
  showFilterPopover = false;

  uomOptions = [
    'EA (Each)',
    'CS (Case)',
    'BOX (Box)',
    'CTN (Carton)',
    'PLT (Pallet)',
    'KG (Kilogram)',
    'G (Gram)',
    'L (Liter)',
    'ML (Milliliter)',
    'MT (Metric Tonne)',
    'DRUM (Drum/Barrel)',
    'BAG (Bag/Sack)',
    'CRATE (Plastic Crate)',
    'PK (Pack/Bundle)',
    'TOTE (Tote Container)',
    'CAN (Canister)',
  ];

  tempZoneOptions = [
    'Ambient (+15°C to +25°C)',
    'Chilled (+2°C to +8°C)',
    'Freezer (-18°C to -25°C)',
    'Deep Freeze (-30°C)',
  ];

  newSku = {
    code: '',
    description: '',
    clientId: 'cli-01',
    clientName: 'Annapurna Frozen Foods',
    presentation: 'Box of 10kg',
    uom: 'CS (Case)',
    fefoEnabled: true,
    tempRequirement: 'Freezer (-18°C)' as const,
    status: 'Active' as const,
    weightKg: 10.0,
    grossWeightKg: 10.8,
    tareWeightKg: 0.8,
    weightTolerancePct: 2.0,
    unit_cost: 350.0,
    unit_length: 0.35,
    unit_width: 0.25,
    unit_height: 0.20,
    unit_weight: 10.0,
    unit_volume: 0.0175,
  };

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.skus$.subscribe((s) => (this.skus = s));
  }

  calculateVolume(): void {
    const l = Number(this.newSku.unit_length) || 0;
    const w = Number(this.newSku.unit_width) || 0;
    const h = Number(this.newSku.unit_height) || 0;
    this.newSku.unit_volume = Number((l * w * h).toFixed(4));
    if (this.newSku.unit_weight && !this.newSku.weightKg) {
      this.newSku.weightKg = this.newSku.unit_weight;
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.filter-popover-container')) {
      this.showFilterPopover = false;
    }
  }

  // --- Filter & Sort Methods ---
  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  setStatusFilter(status: 'ALL' | 'Active' | 'Inactive'): void {
    this.statusFilter = status;
  }

  setTempFilter(temp: string): void {
    this.tempFilter = temp;
  }

  setFefoFilter(fefo: 'ALL' | 'enabled' | 'disabled'): void {
    this.fefoFilter = fefo;
  }

  setClientFilter(client: string): void {
    this.clientFilter = client;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.tempFilter = 'ALL';
    this.fefoFilter = 'ALL';
    this.clientFilter = 'ALL';
    this.searchTerm = '';
  }

  get activeCount(): number {
    return this.skus.filter((s) => s.status === 'Active').length;
  }

  get fefoCount(): number {
    return this.skus.filter((s) => s.fefoEnabled).length;
  }

  get coldChainCount(): number {
    return this.skus.filter((s) => s.tempRequirement && s.tempRequirement.toLowerCase().includes('freezer')).length;
  }

  get uniqueClients(): string[] {
    return ['ALL', ...Array.from(new Set(this.skus.map((s) => s.clientName).filter(Boolean)))];
  }

  get uniqueTempZones(): string[] {
    return ['ALL', ...Array.from(new Set(this.skus.map((s) => s.tempRequirement).filter(Boolean)))];
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'ALL') count++;
    if (this.tempFilter !== 'ALL') count++;
    if (this.fefoFilter !== 'ALL') count++;
    if (this.clientFilter !== 'ALL') count++;
    return count;
  }

  get filteredSkus(): SkuItem[] {
    let list = [...this.skus];

    if (this.statusFilter !== 'ALL') {
      list = list.filter((s) => s.status === this.statusFilter);
    }

    if (this.tempFilter !== 'ALL') {
      list = list.filter((s) => s.tempRequirement === this.tempFilter);
    }

    if (this.fefoFilter === 'enabled') {
      list = list.filter((s) => s.fefoEnabled);
    } else if (this.fefoFilter === 'disabled') {
      list = list.filter((s) => !s.fefoEnabled);
    }

    if (this.clientFilter !== 'ALL') {
      list = list.filter((s) => s.clientName === this.clientFilter);
    }

    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      list = list.filter(
        (s) =>
          (s.code && s.code.toLowerCase().includes(q)) ||
          (s.description && s.description.toLowerCase().includes(q)) ||
          (s.clientName && s.clientName.toLowerCase().includes(q)) ||
          (s.presentation && s.presentation.toLowerCase().includes(q)) ||
          (s.uom && s.uom.toLowerCase().includes(q)) ||
          (s.tempRequirement && s.tempRequirement.toLowerCase().includes(q)) ||
          (s.status && s.status.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => {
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

  onAdd(): void {
    if (this.newSku.code && this.newSku.description) {
      this.calculateVolume();
      this.wmsService.addSku({
        ...this.newSku,
        unitCost: this.newSku.unit_cost,
        unitLength: this.newSku.unit_length,
        unitWidth: this.newSku.unit_width,
        unitHeight: this.newSku.unit_height,
        unitWeight: this.newSku.unit_weight,
        unitVolume: this.newSku.unit_volume,
        unitPrice: this.newSku.unit_cost,
        weightKg: this.newSku.unit_weight || this.newSku.weightKg
      });
      this.newSku.code = '';
      this.newSku.description = '';
      this.showModal = false;
    }
  }

  onDelete(id: string): void {
    this.wmsService.deleteSku(id);
  }
}
