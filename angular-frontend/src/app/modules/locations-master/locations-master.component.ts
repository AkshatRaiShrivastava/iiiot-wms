import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { isValidRelativeHumidity } from '../../core/utils/validation.utils';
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

  // View Mode: 'table' PrimeNG data-table (default) vs 'grid' 3D cards
  viewMode: 'table' | 'grid' = 'table';

  // Search & Filter state
  searchTerm = '';
  statusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  zoneTypeFilter = 'ALL';
  buildingFilter = 'ALL';
  occupancyFilter = 'ALL';
  showFilterPopover = false;

  // Add / Edit Modal state
  showModal = false;
  isEditMode = false;
  validationError: string = '';
  selectedLoc: LocationNode | null = null;

  // Stored Cargo Inventory Inspection Modal
  showInventoryModal = false;
  selectedLocationForInventory: LocationNode | null = null;
  locationInventoryItems: FuaItem[] = [];
  inventorySearchTerm = '';

  // 12 Standard Zone Master Form Fields
  zoneCode = 'A1';
  zoneName = 'Blast Freezer A1';
  warehouseCode = 'WH-BHW';
  buildingCode = 'BHW-B1';
  zoneType: LocationNode['zoneType'] = 'Freezer';
  tempClass = 'FROZEN';
  setpointC = -20.0;
  alarmLowC: number | null = -28.0;
  alarmHighC: number | null = -18.0;
  rhMaxPct: number | null = null;
  binCount = 30;
  status: 'Active' | 'Inactive' = 'Active';

  // Legacy & 3D Volumetric properties
  coordX = 15.0;
  coordY = 8.0;
  coordZ = 2.5;
  binLengthM = 1.2;
  binWidthM = 1.2;
  binHeightM = 1.8;
  maxWeightKg = 1500;
  dimensionalFitStatus = 'Standard Pallet (1.2m × 1.2m × 1.8m)';

  // Dropdown options
  warehouseOptions = [
    { label: 'WH-BHW (CFS Bhiwandi Main Hub)', value: 'WH-BHW' },
    { label: 'WH-NOD (Noida Cold Facility)', value: 'WH-NOD' },
  ];

  buildingOptions = [
    { label: 'BHW-B1 (Pegasus Primary Block)', value: 'BHW-B1' },
    { label: 'BHW-B2 (Logistics Core Block)', value: 'BHW-B2' },
    { label: 'BHW-B3 (Cross-Dock Yard)', value: 'BHW-B3' },
    { label: 'NOD-B1 (Northern Cold Wing)', value: 'NOD-B1' },
  ];

  zoneTypeOptions: LocationNode['zoneType'][] = ['Freezer', 'Cold Room', 'Chilled', 'Ambient'];
  tempClassOptions = ['FROZEN', 'CHILL', 'DRY', 'DEEP_FREEZE', 'CONTROLLED_AMBIENT'];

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
    const rawLocations = this.wmsService.locations || [];
    // Ensure all locations have standard fields mapped even if legacy
    this.siteLocations = rawLocations.map((loc) => ({
      ...loc,
      zoneCode: loc.zoneCode || (loc.zone?.includes(' ') ? loc.zone.split(' ').pop() || loc.id : loc.zone || loc.id),
      zoneName: loc.zoneName || loc.zone || 'Storage Zone',
      warehouseCode: loc.warehouseCode || (loc.complex === 'Noida Sec-15' ? 'WH-NOD' : 'WH-BHW'),
      buildingCode: loc.buildingCode || (loc.building?.includes('NOD') ? 'NOD-B1' : 'BHW-B1'),
      tempClass: loc.tempClass || (loc.zoneType === 'Freezer' ? 'FROZEN' : loc.zoneType === 'Ambient' ? 'DRY' : 'CHILL'),
      setpointC: loc.setpointC !== undefined && loc.setpointC !== null ? loc.setpointC : (loc.tempSetpoint || -18),
      alarmLowC: loc.alarmLowC !== undefined ? loc.alarmLowC : (loc.tempSetpoint ? loc.tempSetpoint - 8 : -28),
      alarmHighC: loc.alarmHighC !== undefined ? loc.alarmHighC : (loc.tempSetpoint ? loc.tempSetpoint + 2 : -18),
      rhMaxPct: loc.rhMaxPct !== undefined ? loc.rhMaxPct : (loc.zoneType === 'Ambient' ? 65 : loc.zoneType === 'Chilled' ? 85 : null),
      status: loc.status || 'Active',
      createdBy: loc.createdBy || 'usr-01',
      createdAt: loc.createdAt || '02 Nov 2026, 02:29 pm',
      updatedBy: loc.updatedBy || 'usr-01',
      updatedAt: loc.updatedAt || '02 Nov 2026, 02:29 pm',
    }));
  }

  // KPI Computations
  get totalBins(): number {
    return this.siteLocations.reduce((sum, l) => sum + (l.binCount || 0), 0);
  }

  get activeCount(): number {
    return this.siteLocations.filter((l) => (l.status || 'Active') === 'Active').length;
  }

  get inactiveCount(): number {
    return this.siteLocations.filter((l) => l.status === 'Inactive').length;
  }

  get avgUtilization(): number {
    if (this.siteLocations.length === 0) return 0;
    const total = this.siteLocations.reduce((sum, l) => sum + this.getLiveUtilizationForZone(l), 0);
    return Math.round(total / this.siteLocations.length);
  }

  get freezerChambersCount(): number {
    return this.siteLocations.filter(
      (l) => l.zoneType === 'Freezer' || l.tempClass === 'FROZEN' || (l.setpointC !== undefined && l.setpointC <= -18)
    ).length;
  }

  get distinctBuildings(): string[] {
    const set = new Set<string>();
    this.siteLocations.forEach((l) => {
      if (l.buildingCode) set.add(l.buildingCode);
      else if (l.building) set.add(l.building);
    });
    return Array.from(set).sort();
  }

  get filteredLocations(): LocationNode[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.siteLocations.filter((loc) => {
      // 1. Status Filter
      if (this.statusFilter !== 'ALL' && (loc.status || 'Active') !== this.statusFilter) {
        return false;
      }

      // 2. Zone Type Filter
      if (this.zoneTypeFilter !== 'ALL' && loc.zoneType !== this.zoneTypeFilter) {
        return false;
      }

      // 3. Building Filter
      if (this.buildingFilter !== 'ALL' && loc.buildingCode !== this.buildingFilter && loc.building !== this.buildingFilter) {
        return false;
      }

      // 4. Occupancy Filter
      if (this.occupancyFilter !== 'ALL') {
        const util = this.getLiveUtilizationForZone(loc);
        if (this.occupancyFilter === 'High' && util < 80) return false;
        if (this.occupancyFilter === 'Medium' && (util < 40 || util >= 80)) return false;
        if (this.occupancyFilter === 'Low' && util >= 40) return false;
      }

      // 5. Search text match
      if (!term) return true;
      return (
        (loc.zoneCode && loc.zoneCode.toLowerCase().includes(term)) ||
        (loc.zoneName && loc.zoneName.toLowerCase().includes(term)) ||
        (loc.zone && loc.zone.toLowerCase().includes(term)) ||
        (loc.warehouseCode && loc.warehouseCode.toLowerCase().includes(term)) ||
        (loc.buildingCode && loc.buildingCode.toLowerCase().includes(term)) ||
        (loc.building && loc.building.toLowerCase().includes(term)) ||
        (loc.zoneType && loc.zoneType.toLowerCase().includes(term)) ||
        (loc.tempClass && loc.tempClass.toLowerCase().includes(term)) ||
        (loc.createdBy && loc.createdBy.toLowerCase().includes(term)) ||
        (loc.updatedBy && loc.updatedBy.toLowerCase().includes(term))
      );
    });
  }

  get filteredLocationInventoryItems(): FuaItem[] {
    if (!this.inventorySearchTerm.trim()) {
      return this.locationInventoryItems;
    }
    const term = this.inventorySearchTerm.trim().toLowerCase();
    return this.locationInventoryItems.filter(
      (item) =>
        item.code.toLowerCase().includes(term) ||
        item.skuCode.toLowerCase().includes(term) ||
        (item.skuDescription || '').toLowerCase().includes(term) ||
        item.lot.toLowerCase().includes(term) ||
        item.binLocation.toLowerCase().includes(term) ||
        (item.poNumber && item.poNumber.toLowerCase().includes(term))
    );
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.statusFilter = 'ALL';
    this.zoneTypeFilter = 'ALL';
    this.buildingFilter = 'ALL';
    this.occupancyFilter = 'ALL';
    this.showFilterPopover = false;
  }

  getLiveUtilizationForZone(loc: LocationNode): number {
    const zoneKey = loc.zoneName || loc.zone || loc.zoneCode;
    const storedItems = this.getStoredItemsForZone(zoneKey);
    if (!loc.binCount || loc.binCount === 0) return 0;
    const pct = Math.round((storedItems.length / loc.binCount) * 100);
    return pct > 100 ? 100 : pct;
  }

  getStoredItemsForZone(zoneName: string): FuaItem[] {
    return this.allFuas.filter(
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
    const zoneKey = loc.zoneName || loc.zone || loc.zoneCode;
    this.locationInventoryItems = this.getStoredItemsForZone(zoneKey);
  }

  openCreateModal(): void {
    this.isEditMode = false;
    this.selectedLoc = null;
    const nextNum = this.siteLocations.length + 1;
    this.zoneCode = `A${nextNum}`;
    this.zoneName = `New Storage Zone A${nextNum}`;
    this.warehouseCode = 'WH-BHW';
    this.buildingCode = 'BHW-B1';
    this.zoneType = 'Freezer';
    this.tempClass = 'FROZEN';
    this.setpointC = -20.0;
    this.alarmLowC = -28.0;
    this.alarmHighC = -18.0;
    this.rhMaxPct = null;
    this.binCount = 30;
    this.status = 'Active';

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
    this.zoneCode = loc.zoneCode || loc.zone || '';
    this.zoneName = loc.zoneName || loc.zone || '';
    this.warehouseCode = loc.warehouseCode || 'WH-BHW';
    this.buildingCode = loc.buildingCode || 'BHW-B1';
    this.zoneType = loc.zoneType || 'Freezer';
    this.tempClass = loc.tempClass || (loc.zoneType === 'Freezer' ? 'FROZEN' : loc.zoneType === 'Ambient' ? 'DRY' : 'CHILL');
    this.setpointC = loc.setpointC !== undefined && loc.setpointC !== null ? loc.setpointC : (loc.tempSetpoint || -20);
    this.alarmLowC = loc.alarmLowC !== undefined ? loc.alarmLowC : -28;
    this.alarmHighC = loc.alarmHighC !== undefined ? loc.alarmHighC : -18;
    this.rhMaxPct = loc.rhMaxPct !== undefined ? loc.rhMaxPct : null;
    this.binCount = loc.binCount || 30;
    this.status = loc.status || 'Active';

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
    this.validationError = '';
    if (!this.zoneCode?.trim() || !this.zoneName?.trim()) {
      this.validationError = 'Please enter Zone Code and Zone Name.';
      return;
    }

    if (this.rhMaxPct !== null && this.rhMaxPct !== undefined) {
      if (!isValidRelativeHumidity(this.rhMaxPct)) {
        this.validationError = 'Invalid Relative Humidity (% RH Max): Must be between 0.0% and 100.0%.';
        return;
      }
    }

    const currentTimestamp = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }) + ', ' + new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).toLowerCase();

    const currentUser = this.wmsService.currentUser?.username || 'usr-01';

    const payload: Partial<LocationNode> = {
      zoneCode: this.zoneCode.trim().toUpperCase(),
      zoneName: this.zoneName.trim(),
      warehouseCode: this.warehouseCode.trim().toUpperCase(),
      buildingCode: this.buildingCode.trim().toUpperCase(),
      zoneType: this.zoneType,
      tempClass: this.tempClass,
      setpointC: Number(this.setpointC),
      alarmLowC: this.alarmLowC !== null && this.alarmLowC !== undefined ? Number(this.alarmLowC) : null,
      alarmHighC: this.alarmHighC !== null && this.alarmHighC !== undefined ? Number(this.alarmHighC) : null,
      rhMaxPct: this.rhMaxPct !== null && this.rhMaxPct !== undefined ? Number(this.rhMaxPct) : null,
      binCount: Number(this.binCount),
      status: this.status,

      // Synchronize compatibility properties
      complex: (this.warehouseCode === 'WH-NOD' ? 'Noida Sec-15' : 'CFS Bhiwandi') as SiteName,
      building: `${this.buildingCode} Block`,
      zone: this.zoneName.trim(),
      tempSetpoint: Number(this.setpointC),
      coordX: this.coordX,
      coordY: this.coordY,
      coordZ: this.coordZ,
      binLengthM: this.binLengthM,
      binWidthM: this.binWidthM,
      binHeightM: this.binHeightM,
      maxWeightKg: this.maxWeightKg,
      dimensionalFitStatus: `${this.binLengthM}m × ${this.binWidthM}m × ${this.binHeightM}m (Max ${this.maxWeightKg}kg)`,
      updatedBy: currentUser,
      updatedAt: currentTimestamp,
    };

    if (this.isEditMode && this.selectedLoc) {
      this.wmsService.updateLocation({
        ...this.selectedLoc,
        ...payload,
      });
    } else {
      this.wmsService.addLocation({
        ...payload,
        id: `loc-${Date.now()}`,
        liveUtilizationPct: 0,
        createdBy: currentUser,
        createdAt: currentTimestamp,
      } as LocationNode);
    }

    this.showModal = false;
    this.selectedLoc = null;
  }

  onDelete(id: string): void {
    if (confirm('Are you sure you want to delete this warehouse zone master record?')) {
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

  getTempClassBadgeClass(tempClass: string): string {
    switch (tempClass) {
      case 'FROZEN':
      case 'DEEP_FREEZE':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800';
      case 'CHILL':
        return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800';
      case 'DRY':
      case 'CONTROLLED_AMBIENT':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700';
    }
  }

  getStatusSeverity(status: string): 'success' | 'danger' | 'info' | 'warn' | 'secondary' {
    return status === 'Active' ? 'success' : 'secondary';
  }

  onPrintBinQr(loc: LocationNode | any): void {
    this.wmsService.taskConfirmationService.taskDone(
      'Task Done: Bin QR Label Dispatched',
      `Zone ${loc.zoneCode || loc.zone} QR label generated for printing.`
    );
    printBinIndicatorQrLabel({
      locatorCode: loc.zoneCode || loc.zone || 'ZONE-A1',
      zone: loc.zoneName || loc.zone || 'Blast Freezer A1',
      aisle: '01',
      rack: '01',
      tier: '01',
      subinventory: loc.buildingCode || 'BHW-B1',
      maxWeightKg: loc.maxWeightKg || 1500,
    });
  }
}
