import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { LocationNode, FuaItem, SiteName } from '../../core/models/wms.types';
import { printBinIndicatorQrLabel } from '../../core/utils/qr-label-printer';

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-locations-master',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    TagModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TooltipModule,
  ],
  templateUrl: './locations-master.component.html',
  styleUrl: './locations-master.component.css',
})
export class LocationsMasterComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteLocations: LocationNode[] = [];
  allFuas: FuaItem[] = [];

  // View Mode: 'grid' cards vs 'table' PrimeNG data-table
  viewMode: 'grid' | 'table' = 'grid';

  // Search & Filter state
  searchTerm = '';
  zoneTypeFilter = 'ALL';
  buildingFilter = 'ALL';
  occupancyFilter = 'ALL';
  showFilterPopover = false;

  // Add / Edit Modal state
  showModal = false;
  isEditMode = false;
  selectedLoc: LocationNode | null = null;

  // Compatibility alias for showAddModal
  get showAddModal(): boolean {
    return this.showModal;
  }
  set showAddModal(val: boolean) {
    this.showModal = val;
  }

  // Stored Cargo Inventory Inspection Modal
  showInventoryModal = false;
  selectedLocationForInventory: LocationNode | null = null;
  locationInventoryItems: FuaItem[] = [];
  inventorySearchTerm = '';

  // Form Fields
  zone = '';
  building = '';
  binCount = 48;
  tempSetpoint = -18.0;
  zoneType: LocationNode['zoneType'] = 'Freezer';
  coordX = 15.0;
  coordY = 8.0;
  coordZ = 2.5;

  // 3D Volumetric Bin Dimensions
  binLengthM = 1.2;
  binWidthM = 1.2;
  binHeightM = 1.8;
  maxWeightKg = 1500;
  dimensionalFitStatus = 'Standard Pallet (1.2m × 1.2m × 1.8m)';

  constructor(public wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.locations$.subscribe(() => this.updateData());
    this.wmsService.fuas$.subscribe((f) => {
      this.allFuas = f;
      if (this.selectedLocationForInventory) {
        this.loadLocationInventory(this.selectedLocationForInventory);
      }
    });
  }

  updateData(): void {
    this.siteLocations = this.wmsService.locations.filter((l) => l.complex === this.currentSite);
  }

  // KPI Computations
  get totalBins(): number {
    return this.siteLocations.reduce((sum, l) => sum + (l.binCount || 0), 0);
  }

  get avgUtilization(): number {
    if (this.siteLocations.length === 0) return 0;
    const total = this.siteLocations.reduce((sum, l) => sum + this.getLiveUtilizationForZone(l), 0);
    return Math.round(total / this.siteLocations.length);
  }

  get freezerChambersCount(): number {
    return this.siteLocations.filter(
      (l) => l.zoneType === 'Freezer' || (l.tempSetpoint !== undefined && l.tempSetpoint <= -18)
    ).length;
  }

  get distinctBuildings(): string[] {
    const set = new Set<string>();
    this.siteLocations.forEach((l) => {
      if (l.building) set.add(l.building);
    });
    return Array.from(set).sort();
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.searchTerm.trim()) count++;
    if (this.zoneTypeFilter !== 'ALL') count++;
    if (this.buildingFilter !== 'ALL') count++;
    if (this.occupancyFilter !== 'ALL') count++;
    return count;
  }

  get filteredLocations(): LocationNode[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.siteLocations.filter((loc) => {
      // Search text match
      const matchesSearch =
        !term ||
        loc.zone.toLowerCase().includes(term) ||
        loc.building.toLowerCase().includes(term) ||
        loc.zoneType.toLowerCase().includes(term) ||
        (loc.dimensionalFitStatus && loc.dimensionalFitStatus.toLowerCase().includes(term));

      if (!matchesSearch) return false;

      // Zone Type
      if (this.zoneTypeFilter !== 'ALL' && loc.zoneType !== this.zoneTypeFilter) {
        return false;
      }

      // Building Block
      if (this.buildingFilter !== 'ALL' && loc.building !== this.buildingFilter) {
        return false;
      }

      // Occupancy status
      if (this.occupancyFilter !== 'ALL') {
        const util = this.getLiveUtilizationForZone(loc);
        if (this.occupancyFilter === 'Vacant' && util >= 20) return false;
        if (this.occupancyFilter === 'Moderate' && (util < 20 || util > 80)) return false;
        if (this.occupancyFilter === 'High' && util <= 80) return false;
      }

      return true;
    });
  }

  get filteredLocationInventoryItems(): FuaItem[] {
    const term = this.inventorySearchTerm.trim().toLowerCase();
    if (!term) return this.locationInventoryItems;
    return this.locationInventoryItems.filter(
      (i) =>
        i.code.toLowerCase().includes(term) ||
        i.skuCode.toLowerCase().includes(term) ||
        i.skuDescription.toLowerCase().includes(term) ||
        i.binLocation.toLowerCase().includes(term) ||
        (i.poNumber && i.poNumber.toLowerCase().includes(term)) ||
        (i.lot && i.lot.toLowerCase().includes(term)) ||
        i.status.toLowerCase().includes(term)
    );
  }

  // Filter actions
  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.zoneTypeFilter = 'ALL';
    this.buildingFilter = 'ALL';
    this.occupancyFilter = 'ALL';
    this.showFilterPopover = false;
  }

  setZoneTypeFilter(type: string): void {
    this.zoneTypeFilter = type;
  }

  setBuildingFilter(building: string): void {
    this.buildingFilter = building;
  }

  setOccupancyFilter(occ: string): void {
    this.occupancyFilter = occ;
  }

  getLiveUtilizationForZone(loc: LocationNode): number {
    const storedItems = this.getStoredItemsForZone(loc.zone);
    if (!loc.binCount || loc.binCount === 0) return 0;
    const pct = Math.round((storedItems.length / loc.binCount) * 100);
    return pct > 100 ? 100 : pct;
  }

  getStoredItemsForZone(zoneName: string): FuaItem[] {
    const siteFuas = this.allFuas.filter((f) => f.site === this.currentSite);
    return siteFuas.filter(
      (f) =>
        f.zone.toLowerCase() === zoneName.toLowerCase() ||
        f.binLocation.toLowerCase().includes(zoneName.toLowerCase()) ||
        (zoneName.includes('QC Hold') && f.status === 'QC Hold') ||
        (zoneName.includes('Quarantine') && f.status === 'Quarantined')
    );
  }

  // Modal Handlers
  openLocationInventoryModal(loc: LocationNode): void {
    this.selectedLocationForInventory = loc;
    this.inventorySearchTerm = '';
    this.loadLocationInventory(loc);
    this.showInventoryModal = true;
  }

  loadLocationInventory(loc: LocationNode): void {
    this.locationInventoryItems = this.getStoredItemsForZone(loc.zone);
  }

  openCreateModal(): void {
    this.isEditMode = false;
    this.selectedLoc = null;
    this.building = this.distinctBuildings[0] || 'Pegasus Building Block A';
    this.zone = `Cold Zone CZ-0${this.siteLocations.length + 1}`;
    this.binCount = 60;
    this.tempSetpoint = -18.0;
    this.zoneType = 'Freezer';
    this.coordX = 25.0;
    this.coordY = 10.0;
    this.coordZ = 2.0;
    this.binLengthM = 1.2;
    this.binWidthM = 1.2;
    this.binHeightM = 1.8;
    this.maxWeightKg = 1500;
    this.dimensionalFitStatus = 'Standard Pallet (1.2m × 1.2m × 1.8m)';
    this.showModal = true;
  }

  openEditModal(loc: LocationNode): void {
    this.isEditMode = true;
    this.selectedLoc = loc;
    this.zone = loc.zone;
    this.building = loc.building;
    this.binCount = loc.binCount;
    this.tempSetpoint = loc.tempSetpoint;
    this.zoneType = loc.zoneType;
    this.coordX = loc.coordX || 10;
    this.coordY = loc.coordY || 5;
    this.coordZ = loc.coordZ || 2;
    this.binLengthM = loc.binLengthM || 1.2;
    this.binWidthM = loc.binWidthM || 1.2;
    this.binHeightM = loc.binHeightM || 1.8;
    this.maxWeightKg = loc.maxWeightKg || 1500;
    this.dimensionalFitStatus =
      loc.dimensionalFitStatus ||
      `${this.binLengthM}m × ${this.binWidthM}m × ${this.binHeightM}m (Max ${this.maxWeightKg}kg)`;
    this.showModal = true;
  }

  onSave(): void {
    if (!this.zone.trim() || !this.building.trim()) {
      alert('Please enter Zone name and Building block.');
      return;
    }

    const payload: Partial<LocationNode> = {
      complex: this.currentSite,
      building: this.building,
      zone: this.zone,
      zoneType: this.zoneType,
      tempSetpoint: this.tempSetpoint,
      binCount: this.binCount,
      coordX: this.coordX,
      coordY: this.coordY,
      coordZ: this.coordZ,
      binLengthM: this.binLengthM,
      binWidthM: this.binWidthM,
      binHeightM: this.binHeightM,
      maxWeightKg: this.maxWeightKg,
      dimensionalFitStatus: `${this.binLengthM}m × ${this.binWidthM}m × ${this.binHeightM}m (Max ${this.maxWeightKg}kg)`,
    };

    if (this.isEditMode && this.selectedLoc) {
      this.wmsService.updateLocation({
        ...this.selectedLoc,
        ...payload,
      });
    } else {
      this.wmsService.addLocation({
        ...payload,
        liveUtilizationPct: 0,
      } as LocationNode);
    }

    this.showModal = false;
    this.selectedLoc = null;
  }

  onDelete(id: string): void {
    if (confirm('Are you sure you want to delete this location zone master?')) {
      this.wmsService.deleteLocation(id);
      if (this.selectedLoc?.id === id) {
        this.selectedLoc = null;
      }
    }
  }

  getZoneTypeSeverity(type: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (type) {
      case 'Freezer':
        return 'danger';
      case 'Cold Room':
        return 'info';
      case 'Chilled':
        return 'warn';
      case 'Ambient':
        return 'secondary';
      default:
        return 'info';
    }
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (status) {
      case 'Available':
        return 'success';
      case 'Reserved':
        return 'info';
      case 'QC Hold':
        return 'warn';
      case 'Quarantined':
        return 'danger';
      default:
        return 'secondary';
    }
  }

  onPrintBinQr(loc: LocationNode | any): void {
    this.wmsService.taskConfirmationService.taskDone('Task Done: Bin QR Label Dispatched', `Bin ${loc.binLocation || loc.zone || 'Bin'} QR label generated for printing.`);
    printBinIndicatorQrLabel({
      locatorCode: loc.binLocation || loc.zone || 'ZONE-A-01-01',
      zone: loc.zone,
      aisle: '01',
      rack: '02',
      tier: '03',
      subinventory: loc.building || 'Cold Chain Frozen',
      maxWeightKg: 1500,
    });
  }
}
