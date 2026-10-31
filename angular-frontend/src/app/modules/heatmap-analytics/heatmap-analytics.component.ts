import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SiteName } from '../../core/models/wms.types';

export interface BinSlot {
  binId: string;
  binNum: number;
  occupancy: number; // 0.0 to 1.0 (Unit fill)
  capacityUnits: number;
  currentUnits: number;

  // Spatial & Physical Dimensions
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  volumeM3: number;
  volumeLiters: number;
  maxWeightKg: number;
  currentWeightKg: number;
  weightUtilization: number; // 0.0 to 1.0
  binType: 'Standard Carton Bin' | 'Euro Pallet Position (1200x800)' | 'Heavy Tote Slot' | 'Micro-Pharma Vials Chamber';
  coordX: number; // 3D Spatial coordinates in meters
  coordY: number;
  coordZ: number;

  // Micro-tracking payload
  outerLpn?: string;
  innerLpn?: string;
  skuCode?: string;
  skuName?: string;
  lotNum?: string;
  expiryDate?: string;
  fefoStatus?: 'Optimal' | 'Near Expiry' | 'Expired';
}

export interface RackLevel {
  levelNum: number; // 1 to 4
  levelName: string;
  beamLengthM: number;
  shelfDepthM: number;
  clearHeightM: number;
  totalVolumeM3: number;
  maxLevelWeightKg: number;
  currentLevelWeightKg: number;
  bins: BinSlot[];
}

export interface RackItem {
  rackId: string;
  rackNum: number;
  rackName: string;
  rackType: 'Selective Heavy Pallet Rack' | 'Drive-In Cold Rack' | 'Multi-Tier Micro Shelving' | 'Gravity Flow Rack';
  lengthM: number;
  depthM: number;
  heightM: number;
  bayWidthM: number;
  totalVolumeM3: number;
  maxRackWeightKg: number;
  currentRackWeightKg: number;
  avgOccupancy: number;
  levels: RackLevel[];
}

export interface AisleItem {
  aisleId: string;
  aisleName: string;
  lengthM: number;
  widthM: number;
  clearanceHeightM: number;
  forkliftClearanceM: number;
  surfaceAreaM2: number;
  maxFloorLoadKg: number;
  currentFloorLoadKg: number;
  racks: RackItem[];
}

export interface ZoneItem {
  id: string;
  name: string;
  zoneType: 'Freezer Storage (-18°C to -25°C)' | 'Chilled Zone (+2°C to +8°C)' | 'Deep Freeze Vault (-30°C)' | 'Ambient Staging (+15°C to +25°C)' | 'High-Bay Bulk Storage';
  tempRange: string;
  lengthM: number;
  widthM: number;
  heightM: number;
  floorAreaM2: number;
  cubicVolumeM3: number;
  maxWeightTonnes: number;
  currentWeightTonnes: number;
  capacity: number; // relative capacity weight
  totalPalletPositions: number;
  occupiedPalletPositions: number;
  stagingBufferCapacity: number;
  coolingLoadKw: number;
  occupancy: number; // 0.0 to 1.0
  aisles: AisleItem[];
}

export interface SubinventoryItem {
  id: string;
  code: string;
  name: string;
  type: 'Storage' | 'Receiving Dock' | 'Cross-Dock Staging' | 'Quarantine Zone' | 'Cold Hub Micro-Picking';
  lengthM: number;
  widthM: number;
  clearHeightM: number;
  totalAreaM2: number;
  totalVolumeM3: number;
  maxWeightRatingTonnes: number;
  currentStoredWeightTonnes: number;
  totalPalletPositions: number;
  occupiedPallets: number;
  zones: ZoneItem[];
}

