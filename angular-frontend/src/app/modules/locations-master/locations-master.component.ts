import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { LocationNode, FuaItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-locations-master',
  standalone: false,
  templateUrl: './locations-master.component.html',
  styleUrl: './locations-master.component.css',
})
export class LocationsMasterComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteLocations: LocationNode[] = [];
  allFuas: FuaItem[] = [];

  selectedLoc: LocationNode | null = null;
  showAddModal = false;

  // Stored Cargo Inventory Inspection Modal
  showInventoryModal = false;
  selectedLocationForInventory: LocationNode | null = null;
  locationInventoryItems: FuaItem[] = [];

  // Add / Edit Form State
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

  getLiveUtilizationForZone(loc: LocationNode): number {
    const storedItems = this.getStoredItemsForZone(loc.zone);
    if (!loc.binCount || loc.binCount === 0) return 0;
    const pct = Math.round((storedItems.length / loc.binCount) * 100);
    return pct > 100 ? 100 : pct;
  }

  get totalBins(): number {
    return this.siteLocations.reduce((sum, l) => sum + (l.binCount || 0), 0);
  }

  get avgUtilization(): number {
    if (this.siteLocations.length === 0) return 0;
    const total = this.siteLocations.reduce((sum, l) => sum + this.getLiveUtilizationForZone(l), 0);
    return Math.round(total / this.siteLocations.length);
  }

  updateData(): void {
    this.siteLocations = this.wmsService.locations.filter((l) => l.complex === this.currentSite);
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

  openLocationInventoryModal(loc: LocationNode): void {
    this.selectedLocationForInventory = loc;
    this.loadLocationInventory(loc);
    this.showInventoryModal = true;
  }

  loadLocationInventory(loc: LocationNode): void {
    this.locationInventoryItems = this.getStoredItemsForZone(loc.zone);
  }

  openCreateModal(): void {
    this.selectedLoc = null;
    this.building = 'Pegasus Building Block C';
    this.zone = `Cold Zone CZ-0${this.siteLocations.length + 1}`;
    this.binCount = 60;
    this.tempSetpoint = 4.0;
    this.zoneType = 'Cold Room';
    this.coordX = 30.0;
    this.coordY = 12.0;
    this.coordZ = 2.0;
    this.binLengthM = 1.2;
    this.binWidthM = 1.2;
    this.binHeightM = 1.8;
    this.maxWeightKg = 1500;
    this.dimensionalFitStatus = 'Standard Pallet (1.2m × 1.2m × 1.8m)';
    this.showAddModal = true;
  }

  openEditModal(loc: LocationNode): void {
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
    this.dimensionalFitStatus = loc.dimensionalFitStatus || `${this.binLengthM}m × ${this.binWidthM}m × ${this.binHeightM}m (Max ${this.maxWeightKg}kg)`;
    this.showAddModal = false;
  }

  onSaveNew(): void {
    if (!this.zone.trim() || !this.building.trim()) {
      alert('Please enter Zone name and Building block.');
      return;
    }

    this.wmsService.addLocation({
      complex: this.currentSite,
      building: this.building,
      zone: this.zone,
      zoneType: this.zoneType,
      tempSetpoint: this.tempSetpoint,
      liveUtilizationPct: 0,
      binCount: this.binCount,
      coordX: this.coordX,
      coordY: this.coordY,
      coordZ: this.coordZ,
      binLengthM: this.binLengthM,
      binWidthM: this.binWidthM,
      binHeightM: this.binHeightM,
      maxWeightKg: this.maxWeightKg,
      dimensionalFitStatus: `${this.binLengthM}m × ${this.binWidthM}m × ${this.binHeightM}m (Max ${this.maxWeightKg}kg)`,
    });

    this.showAddModal = false;
  }

  onSaveEdit(): void {
    if (!this.selectedLoc) return;
    this.wmsService.updateLocation({
      ...this.selectedLoc,
      zone: this.zone,
      building: this.building,
      binCount: this.binCount,
      tempSetpoint: this.tempSetpoint,
      zoneType: this.zoneType,
      coordX: this.coordX,
      coordY: this.coordY,
      coordZ: this.coordZ,
      binLengthM: this.binLengthM,
      binWidthM: this.binWidthM,
      binHeightM: this.binHeightM,
      maxWeightKg: this.maxWeightKg,
      dimensionalFitStatus: `${this.binLengthM}m × ${this.binWidthM}m × ${this.binHeightM}m (Max ${this.maxWeightKg}kg)`,
    });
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
}