@Component({
  selector: 'app-heatmap-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IconComponent],
  templateUrl: './heatmap-analytics.component.html',
  styleUrl: './heatmap-analytics.component.css',
})
export class HeatmapAnalyticsComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';

  // Drill-down State: 'subinventory' (Level 1-3) | 'aisleRack' (Level 4-5) | 'levelBin' (Level 6)
  currentView: 'subinventory' | 'aisleRack' | 'levelBin' = 'subinventory';

  // Selected Breadcrumb References
  selectedSubinventory: SubinventoryItem | null = null;
  selectedZone: ZoneItem | null = null;
  selectedAisle: AisleItem | null = null;
  selectedRack: RackItem | null = null;
  selectedBin: BinSlot | null = null;
  selectedBinLevel: number | null = null;

  // Level 7 Micro-Tracking Payload Inspection Modal State
  showBinPayloadModal = false;
  isEditingBinPayload = false;
  editBinOuterLpn = '';
  editBinInnerLpn = '';
  editBinSkuCode = '';
  editBinSkuName = '';
  editBinLotNum = '';
  editBinExpiryDate = '';
  editBinCurrentUnits = 0;
  editBinCapacityUnits = 50;

  // Dimension & Capacity fields for Bin Edit Modal
  editBinLengthCm = 45;
  editBinWidthCm = 40;
  editBinHeightCm = 35;
  editBinMaxWeightKg = 50;
  editBinCurrentWeightKg = 35;
  editBinType: 'Standard Carton Bin' | 'Euro Pallet Position (1200x800)' | 'Heavy Tote Slot' | 'Micro-Pharma Vials Chamber' = 'Standard Carton Bin';
  editBinCoordX = 10.5;
  editBinCoordY = 4.2;
  editBinCoordZ = 1.8;

  // Edit Zone Structure Modal State
  showEditZoneModal = false;
  editingZoneObj: ZoneItem | null = null;
  editZoneName = '';
  editZoneType: any = 'Chilled Zone (+2°C to +8°C)';
  editZoneTempRange = '+2°C to +8°C';
  editZoneLengthM = 24.0;
  editZoneWidthM = 12.5;
  editZoneHeightM = 7.5;
  editZoneMaxWeightTonnes = 95.0;
  editZoneCapacity = 4;
  editNumAisles = 2;
  editNumRacks = 4;
  editNumLevels = 4;

  // Single JSON Warehouse Structure Configurator Modal State
  showJsonModal = false;
  jsonInputText = '';
  jsonValidationMessage = '';
  isJsonValid = true;
  detectedSubCount = 0;
  detectedBinCount = 0;

  // Warehouse Access Control & Selector
  availableWarehouses: any[] = [];
  selectedWarehouseId: string = 'ALL';
  selectedWarehouseName: string = 'All Facilities (Global Enterprise)';
  isFacilityAdminLocked: boolean = false;
  currentUserProfile: any = null;

  subinventories: SubinventoryItem[] = [];
  private masterSetupRecords: Record<string, any[]> = {};
  private liveFuas: any[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((site) => (this.currentSite = site));

    this.wmsService.currentUser$.subscribe((usr) => {
      if (usr) {
        this.currentUserProfile = usr;
        if (usr.role && (usr.role.toLowerCase().includes('facility') || usr.role.toLowerCase().includes('warehouse admin')) && usr.warehouseId && usr.warehouseId !== 'ALL') {
          this.selectedWarehouseId = usr.warehouseId;
          this.isFacilityAdminLocked = true;
        }
      }
    });

    this.wmsService.fuas$.subscribe((fuas) => {
      this.liveFuas = fuas || [];
      if (this.masterSetupRecords && Object.keys(this.masterSetupRecords).length > 0) {
        this.buildHierarchyFromDatabase();
      }
    });

    this.wmsService.masterSetupRecords$.subscribe((recs) => {
      if (recs) {
        this.masterSetupRecords = recs;
        this.updateAvailableWarehouses(recs);
        this.buildHierarchyFromDatabase();
      }
    });
  }

  // --- Executive Spatial Telemetry Aggregated Properties ---
  get totalWarehouseFloorAreaM2(): number {
    return this.subinventories.reduce((acc, sub) => acc + (sub.totalAreaM2 || 0), 0);
  }

  get totalWarehouseVolumeM3(): number {
    return this.subinventories.reduce((acc, sub) => acc + (sub.totalVolumeM3 || 0), 0);
  }

  get totalWarehouseMaxWeightTonnes(): number {
    return this.subinventories.reduce((acc, sub) => acc + (sub.maxWeightRatingTonnes || 0), 0);
  }

  get totalWarehouseCurrentWeightTonnes(): number {
    return Number(this.subinventories.reduce((acc, sub) => acc + (sub.currentStoredWeightTonnes || 0), 0).toFixed(1));
  }

  get totalWarehousePalletPositions(): number {
    return this.subinventories.reduce((acc, sub) => acc + (sub.totalPalletPositions || 0), 0);
  }

  get totalWarehouseOccupiedPallets(): number {
    return this.subinventories.reduce((acc, sub) => acc + (sub.occupiedPallets || 0), 0);
  }

  get totalWarehouseWeightUtilizationPct(): number {
    if (this.totalWarehouseMaxWeightTonnes === 0) return 0;
    return Math.round((this.totalWarehouseCurrentWeightTonnes / this.totalWarehouseMaxWeightTonnes) * 100);
  }

  get totalWarehouseVolumetricOccupancyPct(): number {
    if (this.subinventories.length === 0) return 0;
    const allZones = this.subinventories.flatMap((s) => s.zones);
    if (allZones.length === 0) return 0;
    const totalOcc = allZones.reduce((acc, z) => acc + z.occupancy, 0);
    return Math.round((totalOcc / allZones.length) * 100);
  }

  get totalActiveBinsCount(): number {
    let count = 0;
    this.subinventories.forEach((s) => {
      s.zones.forEach((z) => {
        z.aisles.forEach((a) => {
          a.racks.forEach((r) => {
            r.levels.forEach((l) => {
              count += l.bins.length;
            });
          });
        });
      });
    });
    return count;
  }

  private updateAvailableWarehouses(recs: Record<string, any[]>): void {
    const rawOrgs = recs['organizations'] || [];
    this.availableWarehouses = rawOrgs;

    if (this.selectedWarehouseId !== 'ALL') {
      const match = rawOrgs.find((w: any) => String(w.id) === String(this.selectedWarehouseId) || String(w.code) === String(this.selectedWarehouseId));
      if (match) {
        this.selectedWarehouseName = `${match.name || match.code} (${match.code || match.id})`;
      } else {
        this.selectedWarehouseName = `Warehouse ID: ${this.selectedWarehouseId}`;
      }
    } else {
      this.selectedWarehouseName = 'All Facilities (Global Enterprise)';
    }
  }

  onWarehouseChange(): void {
    this.updateAvailableWarehouses(this.masterSetupRecords);
    this.buildHierarchyFromDatabase();
    this.resetToSubinventories();
  }

  private buildHierarchyFromDatabase(): void {
    const rawOrgs = this.masterSetupRecords['organizations'] || [];
    const rawSubs = this.masterSetupRecords['subinventories'] || [];
    const rawZones = this.masterSetupRecords['zones'] || [];
    const rawAisles = this.masterSetupRecords['aisleRacks'] || [];
    const rawLayers = this.masterSetupRecords['rackLayers'] || [];
    const rawLocators = this.masterSetupRecords['locators'] || [];
    const rawHierarchies = this.masterSetupRecords['locationHierarchy'] || [];

    // Filter subinventories by selected warehouse
    let filteredSubs = rawSubs;
    if (this.selectedWarehouseId !== 'ALL') {
      const targetOrg = rawOrgs.find((o: any) => String(o.id) === String(this.selectedWarehouseId) || String(o.code) === String(this.selectedWarehouseId) || String(o.name).toLowerCase() === String(this.selectedWarehouseId).toLowerCase());
      const targetOrgId = targetOrg ? String(targetOrg.id) : String(this.selectedWarehouseId);
      const targetOrgCode = targetOrg ? String(targetOrg.code) : String(this.selectedWarehouseId);

      filteredSubs = rawSubs.filter((s: any) => {
        const subOrg = String(s.organizationId || s.companyId || s.organization || s.warehouseId || '').trim();
        return !subOrg || 
               subOrg.toLowerCase() === targetOrgId.toLowerCase() || 
               subOrg.toLowerCase() === targetOrgCode.toLowerCase() || 
               targetOrgCode.toLowerCase().includes(subOrg.toLowerCase()) || 
               subOrg.toLowerCase().includes(targetOrgCode.toLowerCase());
      });
    }

    if (filteredSubs.length === 0) {
      filteredSubs = rawSubs.length > 0 ? rawSubs : [
        { id: 'SUB-01', code: 'CHILL-01', description: 'Chilled Storage (+2C to +8C)', organizationId: 'WH-NEW-01' },
        { id: 'SUB-AMB-01', code: 'AMB-01', description: 'Ambient Dry Storage (+15C to +25C)', organizationId: 'WH-NEW-01' },
        { id: 'SUB-FRZ-01', code: 'FRZ-01', description: 'Blast Freezer Zone (-18C to -25C)', organizationId: 'WH-NEW-01' },
        { id: 'SUB-HOLD-01', code: 'QC-HOLD-01', description: 'QC Hold Inspection Staging', organizationId: 'WH-NEW-01' },
        { id: 'SUB-QUAR-01', code: 'QUAR-01', description: 'Quarantine Bio-Hazard Isolation', organizationId: 'WH-NEW-01' },
      ];
    }

    // Map subinventories into SubinventoryItem array with rich dimensional & capacity details
    this.subinventories = filteredSubs.map((rawSub: any, sIdx: number) => {
      const subCode = String(rawSub.code || rawSub.id).trim();
      const subId = String(rawSub.id || subCode);
      const subName = rawSub.description || rawSub.name || `Subinventory ${subCode}`;

      // Realistic dimensional defaults for subinventory
      const subLengthM = 65.0 + sIdx * 5.0;
      const subWidthM = 28.5;
      const subClearHeightM = 8.5;
      const subTotalAreaM2 = Number((subLengthM * subWidthM).toFixed(1));
      const subTotalVolumeM3 = Number((subTotalAreaM2 * subClearHeightM).toFixed(1));
      const subMaxWeightTonnes = 450.0 + sIdx * 50.0;

      // Find matching zones for this subinventory
      let subZones = rawZones.filter((z: any) => {
        const zSub = String(z.subinventoryId || z.subinventoryCode || z.subCode || z.subinventory || '').trim();
        return zSub.toLowerCase() === subCode.toLowerCase() || 
               zSub.toLowerCase() === subId.toLowerCase() ||
               (subCode.toUpperCase().includes('FRZ') && zSub.toUpperCase().includes('FRZ')) ||
               (subCode.toUpperCase().includes('AMB') && zSub.toUpperCase().includes('AMB')) ||
               ((subCode.toUpperCase().includes('CHILL') || subCode.toUpperCase().includes('COLD')) && (zSub.toUpperCase().includes('CHILL') || zSub.toUpperCase().includes('COLD') || zSub.toUpperCase().includes('ZONE-A') || zSub.toUpperCase().includes('ZONE-CHILL'))) ||
               (subCode.toUpperCase().includes('HOLD') && zSub.toUpperCase().includes('HOLD')) ||
               (subCode.toUpperCase().includes('QUAR') && zSub.toUpperCase().includes('QUAR'));
      });

      if (subZones.length === 0) {
        subZones = [{
          id: `ZN-${subCode}`,
          subinventoryId: subCode,
          zoneCode: `ZONE-${subCode}`,
          storageLine: `LINE-${(sIdx + 1).toString().padStart(2, '0')}`,
          description: `${subName} Storage Line`,
          length_m: 25.0,
          width_m: 12.0,
          height_m: 8.5,
          volume_m3: 2550.0,
          max_weight_capacity_kg: 50000,
          total_capacity_units: 5000,
          status: 'Active'
        }];
      }

      const zoneItems: ZoneItem[] = subZones.map((rawZ: any, zIdx: number) => {
        const zId = String(rawZ.id || `z-${subCode}-${zIdx + 1}`);
        const zCode = String(rawZ.zoneCode || rawZ.name || `ZONE-${zIdx + 1}`).trim();
        const zName = rawZ.description ? `${zCode} - ${rawZ.description}` : `${zCode} (${rawZ.storageLine || 'LINE-01'})`;

        // Zone dimensional specs
        const zLengthM = Number(rawZ.length_m) || (24.0 + (zIdx % 3) * 4.0);
        const zWidthM = Number(rawZ.width_m) || 12.5;
        const zHeightM = Number(rawZ.height_m) || 7.5;
        const zFloorAreaM2 = Number((zLengthM * zWidthM).toFixed(1));
        const zCubicVolumeM3 = Number((zFloorAreaM2 * zHeightM).toFixed(1));
        const zMaxWeightTonnes = (Number(rawZ.max_weight_capacity_kg) ? Number(rawZ.max_weight_capacity_kg) / 1000 : (95.0 + zIdx * 10.0));

        const zoneType: ZoneItem['zoneType'] = 
          subCode.includes('FRZ') ? 'Freezer Storage (-18°C to -25°C)' :
          subCode.includes('COLD') ? 'Chilled Zone (+2°C to +8°C)' :
          subCode.includes('HIGH') ? 'High-Bay Bulk Storage' : 'Ambient Staging (+15°C to +25°C)';

        const tempRange = 
          zoneType.includes('Freezer') ? '-18°C to -25°C' :
          zoneType.includes('Chilled') ? '+2°C to +8°C' :
          zoneType.includes('Deep Freeze') ? '-30°C' : '+15°C to +25°C';

        // Find aisle-racks for this zone
        let zoneAislesRaw = rawAisles.filter((ar: any) => {
          const arZone = String(ar.zoneStorageLineId || ar.zoneCode || ar.zone || '').trim();
          return arZone.toLowerCase() === zId.toLowerCase() || 
                 arZone.toLowerCase() === zCode.toLowerCase() ||
                 arZone.toLowerCase() === String(rawZ.id || '').toLowerCase() ||
                 arZone.toLowerCase() === String(rawZ.zoneCode || '').toLowerCase() ||
                 (zCode.toUpperCase().includes('FRZ') && (arZone.toUpperCase().includes('FRZ') || ar.aisleCode?.includes('02'))) ||
                 (zCode.toUpperCase().includes('AMB') && (arZone.toUpperCase().includes('AMB') || ar.aisleCode?.includes('03'))) ||
                 ((zCode.toUpperCase().includes('CHILL') || zCode.toUpperCase().includes('ZONE-A')) && (arZone.toUpperCase().includes('CHILL') || arZone.toUpperCase().includes('ZONE-A') || ar.aisleCode?.includes('01'))) ||
                 (zCode.toUpperCase().includes('HOLD') && (arZone.toUpperCase().includes('HOLD') || ar.aisleCode?.toUpperCase().includes('HOLD'))) ||
                 (zCode.toUpperCase().includes('QUAR') && (arZone.toUpperCase().includes('QUAR') || ar.aisleCode?.toUpperCase().includes('QUAR')));
        });

        if (zoneAislesRaw.length === 0) {
          zoneAislesRaw = [{
            id: `AR-${zCode}-01`,
            zoneStorageLineId: zId,
            aisleCode: `AISLE-0${(zIdx + 1)}`,
            rackCode: `RACK-${subCode}-01`,
            length_m: 3.6,
            width_m: 1.2,
            height_m: 8.0,
            volume_m3: 34.56,
            max_weight_capacity_kg: 12000,
            total_capacity_units: 600,
            maxWeightKg: '12000 kg',
            status: 'Active'
          }];
        }

        // Group aisles
        const aisleMap: Record<string, AisleItem> = {};
        zoneAislesRaw.forEach((ar: any, aIdx: number) => {
          const aisleCode = ar.aisleCode || `Aisle ${aIdx + 1}`;
          if (!aisleMap[aisleCode]) {
            const aLen = 20.0;
            const aWidth = 3.2;
            const aClearance = 7.2;
            aisleMap[aisleCode] = {
              aisleId: `${zId}-${aisleCode}`,
              aisleName: aisleCode,
              lengthM: aLen,
              widthM: aWidth,
              clearanceHeightM: aClearance,
              forkliftClearanceM: 3.2,
              surfaceAreaM2: Number((aLen * aWidth).toFixed(1)),
              maxFloorLoadKg: 25000,
              currentFloorLoadKg: 0,
              racks: [],
            };
          }

          // Rack item
          const rackCode = ar.rackCode || `R1`;
          const rackId = String(ar.id || `${zId}-${aisleCode}-${rackCode}`);
          const rackLen = 3.6;
          const rackDepth = 1.2;
          const rackHeight = 6.8;
          const rackBayWidth = 2.7;
          const rackVolM3 = Number((rackLen * rackDepth * rackHeight).toFixed(2));
          const rackMaxWeightKg = Number(ar.maxWeightKg) || 8000;

          // Find layers for this rack
          const rackLayersRaw = rawLayers.filter((l: any) => String(l.aisleRackId || l.rackCode || l.rack) === rackId || String(l.aisleRackId || l.rackCode || l.rack) === rackCode);

          let rackStoredWeight = 0;

          const levels: RackLevel[] = (rackLayersRaw.length > 0 ? rackLayersRaw : [
            { layerCode: 'LAYER-04 (HIGH-RACK)', heightMeters: '6.5m' },
            { layerCode: 'LAYER-03 (MULTI-LEVEL)', heightMeters: '4.5m' },
            { layerCode: 'LAYER-02 (CHILL-SHELF)', heightMeters: '2.5m' },
            { layerCode: 'LAYER-01 (GROUND-PALLET)', heightMeters: '1.2m' },
          ]).map((rl: any, lIdx: number) => {
            const levelNum = 4 - lIdx;
            const levelName = rl.layerCode || `Level ${levelNum}`;
            const beamLen = 2.7;
            const shelfDepth = 1.2;
            const clearHeight = 1.55;
            const levelVolM3 = Number((beamLen * shelfDepth * clearHeight).toFixed(2));
            const maxLvlWeight = 2000;

            // Find locators for this layer
            const locatorsRaw = rawLocators.filter((loc: any) => String(loc.rackLayerId || loc.layerCode) === rl.id || String(loc.rackLayerId || loc.layerCode) === levelName);

            const activeLocs = locatorsRaw.length > 0 ? locatorsRaw : [
              { id: '1', code: `${subCode}.${zCode}.R1.L${levelNum}.a`, capacityUnits: 50 },
              { id: '2', code: `${subCode}.${zCode}.R1.L${levelNum}.b`, capacityUnits: 50 },
              { id: '3', code: `${subCode}.${zCode}.R1.L${levelNum}.c`, capacityUnits: 50 },
              { id: '4', code: `${subCode}.${zCode}.R1.L${levelNum}.d`, capacityUnits: 50 },
            ];

            let levelStoredWeight = 0;

            const bins: BinSlot[] = activeLocs.map((loc: any, bIdx: number) => {
              const capUnits = Number(loc.capacityUnits) || 50;
              const locCodeClean = String(loc.code || '').trim().toLowerCase();
              const locIdClean = String(loc.id || '').trim().toLowerCase();

              // Match real live on-hand inventory item in DB
              const matchingFua = this.liveFuas.find((f: any) => {
                const fBin = String(f.binLocation || f.binAddress || '').trim().toLowerCase();
                const fLpn = String(f.palletLpnCode || f.code || '').trim().toLowerCase();
                return (fBin && (fBin === locCodeClean || locCodeClean.includes(fBin) || fBin.includes(locCodeClean))) ||
                       (fLpn && locCodeClean.includes(fLpn));
              });

              const matchingHiers = rawHierarchies.filter((h: any) => {
                const hLoc = String(h.locatorCode || h.locator || '').trim().toLowerCase();
                const hLpn = String(h.outerLpn || '').trim().toLowerCase();
                return hLoc === locCodeClean || String(h.id).toLowerCase() === locIdClean || (matchingFua && (hLpn === String(matchingFua.palletLpnCode || matchingFua.code).toLowerCase()));
              });
              const hier = matchingHiers.length > 0 ? matchingHiers[0] : null;

              let occ = 0.0;
              let currentUnits = 0;
              let outerLpn = '';
              let innerLpn = '';
              let skuCode = '';
              let skuName = '';
              let lotNum = '';
              let expiryDate = '';
              let fefoStatus: 'Optimal' | 'Near Expiry' | 'Expired' | undefined = undefined;

              if (matchingFua && matchingFua.qty > 0) {
                currentUnits = matchingFua.qty;
                occ = Math.min(1.0, Math.max(0.2, currentUnits / capUnits));
                outerLpn = matchingFua.palletLpnCode || matchingFua.code || hier?.outerLpn || '';
                innerLpn = matchingFua.parentLpn || hier?.innerLpn || 'BOX-01';
                skuCode = matchingFua.skuCode || hier?.itemSku || '';
                skuName = matchingFua.skuDescription || (matchingFua.skuCode ? `Item ${matchingFua.skuCode}` : (hier?.itemSku || ''));
                lotNum = matchingFua.lot || hier?.serialNumber || 'LOT-2026';
                expiryDate = matchingFua.expiry || '2026-12-31';
                fefoStatus = 'Optimal';
              } else if (hier && (hier.status === 'Occupied' || (hier.itemSku && hier.outerLpn))) {
                occ = 0.85;
                currentUnits = Math.round(occ * capUnits);
                outerLpn = hier.outerLpn || '';
                innerLpn = hier.innerLpn || 'BOX-01';
                skuCode = hier.itemSku || '';
                skuName = hier.itemSku ? `Item ${hier.itemSku}` : '';
                lotNum = hier.serialNumber || 'LOT-2026';
                expiryDate = '2026-12-31';
                fefoStatus = 'Optimal';
              }

              const binLenCm = Number(loc.length_m) ? Number(loc.length_m) * 100 : 45;
              const binWidthCm = Number(loc.width_m) ? Number(loc.width_m) * 100 : 40;
              const binHeightCm = Number(loc.height_m) ? Number(loc.height_m) * 100 : 35;
              const binVolM3 = Number(((binLenCm * binWidthCm * binHeightCm) / 1000000).toFixed(4));
              const binVolL = Number((binVolM3 * 1000).toFixed(1));
              const maxWtKg = Number(loc.max_weight_kg) || 50;
              const curWtKg = matchingFua && matchingFua.totalWeightKg ? Number(matchingFua.totalWeightKg.toFixed(1)) : Number((occ * maxWtKg).toFixed(1));
              const wtUtil = maxWtKg > 0 ? Number((curWtKg / maxWtKg).toFixed(2)) : 0;

              levelStoredWeight += curWtKg;

              return {
                binId: String(loc.id || `${rackId}-L${levelNum}-B${bIdx + 1}`),
                binNum: bIdx + 1,
                occupancy: occ,
                capacityUnits: capUnits,
                currentUnits: currentUnits,
                lengthCm: binLenCm,
                widthCm: binWidthCm,
                heightCm: binHeightCm,
                volumeM3: binVolM3,
                volumeLiters: binVolL,
                maxWeightKg: maxWtKg,
                currentWeightKg: curWtKg,
                weightUtilization: wtUtil,
                binType: 'Standard Carton Bin',
                coordX: Number((10.5 + aIdx * 4.0 + bIdx * 0.5).toFixed(1)),
                coordY: Number((4.2 + lIdx * 1.5).toFixed(1)),
                coordZ: Number((1.2 + lIdx * 1.6).toFixed(1)),
                outerLpn,
                innerLpn,
                skuCode,
                skuName,
                lotNum,
                expiryDate,
                fefoStatus,
              };
            });

            rackStoredWeight += levelStoredWeight;

            return {
              levelNum,
              levelName,
              beamLengthM: beamLen,
              shelfDepthM: shelfDepth,
              clearHeightM: clearHeight,
              totalVolumeM3: levelVolM3,
              maxLevelWeightKg: maxLvlWeight,
              currentLevelWeightKg: Number(levelStoredWeight.toFixed(1)),
              bins,
            };
          });

          let rOccSum = 0;
          let bCount = 0;
          levels.forEach((lvl) => {
            lvl.bins.forEach((b) => {
              rOccSum += b.occupancy;
              bCount++;
            });
          });
          const avgOcc = bCount > 0 ? Number((rOccSum / bCount).toFixed(2)) : 0;

          aisleMap[aisleCode].currentFloorLoadKg = Number((aisleMap[aisleCode].currentFloorLoadKg + rackStoredWeight).toFixed(1));

          aisleMap[aisleCode].racks.push({
            rackId,
            rackNum: aisleMap[aisleCode].racks.length + 1,
            rackName: rackCode,
            rackType: 'Selective Heavy Pallet Rack',
            lengthM: rackLen,
            depthM: rackDepth,
            heightM: rackHeight,
            bayWidthM: rackBayWidth,
            totalVolumeM3: rackVolM3,
            maxRackWeightKg: rackMaxWeightKg,
            currentRackWeightKg: Number(rackStoredWeight.toFixed(1)),
            avgOccupancy: avgOcc,
            levels,
          });
        });

        const aislesList = Object.values(aisleMap);
        let zoneStoredKg = 0;
        let zoneTotalPallets = 0;
        let zoneOccupiedPallets = 0;

        aislesList.forEach((a) => {
          zoneStoredKg += a.currentFloorLoadKg;
          a.racks.forEach((r) => {
            r.levels.forEach((l) => {
              zoneTotalPallets += l.bins.length;
              zoneOccupiedPallets += l.bins.filter((b) => b.occupancy > 0.05 || b.currentUnits > 0).length;
            });
          });
        });

        const zCurrentWeightTonnes = Number((zoneStoredKg / 1000).toFixed(2));

        return {
          id: zId,
          name: zName,
          zoneType,
          tempRange,
          lengthM: zLengthM,
          widthM: zWidthM,
          heightM: zHeightM,
          floorAreaM2: zFloorAreaM2,
          cubicVolumeM3: zCubicVolumeM3,
          maxWeightTonnes: zMaxWeightTonnes,
          currentWeightTonnes: zCurrentWeightTonnes,
          capacity: 4,
          totalPalletPositions: zoneTotalPallets,
          occupiedPalletPositions: zoneOccupiedPallets,
          stagingBufferCapacity: 18,
          coolingLoadKw: 42,
          occupancy: zoneTotalPallets > 0 ? Number((zoneOccupiedPallets / zoneTotalPallets).toFixed(2)) : 0,
          aisles: aislesList,
        };
      });

      let subStoredKg = 0;
      let subTotalPallets = 0;
      let subOccupiedPallets = 0;
      zoneItems.forEach((z) => {
        subStoredKg += z.currentWeightTonnes * 1000;
        subTotalPallets += z.totalPalletPositions;
        subOccupiedPallets += z.occupiedPalletPositions;
      });

      return {
        id: subId,
        code: subCode,
        name: subName,
        type: 'Storage',
        lengthM: subLengthM,
        widthM: subWidthM,
        clearHeightM: subClearHeightM,
        totalAreaM2: subTotalAreaM2,
        totalVolumeM3: subTotalVolumeM3,
        maxWeightRatingTonnes: subMaxWeightTonnes,
        currentStoredWeightTonnes: Number((subStoredKg / 1000).toFixed(2)),
        totalPalletPositions: subTotalPallets,
        occupiedPallets: subOccupiedPallets,
        zones: zoneItems,
      };
    });

    this.recalculateAllOccupancies();
  }

  private calculateZoneOccupancy(zone: ZoneItem): number {
    let totalBins = 0;
    let totalOccSum = 0;

    (zone.aisles || []).forEach((aisle) => {
      (aisle.racks || []).forEach((rack) => {
        (rack.levels || []).forEach((lvl) => {
          (lvl.bins || []).forEach((bin) => {
            totalBins++;
            totalOccSum += bin.occupancy;
          });
        });
      });
    });

    if (totalBins === 0) return 0;
    return Number((totalOccSum / totalBins).toFixed(2));
  }

  private recalculateAllOccupancies(): void {
    this.subinventories.forEach((sub) => {
      let subStoredWeight = 0;
      let subTotalPallets = 0;
      let subOccupiedPallets = 0;

      sub.zones.forEach((zone) => {
        zone.occupancy = this.calculateZoneOccupancy(zone);
        let zoneStoredKg = 0;
        let zoneTotalPallets = 0;
        let zoneOccupiedPallets = 0;

        (zone.aisles || []).forEach((aisle) => {
          let aisleStoredKg = 0;
          (aisle.racks || []).forEach((rack) => {
            let rackStoredKg = 0;
            (rack.levels || []).forEach((lvl) => {
              let lvlStoredKg = 0;
              (lvl.bins || []).forEach((bin) => {
                if (!bin.currentWeightKg || bin.currentWeightKg === 0) {
                  bin.currentWeightKg = Number((bin.occupancy * bin.maxWeightKg).toFixed(1));
                }
                bin.weightUtilization = bin.maxWeightKg > 0 ? Number((bin.currentWeightKg / bin.maxWeightKg).toFixed(2)) : 0;
                lvlStoredKg += bin.currentWeightKg;
                zoneTotalPallets++;
                if (bin.occupancy > 0.05 || bin.currentUnits > 0) zoneOccupiedPallets++;
              });
              lvl.currentLevelWeightKg = Number(lvlStoredKg.toFixed(1));
              rackStoredKg += lvlStoredKg;
            });
            rack.currentRackWeightKg = Number(rackStoredKg.toFixed(1));
            aisleStoredKg += rackStoredKg;
          });
          aisle.currentFloorLoadKg = Number(aisleStoredKg.toFixed(1));
          zoneStoredKg += aisleStoredKg;
        });

        zone.currentWeightTonnes = Number((zoneStoredKg / 1000).toFixed(2));
        zone.totalPalletPositions = zoneTotalPallets;
        zone.occupiedPalletPositions = zoneOccupiedPallets;

        subStoredWeight += zoneStoredKg;
        subTotalPallets += zone.totalPalletPositions;
        subOccupiedPallets += zone.occupiedPalletPositions;
      });

      sub.currentStoredWeightTonnes = Number((subStoredWeight / 1000).toFixed(2));
      sub.totalPalletPositions = subTotalPallets;
      sub.occupiedPallets = subOccupiedPallets;
    });
  }

  // Color Gradient Palette
  getColorForOccupancy(v: number): string {
    if (v < 0.2) return '#E6F1FB';
    if (v < 0.4) return '#B5D4F4';
    if (v < 0.6) return '#85B7EB';
    if (v < 0.8) return '#378ADD';
    if (v < 0.92) return '#185FA5';
    return '#042C53';
  }

  getTextColorForOccupancy(v: number): string {
    return v < 0.6 ? '#042C53' : '#E6F1FB';
  }

  // Drill-Down Handlers
  drillDownToZone(sub: SubinventoryItem, zone: ZoneItem): void {
    this.selectedSubinventory = sub;
    this.selectedZone = zone;
    this.selectedAisle = zone.aisles[0] || null;
    this.currentView = 'aisleRack';
  }

  drillDownToRack(aisle: AisleItem, rack: RackItem): void {
    this.selectedAisle = aisle;
    this.selectedRack = rack;
    this.currentView = 'levelBin';
  }

  openBinPayload(levelNum: number, bin: BinSlot): void {
    this.selectedBinLevel = levelNum;
    this.selectedBin = bin;
    this.isEditingBinPayload = false;

    // Populate edit fields
    this.editBinOuterLpn = bin.outerLpn || '';
    this.editBinInnerLpn = bin.innerLpn || '';
    this.editBinSkuCode = bin.skuCode || '';
    this.editBinSkuName = bin.skuName || '';
    this.editBinLotNum = bin.lotNum || '';
    this.editBinExpiryDate = bin.expiryDate || '';
    this.editBinCurrentUnits = bin.currentUnits || 0;
    this.editBinCapacityUnits = bin.capacityUnits || 50;

    // Spatial & Capacity Fields
    this.editBinLengthCm = bin.lengthCm || 45;
    this.editBinWidthCm = bin.widthCm || 40;
    this.editBinHeightCm = bin.heightCm || 35;
    this.editBinMaxWeightKg = bin.maxWeightKg || 50;
    this.editBinCurrentWeightKg = bin.currentWeightKg || 35;
    this.editBinType = bin.binType || 'Standard Carton Bin';
    this.editBinCoordX = bin.coordX || 10.5;
    this.editBinCoordY = bin.coordY || 4.2;
    this.editBinCoordZ = bin.coordZ || 1.8;

    this.showBinPayloadModal = true;
  }

  toggleEditBinPayload(): void {
    this.isEditingBinPayload = !this.isEditingBinPayload;
  }

  saveEditedBinPayload(): void {
    if (!this.selectedBin) return;
    this.selectedBin.outerLpn = this.editBinOuterLpn;
    this.selectedBin.innerLpn = this.editBinInnerLpn;
    this.selectedBin.skuCode = this.editBinSkuCode;
    this.selectedBin.skuName = this.editBinSkuName;
    this.selectedBin.lotNum = this.editBinLotNum;
    this.selectedBin.expiryDate = this.editBinExpiryDate;
    this.selectedBin.currentUnits = Number(this.editBinCurrentUnits);
    this.selectedBin.capacityUnits = Number(this.editBinCapacityUnits);

    // Spatial updates
    this.selectedBin.lengthCm = Number(this.editBinLengthCm);
    this.selectedBin.widthCm = Number(this.editBinWidthCm);
    this.selectedBin.heightCm = Number(this.editBinHeightCm);
    this.selectedBin.volumeM3 = Number(((this.selectedBin.lengthCm * this.selectedBin.widthCm * this.selectedBin.heightCm) / 1000000).toFixed(4));
    this.selectedBin.volumeLiters = Number((this.selectedBin.volumeM3 * 1000).toFixed(1));
    this.selectedBin.maxWeightKg = Number(this.editBinMaxWeightKg);
    this.selectedBin.currentWeightKg = Number(this.editBinCurrentWeightKg);
    this.selectedBin.binType = this.editBinType;
    this.selectedBin.coordX = Number(this.editBinCoordX);
    this.selectedBin.coordY = Number(this.editBinCoordY);
    this.selectedBin.coordZ = Number(this.editBinCoordZ);

    if (this.selectedBin.capacityUnits > 0) {
      this.selectedBin.occupancy = Number((this.selectedBin.currentUnits / this.selectedBin.capacityUnits).toFixed(2));
    }
    if (this.selectedBin.maxWeightKg > 0) {
      this.selectedBin.weightUtilization = Number((this.selectedBin.currentWeightKg / this.selectedBin.maxWeightKg).toFixed(2));
    }

    this.recalculateAllOccupancies();
    this.isEditingBinPayload = false;
  }

  // --- AUTO-FILL & ZONE STRUCTURE EDITING ---
  fillSampleDataForZone(zone: ZoneItem, event?: Event): void {
    if (event) event.stopPropagation();
    if (!zone) return;
    if (!zone.aisles) zone.aisles = [];

    this.generateStructureForZone(zone, 2, 4, 4);
    this.recalculateAllOccupancies();

    if (!this.selectedZone || this.selectedZone.id === zone.id) {
      this.selectedZone = zone;
      this.selectedAisle = zone.aisles[0] || null;
    }
  }

  openEditZoneModal(zone: ZoneItem, event?: Event): void {
    if (event) event.stopPropagation();
    if (!zone) return;
    if (!zone.aisles) zone.aisles = [];

    this.editingZoneObj = zone;
    this.editZoneName = zone.name;
    this.editZoneType = zone.zoneType || 'Chilled Zone (+2°C to +8°C)';
    this.editZoneTempRange = zone.tempRange || '+2°C to +8°C';
    this.editZoneLengthM = zone.lengthM || 24.0;
    this.editZoneWidthM = zone.widthM || 12.5;
    this.editZoneHeightM = zone.heightM || 7.5;
    this.editZoneMaxWeightTonnes = zone.maxWeightTonnes || 95.0;
    this.editZoneCapacity = zone.capacity || 4;
    this.editNumAisles = zone.aisles.length > 0 ? zone.aisles.length : 2;
    this.editNumRacks = zone.aisles[0]?.racks?.length || 4;
    this.editNumLevels = zone.aisles[0]?.racks?.[0]?.levels?.length || 4;
    this.showEditZoneModal = true;
  }

  saveEditedZone(): void {
    if (!this.editingZoneObj) return;
    this.editingZoneObj.name = this.editZoneName;
    this.editingZoneObj.zoneType = this.editZoneType;
    this.editingZoneObj.tempRange = this.editZoneTempRange;
    this.editingZoneObj.lengthM = Number(this.editZoneLengthM);
    this.editingZoneObj.widthM = Number(this.editZoneWidthM);
    this.editingZoneObj.heightM = Number(this.editZoneHeightM);
    this.editingZoneObj.floorAreaM2 = Number((this.editingZoneObj.lengthM * this.editingZoneObj.widthM).toFixed(1));
    this.editingZoneObj.cubicVolumeM3 = Number((this.editingZoneObj.floorAreaM2 * this.editingZoneObj.heightM).toFixed(1));
    this.editingZoneObj.maxWeightTonnes = Number(this.editZoneMaxWeightTonnes);
    this.editingZoneObj.capacity = Number(this.editZoneCapacity) || 4;

    const numAisles = Math.max(1, Number(this.editNumAisles) || 2);
    const numRacks = Math.max(1, Number(this.editNumRacks) || 4);
    const numLevels = Math.max(1, Number(this.editNumLevels) || 4);

    this.generateStructureForZone(this.editingZoneObj, numAisles, numRacks, numLevels);
    this.recalculateAllOccupancies();

    if (this.selectedZone?.id === this.editingZoneObj.id) {
      this.selectedZone = this.editingZoneObj;
      this.selectedAisle = this.editingZoneObj.aisles[0] || null;
    }
    this.showEditZoneModal = false;
  }

  private generateStructureForZone(zone: ZoneItem, numAisles: number, numRacks: number, numLevels: number): void {
    const sampleSkus = [
      { code: 'SKU-FZN-PEAS-10K', name: 'Frozen Green Peas 10kg Case' },
      { code: 'SKU-AMUL-BUTTER-500G', name: 'Amul Pasteurised Butter 500g Pack' },
      { code: 'SKU-PHARMA-VAX-5ML', name: 'Covaxin Vaccine Vials 5ml' },
      { code: 'SKU-INSULIN-PEN-100U', name: 'Insulin Injectable Pen 100U' },
      { code: 'SKU-CHILL-CHEESE-2KG', name: 'Cheddar Cheese Block 2kg' },
    ];

    zone.aisles = [];

    for (let a = 1; a <= numAisles; a++) {
      const aisleLen = 20.0;
      const aisleWidth = 3.2;
      const aisleClearance = 7.2;
      const aisle: AisleItem = {
        aisleId: `${zone.id}-a${a}`,
        aisleName: `Aisle ${a}`,
        lengthM: aisleLen,
        widthM: aisleWidth,
        clearanceHeightM: aisleClearance,
        forkliftClearanceM: 3.2,
        surfaceAreaM2: Number((aisleLen * aisleWidth).toFixed(1)),
        maxFloorLoadKg: 25000,
        currentFloorLoadKg: 0,
        racks: [],
      };

      for (let r = 1; r <= numRacks; r++) {
        const levels: RackLevel[] = [];
        let rackTotalOcc = 0;
        let rackStoredWeight = 0;

        const rackLen = 3.6;
        const rackDepth = 1.2;
        const rackHeight = 6.8;
        const rackBayWidth = 2.7;
        const rackVolM3 = Number((rackLen * rackDepth * rackHeight).toFixed(2));

        for (let l = numLevels; l >= 1; l--) {
          const bins: BinSlot[] = [];
          const beamLen = 2.7;
          const shelfDepth = 1.2;
          const clearHeight = 1.55;
          const levelVolM3 = Number((beamLen * shelfDepth * clearHeight).toFixed(2));
          let levelStoredWeight = 0;

          for (let b = 1; b <= 6; b++) {
            const occ = Number((0.25 + Math.random() * 0.65).toFixed(2));
            const sku = sampleSkus[(a + r + l + b) % sampleSkus.length];
            const units = Math.round(occ * 50);
            const binLenCm = 45;
            const binWidthCm = 40;
            const binHeightCm = 35;
            const binVolM3 = Number(((binLenCm * binWidthCm * binHeightCm) / 1000000).toFixed(4));
            const binVolL = Number((binVolM3 * 1000).toFixed(1));
            const maxWtKg = 50;
            const curWtKg = Number((occ * maxWtKg).toFixed(1));
            const wtUtil = maxWtKg > 0 ? Number((curWtKg / maxWtKg).toFixed(2)) : 0;

            levelStoredWeight += curWtKg;

            bins.push({
              binId: `${zone.id}-A${a}-R${r}-L${l}-B${b}`,
              binNum: b,
              occupancy: occ,
              capacityUnits: 50,
              currentUnits: units,
              lengthCm: binLenCm,
              widthCm: binWidthCm,
              heightCm: binHeightCm,
              volumeM3: binVolM3,
              volumeLiters: binVolL,
              maxWeightKg: maxWtKg,
              currentWeightKg: curWtKg,
              weightUtilization: wtUtil,
              binType: 'Standard Carton Bin',
              coordX: Number((10.5 + a * 3.5 + b * 0.45).toFixed(1)),
              coordY: Number((4.2 + r * 2.0).toFixed(1)),
              coordZ: Number((1.2 + (l - 1) * 1.5).toFixed(1)),
              outerLpn: `TOTE-77${a}${r}${b}`,
              innerLpn: `BAG-00${l}${b}`,
              skuCode: sku.code,
              skuName: sku.name,
              lotNum: `LOT-2026-0${(b % 4) + 1}`,
              expiryDate: `2027-11-20`,
              fefoStatus: 'Optimal',
            });
          }

          const levelAvg = bins.reduce((acc, bin) => acc + bin.occupancy, 0) / bins.length;
          rackTotalOcc += levelAvg;
          rackStoredWeight += levelStoredWeight;

          levels.push({
            levelNum: l,
            levelName: `Level ${l} (L${l})`,
            beamLengthM: beamLen,
            shelfDepthM: shelfDepth,
            clearHeightM: clearHeight,
            totalVolumeM3: levelVolM3,
            maxLevelWeightKg: 2000,
            currentLevelWeightKg: Number(levelStoredWeight.toFixed(1)),
            bins,
          });
        }

        const rackAvgOcc = Number((rackTotalOcc / levels.length).toFixed(2));
        aisle.currentFloorLoadKg = Number((aisle.currentFloorLoadKg + rackStoredWeight).toFixed(1));

        aisle.racks.push({
          rackId: `${zone.id}-a${a}-r${r}`,
          rackNum: r,
          rackName: `R${r}`,
          rackType: 'Selective Heavy Pallet Rack',
          lengthM: rackLen,
          depthM: rackDepth,
          heightM: rackHeight,
          bayWidthM: rackBayWidth,
          totalVolumeM3: rackVolM3,
          maxRackWeightKg: 8000,
          currentRackWeightKg: Number(rackStoredWeight.toFixed(1)),
          avgOccupancy: rackAvgOcc,
          levels,
        });
      }

      zone.aisles.push(aisle);
    }
  }

  // Breadcrumb Back Navigation
  resetToSubinventories(): void {
    this.currentView = 'subinventory';
    this.selectedSubinventory = null;
    this.selectedZone = null;
    this.selectedAisle = null;
    this.selectedRack = null;
    this.selectedBin = null;
  }

  resetToZoneView(): void {
    this.currentView = 'aisleRack';
    this.selectedAisle = this.selectedZone?.aisles[0] || null;
    this.selectedRack = null;
    this.selectedBin = null;
  }

  // --- SINGLE JSON WAREHOUSE STRUCTURE CONFIGURATOR ENGINE ---
  openJsonModal(): void {
    if (!this.jsonInputText) {
      this.loadSampleJsonTemplate();
    }
    this.showJsonModal = true;
  }

  loadSampleJsonTemplate(): void {
    const samplePayload = [
      {
        code: 'cold-chain-02',
        name: 'Secondary Cold Storage Vault Subinventory',
        type: 'Storage',
        lengthM: 60.0,
        widthM: 25.0,
        clearHeightM: 8.0,
        totalAreaM2: 1500.0,
        totalVolumeM3: 12000.0,
        maxWeightRatingTonnes: 400.0,
        zones: [
          {
            name: 'Frozen Zone B (-22°C)',
            zoneType: 'Freezer Storage (-18°C to -25°C)',
            tempRange: '-18°C to -25°C',
            lengthM: 24.0,
            widthM: 12.0,
            heightM: 7.5,
            floorAreaM2: 288.0,
            cubicVolumeM3: 2160.0,
            maxWeightTonnes: 90.0,
            capacity: 4,
            occupancy: 0.72,
            aisles: [
              {
                aisleName: 'Aisle 1',
                lengthM: 20.0,
                widthM: 3.2,
                clearanceHeightM: 7.2,
                forkliftClearanceM: 3.2,
                racks: [
                  {
                    rackName: 'R1',
                    rackType: 'Selective Heavy Pallet Rack',
                    lengthM: 3.6,
                    depthM: 1.2,
                    heightM: 6.8,
                    bayWidthM: 2.7,
                    levels: [
                      {
                        levelNum: 4,
                        levelName: 'Level 4 (L4 Top Tier)',
                        beamLengthM: 2.7,
                        shelfDepthM: 1.2,
                        clearHeightM: 1.55,
                        bins: [
                          {
                            binNum: 1,
                            occupancy: 0.85,
                            capacityUnits: 50,
                            currentUnits: 42,
                            lengthCm: 45,
                            widthCm: 40,
                            heightCm: 35,
                            maxWeightKg: 50,
                            currentWeightKg: 42.5,
                            binType: 'Standard Carton Bin',
                            coordX: 10.5,
                            coordY: 4.2,
                            coordZ: 6.2,
                            outerLpn: 'TOTE-9901',
                            innerLpn: 'BAG-0041',
                            skuCode: 'SKU-FZN-PEAS-10K',
                            skuName: 'Frozen Green Peas 10kg Case',
                            lotNum: 'LOT-2026-01',
                            expiryDate: '2027-06-30',
                          },
                          {
                            binNum: 2,
                            occupancy: 0.60,
                            capacityUnits: 50,
                            currentUnits: 30,
                            lengthCm: 45,
                            widthCm: 40,
                            heightCm: 35,
                            maxWeightKg: 50,
                            currentWeightKg: 30.0,
                            binType: 'Standard Carton Bin',
                            coordX: 11.0,
                            coordY: 4.2,
                            coordZ: 6.2,
                            outerLpn: 'TOTE-9902',
                            innerLpn: 'BAG-0042',
                            skuCode: 'SKU-AMUL-BUTTER-500G',
                            skuName: 'Amul Butter 500g Pack',
                            lotNum: 'LOT-2026-02',
                            expiryDate: '2027-08-15',
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ];

    this.jsonInputText = JSON.stringify(samplePayload, null, 2);
    this.validateJsonInput();
  }

  validateJsonInput(): void {
    this.isJsonValid = false;
    this.detectedSubCount = 0;
    this.detectedBinCount = 0;

    if (!this.jsonInputText || !this.jsonInputText.trim()) {
      this.jsonValidationMessage = 'JSON schema payload is empty.';
      return;
    }

    try {
      const parsed = JSON.parse(this.jsonInputText);
      if (!Array.isArray(parsed)) {
        this.jsonValidationMessage = 'Root element must be an Array of Subinventory objects.';
        return;
      }

      this.detectedSubCount = parsed.length;
      let binCount = 0;

      for (let s = 0; s < parsed.length; s++) {
        const sub = parsed[s];
        if (!sub.code && !sub.name) {
          this.jsonValidationMessage = `Subinventory #${s + 1} is missing required 'code' or 'name' property.`;
          return;
        }

        if (sub.zones && Array.isArray(sub.zones)) {
          for (let z = 0; z < sub.zones.length; z++) {
            const zone = sub.zones[z];
            if (!zone.name) {
              this.jsonValidationMessage = `Zone #${z + 1} under Subinventory '${sub.code || s}' is missing 'name'.`;
              return;
            }

            if (zone.aisles && Array.isArray(zone.aisles)) {
              for (let a = 0; a < zone.aisles.length; a++) {
                const aisle = zone.aisles[a];
                if (aisle.racks && Array.isArray(aisle.racks)) {
                  for (let r = 0; r < aisle.racks.length; r++) {
                    const rack = aisle.racks[r];
                    const rackNumMatch = (rack.rackName || '').match(/(\d+)/);
                    if (rackNumMatch && parseInt(rackNumMatch[1], 10) > r + 1) {
                      this.jsonValidationMessage = `Sequential Validation Error: Rack '${rack.rackName}' in '${aisle.aisleName}' cannot be built before Rack #${r + 1}. Racks must be built sequentially (R1 ➔ R2 ➔ R3).`;
                      return;
                    }

                    if (rack.levels && Array.isArray(rack.levels)) {
                      for (const lvl of rack.levels) {
                        if (lvl.bins && Array.isArray(lvl.bins)) {
                          for (let b = 0; b < lvl.bins.length; b++) {
                            const binNum = Number(lvl.bins[b].binNum) || (b + 1);
                            if (binNum > b + 1) {
                              this.jsonValidationMessage = `Sequential Validation Error: Bin #${binNum} in Rack '${rack.rackName}' Level '${lvl.levelNum || lvl.levelName}' cannot be built before Bin #${b + 1}. Bins must follow sequential order.`;
                              return;
                            }
                          }
                          binCount += lvl.bins.length;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }

      this.detectedBinCount = binCount;
      this.isJsonValid = true;
      this.jsonValidationMessage = `✅ Valid Sequential Structure: ${this.detectedSubCount} Subinventories, ${this.detectedBinCount} Micro-Tracking Bin Slots verified in sequential order.`;

    } catch (err: any) {
      this.jsonValidationMessage = `Syntax Error: ${err.message}`;
    }
  }

  applyJsonStructure(): void {
    if (!this.isJsonValid) return;

    try {
      const parsed: any[] = JSON.parse(this.jsonInputText);

      this.subinventories = parsed.map((subRaw: any, sIdx: number) => {
        const subCode = subRaw.code || `SUB-${sIdx + 1}`;
        const subName = subRaw.name || `Subinventory ${subCode}`;
        const subLen = Number(subRaw.lengthM) || 60.0;
        const subWidth = Number(subRaw.widthM) || 25.0;
        const subClearH = Number(subRaw.clearHeightM) || 8.0;
        const subArea = Number((subLen * subWidth).toFixed(1));
        const subVol = Number((subArea * subClearH).toFixed(1));
        const subMaxWeight = Number(subRaw.maxWeightRatingTonnes) || 400.0;

        const zones: ZoneItem[] = (subRaw.zones || []).map((zRaw: any, zIdx: number) => {
          const zId = `json-z-${sIdx}-${zIdx}`;
          const zName = zRaw.name || `Zone ${zIdx + 1}`;
          const zLen = Number(zRaw.lengthM) || 24.0;
          const zWidth = Number(zRaw.widthM) || 12.0;
          const zHeight = Number(zRaw.heightM) || 7.5;
          const zArea = Number((zLen * zWidth).toFixed(1));
          const zVol = Number((zArea * zHeight).toFixed(1));
          const zMaxWeight = Number(zRaw.maxWeightTonnes) || 90.0;

          const aisles: AisleItem[] = (zRaw.aisles || []).map((aRaw: any, aIdx: number) => {
            const aName = aRaw.aisleName || `Aisle ${aIdx + 1}`;
            const aLen = Number(aRaw.lengthM) || 20.0;
            const aWidth = Number(aRaw.widthM) || 3.2;
            const aClearance = Number(aRaw.clearanceHeightM) || 7.2;

            const racks: RackItem[] = (aRaw.racks || []).map((rRaw: any, rIdx: number) => {
              const rName = rRaw.rackName || `R${rIdx + 1}`;
              const rLen = Number(rRaw.lengthM) || 3.6;
              const rDepth = Number(rRaw.depthM) || 1.2;
              const rHeight = Number(rRaw.heightM) || 6.8;
              const rBayWidth = Number(rRaw.bayWidthM) || 2.7;
              const rVol = Number((rLen * rDepth * rHeight).toFixed(2));
              const rMaxWeight = Number(rRaw.maxRackWeightKg) || 8000;

              const levels: RackLevel[] = (rRaw.levels || []).map((lRaw: any, lIdx: number) => {
                const lNum = Number(lRaw.levelNum) || (4 - lIdx);
                const lName = lRaw.levelName || `Level ${lNum}`;
                const bLen = Number(lRaw.beamLengthM) || 2.7;
                const sDepth = Number(lRaw.shelfDepthM) || 1.2;
                const cH = Number(lRaw.clearHeightM) || 1.55;
                const lVol = Number((bLen * sDepth * cH).toFixed(2));

                const bins: BinSlot[] = (lRaw.bins || []).map((bRaw: any, bIdx: number) => {
                  const bNum = Number(bRaw.binNum) || (bIdx + 1);
                  const cap = Number(bRaw.capacityUnits) || 50;
                  const curUnits = Number(bRaw.currentUnits) || Math.round((Number(bRaw.occupancy) || 0) * cap);
                  const occ = cap > 0 ? Number((curUnits / cap).toFixed(2)) : (Number(bRaw.occupancy) || 0);

                  const bLenCm = Number(bRaw.lengthCm) || 45;
                  const bWidthCm = Number(bRaw.widthCm) || 40;
                  const bHeightCm = Number(bRaw.heightCm) || 35;
                  const bVolM3 = Number(((bLenCm * bWidthCm * bHeightCm) / 1000000).toFixed(4));
                  const bVolL = Number((bVolM3 * 1000).toFixed(1));
                  const maxWt = Number(bRaw.maxWeightKg) || 50;
                  const curWt = Number(bRaw.currentWeightKg) || Number((occ * maxWt).toFixed(1));
                  const wtUtil = maxWt > 0 ? Number((curWt / maxWt).toFixed(2)) : 0;

                  return {
                    binId: bRaw.binId || `b-${sIdx}-${zIdx}-${aIdx}-${rIdx}-${lNum}-${bNum}`,
                    binNum: bNum,
                    occupancy: occ,
                    capacityUnits: cap,
                    currentUnits: curUnits,
                    lengthCm: bLenCm,
                    widthCm: bWidthCm,
                    heightCm: bHeightCm,
                    volumeM3: bVolM3,
                    volumeLiters: bVolL,
                    maxWeightKg: maxWt,
                    currentWeightKg: curWt,
                    weightUtilization: wtUtil,
                    binType: bRaw.binType || 'Standard Carton Bin',
                    coordX: Number(bRaw.coordX) || Number((10.5 + aIdx * 3.5 + bIdx * 0.45).toFixed(1)),
                    coordY: Number(bRaw.coordY) || Number((4.2 + rIdx * 2.0).toFixed(1)),
                    coordZ: Number(bRaw.coordZ) || Number((1.2 + (lNum - 1) * 1.5).toFixed(1)),
                    outerLpn: bRaw.outerLpn || '',
                    innerLpn: bRaw.innerLpn || '',
                    skuCode: bRaw.skuCode || '',
                    skuName: bRaw.skuName || '',
                    lotNum: bRaw.lotNum || '',
                    expiryDate: bRaw.expiryDate || '',
                    fefoStatus: bRaw.fefoStatus || 'Optimal',
                  };
                });

                return {
                  levelNum: lNum,
                  levelName: lName,
                  beamLengthM: bLen,
                  shelfDepthM: sDepth,
                  clearHeightM: cH,
                  totalVolumeM3: lVol,
                  maxLevelWeightKg: 2000,
                  currentLevelWeightKg: Number(bins.reduce((sum, b) => sum + b.currentWeightKg, 0).toFixed(1)),
                  bins,
                };
              });

              return {
                rackId: `json-r-${sIdx}-${zIdx}-${aIdx}-${rIdx}`,
                rackNum: rIdx + 1,
                rackName: rName,
                rackType: rRaw.rackType || 'Selective Heavy Pallet Rack',
                lengthM: rLen,
                depthM: rDepth,
                heightM: rHeight,
                bayWidthM: rBayWidth,
                totalVolumeM3: rVol,
                maxRackWeightKg: rMaxWeight,
                currentRackWeightKg: Number(levels.reduce((sum, l) => sum + l.currentLevelWeightKg, 0).toFixed(1)),
                avgOccupancy: levels.length > 0 ? Number((levels.reduce((sum, l) => sum + (l.bins.reduce((bsum, b) => bsum + b.occupancy, 0) / (l.bins.length || 1)), 0) / levels.length).toFixed(2)) : 0,
                levels,
              };
            });

            return {
              aisleId: `json-a-${sIdx}-${zIdx}-${aIdx}`,
              aisleName: aName,
              lengthM: aLen,
              widthM: aWidth,
              clearanceHeightM: aClearance,
              forkliftClearanceM: Number(aRaw.forkliftClearanceM) || 3.2,
              surfaceAreaM2: Number((aLen * aWidth).toFixed(1)),
              maxFloorLoadKg: Number(aRaw.maxFloorLoadKg) || 25000,
              currentFloorLoadKg: Number(racks.reduce((sum, r) => sum + r.currentRackWeightKg, 0).toFixed(1)),
              racks,
            };
          });

          return {
            id: zId,
            name: zName,
            zoneType: zRaw.zoneType || 'Chilled Zone (+2°C to +8°C)',
            tempRange: zRaw.tempRange || '+2°C to +8°C',
            lengthM: zLen,
            widthM: zWidth,
            heightM: zHeight,
            floorAreaM2: zArea,
            cubicVolumeM3: zVol,
            maxWeightTonnes: zMaxWeight,
            currentWeightTonnes: Number((aisles.reduce((sum, a) => sum + a.currentFloorLoadKg, 0) / 1000).toFixed(1)),
            capacity: Number(zRaw.capacity) || 4,
            totalPalletPositions: Number(zRaw.totalPalletPositions) || 240,
            occupiedPalletPositions: Number(zRaw.occupiedPalletPositions) || 140,
            stagingBufferCapacity: 18,
            coolingLoadKw: 42,
            occupancy: Number(zRaw.occupancy) || 0,
            aisles,
          };
        });

        return {
          id: `json-sub-${sIdx}`,
          code: subCode,
          name: subName,
          type: subRaw.type || 'Storage',
          lengthM: subLen,
          widthM: subWidth,
          clearHeightM: subClearH,
          totalAreaM2: subArea,
          totalVolumeM3: subVol,
          maxWeightRatingTonnes: subMaxWeight,
          currentStoredWeightTonnes: Number((zones.reduce((sum, z) => sum + z.currentWeightTonnes, 0)).toFixed(1)),
          totalPalletPositions: zones.reduce((sum, z) => sum + z.totalPalletPositions, 0) || 720,
          occupiedPallets: zones.reduce((sum, z) => sum + z.occupiedPalletPositions, 0) || 480,
          zones,
        };
      });

      this.recalculateAllOccupancies();
      this.showJsonModal = false;
      this.resetToSubinventories();
    } catch (e: any) {
      alert(`Failed to parse and apply JSON structure: ${e.message}`);
    }
  }

  onJsonInputChange(): void {
    this.validateJsonInput();
  }

  processJsonStructureImport(): void {
    this.applyJsonStructure();
  }

  handleJsonFileUpload(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        this.jsonInputText = e.target?.result as string;
        this.validateJsonInput();
      };
      reader.readAsText(file);
    }
  }

  get editBinCalculatedVolumeM3(): number {
    return Number(((this.editBinLengthCm * this.editBinWidthCm * this.editBinHeightCm) / 1000000).toFixed(4));
  }

  get editBinCalculatedVolumeLiters(): number {
    return Number((this.editBinCalculatedVolumeM3 * 1000).toFixed(1));
  }

  get editZoneCalculatedFloorAreaM2(): number {
    return Number((this.editZoneLengthM * this.editZoneWidthM).toFixed(1));
  }

  get editZoneCalculatedVolumeM3(): number {
    return Number((this.editZoneCalculatedFloorAreaM2 * this.editZoneHeightM).toFixed(1));
  }
}

