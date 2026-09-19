import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SiteName } from '../../core/models/wms.types';

export interface BinSlot {
  binId: string;
  binNum: number;
  occupancy: number; // 0.0 to 1.0
  capacityUnits: number;
  currentUnits: number;
  outerLpn?: string;
  innerLpn?: string;
  skuCode?: string;
  skuName?: string;
  lotNum?: string;
  expiryDate?: string;
}

export interface RackLevel {
  levelNum: number; // 1 to 4
  levelName: string;
  bins: BinSlot[];
}

export interface RackItem {
  rackId: string;
  rackNum: number;
  rackName: string;
  avgOccupancy: number;
  levels: RackLevel[];
}

export interface AisleItem {
  aisleId: string;
  aisleName: string;
  racks: RackItem[];
}

export interface ZoneItem {
  id: string;
  name: string;
  capacity: number; // relative capacity weight
  occupancy: number; // 0.0 to 1.0
  aisles: AisleItem[];
}

export interface SubinventoryItem {
  id: string;
  code: string;
  name: string;
  zones: ZoneItem[];
}

@Component({
  selector: 'app-heatmap-analytics',
  standalone: false,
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

  // Edit Zone Structure Modal State
  showEditZoneModal = false;
  editingZoneObj: ZoneItem | null = null;
  editZoneName = '';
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

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => (this.currentSite = s));
    
    this.wmsService.currentUser$.subscribe((usr) => {
      if (usr) {
        this.currentUserProfile = usr;
        if (usr.role && (usr.role.toLowerCase().includes('facility') || usr.role.toLowerCase().includes('warehouse admin')) && usr.warehouseId && usr.warehouseId !== 'ALL') {
          this.selectedWarehouseId = usr.warehouseId;
          this.isFacilityAdminLocked = true;
        }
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
      const targetOrg = rawOrgs.find((o: any) => String(o.id) === String(this.selectedWarehouseId) || String(o.code) === String(this.selectedWarehouseId));
      const targetOrgId = targetOrg ? targetOrg.id : this.selectedWarehouseId;
      const targetOrgCode = targetOrg ? targetOrg.code : this.selectedWarehouseId;

      filteredSubs = rawSubs.filter((s: any) => 
        String(s.organizationId || s.companyId || s.organization || s.warehouseId) === String(targetOrgId) ||
        String(s.organizationId || s.companyId || s.organization || s.warehouseId) === String(targetOrgCode)
      );
    }

    if (filteredSubs.length === 0) {
      this.subinventories = [];
      return;
    }

    // Map subinventories into SubinventoryItem array
    this.subinventories = filteredSubs.map((rawSub: any) => {
      const subCode = String(rawSub.code || rawSub.id).trim();
      const subId = String(rawSub.id || subCode);
      const subName = rawSub.description || rawSub.name || `Subinventory ${subCode}`;

      // Find matching zones for this subinventory
      const subZones = rawZones.filter((z: any) => {
        const zSub = String(z.subinventoryId || z.subinventoryCode || z.subCode || z.subinventory || '').trim();
        return zSub.toLowerCase() === subCode.toLowerCase() || zSub.toLowerCase() === subId.toLowerCase();
      });

      const zoneItems: ZoneItem[] = subZones.map((rawZ: any, zIdx: number) => {
        const zId = String(rawZ.id || `z-${subCode}-${zIdx + 1}`);
        const zCode = String(rawZ.zoneCode || rawZ.name || `ZONE-${zIdx + 1}`).trim();
        const zName = rawZ.description ? `${zCode} - ${rawZ.description}` : `${zCode} (${rawZ.storageLine || 'LINE-01'})`;

        // Find aisle-racks for this zone
        const zoneAislesRaw = rawAisles.filter((ar: any) => {
          const arZone = String(ar.zoneStorageLineId || ar.zoneCode || ar.zone || '').trim();
          return arZone.toLowerCase() === zId.toLowerCase() || arZone.toLowerCase() === zCode.toLowerCase();
        });

        // Group aisles
        const aisleMap: Record<string, AisleItem> = {};
        zoneAislesRaw.forEach((ar: any) => {
          const aisleCode = ar.aisleCode || 'Aisle 1';
          if (!aisleMap[aisleCode]) {
            aisleMap[aisleCode] = {
              aisleId: `${zId}-${aisleCode}`,
              aisleName: aisleCode,
              racks: [],
            };
          }

          // Rack item
          const rackCode = ar.rackCode || `R1`;
          const rackId = String(ar.id || `${zId}-${aisleCode}-${rackCode}`);

          // Find layers for this rack
          const rackLayersRaw = rawLayers.filter((l: any) => String(l.aisleRackId || l.rackCode || l.rack) === rackId || String(l.aisleRackId || l.rackCode || l.rack) === rackCode);

          const levels: RackLevel[] = rackLayersRaw.map((rl: any, lIdx: number) => {
            const levelNum = 4 - lIdx;
            const levelName = rl.layerCode || `Level ${levelNum}`;

            // Find locators for this layer
            const locatorsRaw = rawLocators.filter((loc: any) => String(loc.rackLayerId || loc.layerCode) === rl.id || String(loc.rackLayerId || loc.layerCode) === levelName);

            const bins: BinSlot[] = locatorsRaw.map((loc: any, bIdx: number) => {
              const capUnits = Number(loc.capacityUnits) || 50;
              const matchingHiers = rawHierarchies.filter((h: any) => String(h.locatorCode || h.locator) === loc.code || String(h.id) === loc.id);
              const hier = matchingHiers.length > 0 ? matchingHiers[0] : null;

              const occ = hier && (hier.status === 'Occupied' || hier.itemSku) ? 0.85 : 0.0;
              const currentUnits = Math.round(occ * capUnits);

              return {
                binId: String(loc.id || `${rackId}-L${levelNum}-B${bIdx + 1}`),
                binNum: bIdx + 1,
                occupancy: occ,
                capacityUnits: capUnits,
                currentUnits: currentUnits,
                outerLpn: hier?.outerLpn || '',
                innerLpn: hier?.innerLpn || '',
                skuCode: hier?.itemSku || '',
                skuName: hier?.itemSku ? `Item ${hier.itemSku}` : '',
                lotNum: hier?.serialNumber || '',
                expiryDate: '2027-12-31',
              };
            });

            return { levelNum, levelName, bins };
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

          aisleMap[aisleCode].racks.push({
            rackId,
            rackNum: aisleMap[aisleCode].racks.length + 1,
            rackName: rackCode,
            avgOccupancy: avgOcc,
            levels,
          });
        });

        const aislesList = Object.values(aisleMap);

        return {
          id: zId,
          name: zName,
          capacity: 4,
          occupancy: 0,
          aisles: aislesList,
        };
      });

      return {
        id: subId,
        code: subCode,
        name: subName,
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

    if (totalBins === 0) return 0; // Strictly 0% if no racks or bins exist
    return Number((totalOccSum / totalBins).toFixed(2));
  }

  private recalculateAllOccupancies(): void {
    this.subinventories.forEach((sub) => {
      sub.zones.forEach((zone) => {
        zone.occupancy = this.calculateZoneOccupancy(zone);
      });
    });
  }

  // Seed detailed Aisles, Racks, Levels & Bins for all default zones
  private generateHierarchicalData(): void {
    const sampleSkus = [
      { code: 'SKU-FZN-PEAS-10K', name: 'Frozen Green Peas 10kg Case' },
      { code: 'SKU-AMUL-BUTTER-500G', name: 'Amul Pasteurised Butter 500g Pack' },
      { code: 'SKU-PHARMA-VAX-5ML', name: 'Covaxin Refrigerated Vaccine Vials 5ml' },
      { code: 'SKU-INSULIN-PEN-100U', name: 'Insulin Injectable Pen 100U' },
      { code: 'SKU-CHILL-CHEESE-2KG', name: 'Cheddar Cheese Block 2kg' },
      { code: 'SKU-BLOOD-PLASMA-BAG', name: 'Fresh Frozen Plasma Unit 300ml' },
    ];

    this.subinventories.forEach((sub) => {
      sub.zones.forEach((zone) => {
        zone.aisles = [];
        const numAisles = 3;
        const numRacks = 5;

        for (let a = 1; a <= numAisles; a++) {
          const aisle: AisleItem = {
            aisleId: `${zone.id}-a${a}`,
            aisleName: `Aisle ${a}`,
            racks: [],
          };

          for (let r = 1; r <= numRacks; r++) {
            const levels: RackLevel[] = [];
            let rackTotalOcc = 0;

            for (let l = 4; l >= 1; l--) {
              const bins: BinSlot[] = [];
              for (let b = 1; b <= 8; b++) {
                const baseOcc = zone.occupancy;
                const occ = Math.min(Math.max(Number((baseOcc + (Math.random() * 0.3 - 0.15)).toFixed(2)), 0.05), 0.98);
                const sku = sampleSkus[(a + r + l + b) % sampleSkus.length];
                const units = Math.round(occ * 50);

                bins.push({
                  binId: `${zone.id}-A${a}-R${r}-L${l}-B${b}`,
                  binNum: b,
                  occupancy: occ,
                  capacityUnits: 50,
                  currentUnits: units,
                  outerLpn: `TOTE-88${a}${r}${b}`,
                  innerLpn: `BAG-00${l}${b}`,
                  skuCode: sku.code,
                  skuName: sku.name,
                  lotNum: `LOT-2026-0${(b % 4) + 1}`,
                  expiryDate: `2027-0${(b % 8) + 1}-15`,
                });
              }

              const levelAvg = bins.reduce((acc, bin) => acc + bin.occupancy, 0) / bins.length;
              rackTotalOcc += levelAvg;

              levels.push({
                levelNum: l,
                levelName: `Level ${l} (L${l})`,
                bins,
              });
            }

            const rackAvgOcc = Number((rackTotalOcc / levels.length).toFixed(2));
            aisle.racks.push({
              rackId: `${zone.id}-a${a}-r${r}`,
              rackNum: r,
              rackName: `R${r}`,
              avgOccupancy: rackAvgOcc,
              levels,
            });
          }

          zone.aisles.push(aisle);
        }
      });
    });
  }

  // Color Gradient Palette matching prompt rules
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

    if (this.selectedBin.capacityUnits > 0) {
      this.selectedBin.occupancy = Number((this.selectedBin.currentUnits / this.selectedBin.capacityUnits).toFixed(2));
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
    this.editZoneCapacity = zone.capacity;
    this.editNumAisles = zone.aisles.length > 0 ? zone.aisles.length : 2;
    this.editNumRacks = zone.aisles[0]?.racks?.length || 4;
    this.editNumLevels = zone.aisles[0]?.racks?.[0]?.levels?.length || 4;
    this.showEditZoneModal = true;
  }

  saveEditedZone(): void {
    if (!this.editingZoneObj) return;
    this.editingZoneObj.name = this.editZoneName;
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
      const aisle: AisleItem = {
        aisleId: `${zone.id}-a${a}`,
        aisleName: `Aisle ${a}`,
        racks: [],
      };

      for (let r = 1; r <= numRacks; r++) {
        const levels: RackLevel[] = [];
        let rackTotalOcc = 0;

        for (let l = numLevels; l >= 1; l--) {
          const bins: BinSlot[] = [];
          for (let b = 1; b <= 6; b++) {
            const occ = Number((0.25 + Math.random() * 0.65).toFixed(2));
            const sku = sampleSkus[(a + r + l + b) % sampleSkus.length];
            const units = Math.round(occ * 50);

            bins.push({
              binId: `${zone.id}-A${a}-R${r}-L${l}-B${b}`,
              binNum: b,
              occupancy: occ,
              capacityUnits: 50,
              currentUnits: units,
              outerLpn: `TOTE-77${a}${r}${b}`,
              innerLpn: `BAG-00${l}${b}`,
              skuCode: sku.code,
              skuName: sku.name,
              lotNum: `LOT-2026-0${(b % 4) + 1}`,
              expiryDate: `2027-11-20`,
            });
          }

          const levelAvg = bins.reduce((acc, bin) => acc + bin.occupancy, 0) / bins.length;
          rackTotalOcc += levelAvg;

          levels.push({ levelNum: l, levelName: `Level ${l} (L${l})`, bins });
        }

        const rackAvgOcc = Number((rackTotalOcc / levels.length).toFixed(2));
        aisle.racks.push({
          rackId: `${zone.id}-a${a}-r${r}`,
          rackNum: r,
          rackName: `R${r}`,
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
        zones: [
          {
            name: 'Frozen Zone B (-22°C)',
            capacity: 4,
            occupancy: 0.72,
            aisles: [
              {
                aisleName: 'Aisle 1',
                racks: [
                  {
                    rackName: 'R1',
                    levels: [
                      {
                        levelNum: 4,
                        levelName: 'Level 4 (L4 Top Tier)',
                        bins: [
                          {
                            binNum: 1,
                            occupancy: 0.85,
                            capacityUnits: 50,
                            currentUnits: 42,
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
                            outerLpn: 'TOTE-9902',
                            innerLpn: 'BAG-0042',
                            skuCode: 'SKU-AMUL-BUTTER-500G',
                            skuName: 'Amul Pasteurised Butter 500g',
                            lotNum: 'LOT-2026-02',
                            expiryDate: '2027-08-15',
                          },
                        ],
                      },
                      {
                        levelNum: 3,
                        levelName: 'Level 3 (L3 Mid Tier)',
                        bins: [
                          {
                            binNum: 1,
                            occupancy: 0.94,
                            capacityUnits: 50,
                            currentUnits: 47,
                            outerLpn: 'TOTE-9903',
                            innerLpn: 'BAG-0043',
                            skuCode: 'SKU-PHARMA-VAX-5ML',
                            skuName: 'Refrigerated Vaccine Vials 5ml',
                            lotNum: 'LOT-2026-03',
                            expiryDate: '2028-01-20',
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
    this.onJsonInputChange();
  }

  onJsonInputChange(): void {
    if (!this.jsonInputText.trim()) {
      this.isJsonValid = false;
      this.jsonValidationMessage = 'JSON payload cannot be empty.';
      this.detectedSubCount = 0;
      this.detectedBinCount = 0;
      return;
    }

    try {
      const parsed = JSON.parse(this.jsonInputText);
      const items = Array.isArray(parsed) ? parsed : [parsed];

      let subCount = items.length;
      let binCount = 0;

      items.forEach((sub: any) => {
        if (sub.zones && Array.isArray(sub.zones)) {
          sub.zones.forEach((z: any) => {
            if (z.aisles && Array.isArray(z.aisles)) {
              z.aisles.forEach((a: any) => {
                if (a.racks && Array.isArray(a.racks)) {
                  a.racks.forEach((r: any) => {
                    if (r.levels && Array.isArray(r.levels)) {
                      r.levels.forEach((l: any) => {
                        if (l.bins && Array.isArray(l.bins)) {
                          binCount += l.bins.length;
                        }
                      });
                    }
                  });
                }
              });
            }
          });
        }
      });

      this.isJsonValid = true;
      this.jsonValidationMessage = 'Valid JSON Structure!';
      this.detectedSubCount = subCount;
      this.detectedBinCount = binCount;
    } catch (err: any) {
      this.isJsonValid = false;
      this.jsonValidationMessage = `Syntax Error: ${err.message}`;
      this.detectedSubCount = 0;
      this.detectedBinCount = 0;
    }
  }

  handleJsonFileUpload(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.jsonInputText = e.target.result;
      this.onJsonInputChange();
    };
    reader.readAsText(file);
  }

  processJsonStructureImport(): void {
    if (!this.isJsonValid || !this.jsonInputText.trim()) {
      alert('Please correct the JSON payload syntax errors before proceeding.');
      return;
    }

    try {
      const parsed = JSON.parse(this.jsonInputText);
      const rawList = Array.isArray(parsed) ? parsed : [parsed];

      const newSubs: SubinventoryItem[] = rawList.map((rawSub: any, sIdx: number) => {
        const subCode = String(rawSub.code || rawSub.SubinventoryCode || `sub-json-${Date.now()}-${sIdx}`).trim();
        const subName = String(rawSub.name || rawSub.SubinventoryName || subCode);

        const zones: ZoneItem[] = (rawSub.zones || []).map((rawZone: any, zIdx: number) => {
          const zoneName = String(rawZone.name || rawZone.ZoneName || `Zone ${zIdx + 1}`);
          const zoneCap = Number(rawZone.capacity || rawZone.ZoneCapacity || 4);

          const aisles: AisleItem[] = (rawZone.aisles || []).map((rawAisle: any, aIdx: number) => {
            const aisleName = String(rawAisle.aisleName || rawAisle.AisleName || `Aisle ${aIdx + 1}`);
            const aisleId = `${subCode}-z${zIdx + 1}-a${aIdx + 1}`;

            const racks: RackItem[] = (rawAisle.racks || []).map((rawRack: any, rIdx: number) => {
              const rackName = String(rawRack.rackName || rawRack.RackName || `R${rIdx + 1}`);
              const rackId = `${aisleId}-r${rIdx + 1}`;

              const levels: RackLevel[] = (rawRack.levels || []).map((rawLvl: any, lIdx: number) => {
                const levelNum = Number(rawLvl.levelNum || rawLvl.LevelNum || (4 - lIdx));
                const levelName = String(rawLvl.levelName || rawLvl.LevelName || `Level ${levelNum} (L${levelNum})`);

                const bins: BinSlot[] = (rawLvl.bins || []).map((rawBin: any, bIdx: number) => {
                  const binNum = Number(rawBin.binNum || rawBin.BinNum || (bIdx + 1));
                  const capUnits = Number(rawBin.capacityUnits || rawBin.CapacityUnits || 50);
                  const currUnits = Number(rawBin.currentUnits || rawBin.CurrentUnits || 35);
                  const occ = rawBin.occupancy !== undefined ? Number(rawBin.occupancy) : (capUnits > 0 ? Number((currUnits / capUnits).toFixed(2)) : 0.6);

                  return {
                    binId: rawBin.binId || `${rackId}-L${levelNum}-B${binNum}`,
                    binNum: binNum,
                    occupancy: occ,
                    capacityUnits: capUnits,
                    currentUnits: currUnits,
                    outerLpn: rawBin.outerLpn || `TOTE-${Math.floor(1000 + Math.random() * 9000)}`,
                    innerLpn: rawBin.innerLpn || `BAG-${Math.floor(100 + Math.random() * 900)}`,
                    skuCode: rawBin.skuCode || 'SKU-JSON-IMPORT',
                    skuName: rawBin.skuName || 'Imported Inventory Unit',
                    lotNum: rawBin.lotNum || 'LOT-2026-JSON',
                    expiryDate: rawBin.expiryDate || '2028-12-31',
                  };
                });

                return { levelNum, levelName, bins };
              });

              let rOccSum = 0;
              let bCount = 0;
              levels.forEach((lvl) => {
                lvl.bins.forEach((b) => {
                  rOccSum += b.occupancy;
                  bCount++;
                });
              });
              const avgOcc = bCount > 0 ? Number((rOccSum / bCount).toFixed(2)) : 0.5;

              return {
                rackId,
                rackNum: rIdx + 1,
                rackName,
                avgOccupancy: avgOcc,
                levels,
              };
            });

            return { aisleId, aisleName, racks };
          });

          let zOccSum = 0;
          let rCount = 0;
          aisles.forEach((a) => {
            a.racks.forEach((r) => {
              zOccSum += r.avgOccupancy;
              rCount++;
            });
          });
          const zoneAvgOcc = rCount > 0 ? Number((zOccSum / rCount).toFixed(2)) : 0;

          return {
            id: `z-${subCode}-${zIdx + 1}`,
            name: zoneName,
            capacity: zoneCap,
            occupancy: zoneAvgOcc,
            aisles,
          };
        });

        return {
          id: `sub-${subCode}`,
          code: subCode,
          name: subName,
          zones,
        };
      });

      // Prepend newly imported subinventories
      newSubs.forEach((sub) => this.subinventories.unshift(sub));

      this.showJsonModal = false;
      alert(`🎉 Successfully parsed & built 7-Level Warehouse Location Hierarchy!\nCreated ${newSubs.length} Subinventory structures with ${this.detectedBinCount} Bin Slots.`);
    } catch (err: any) {
      alert(`Error processing JSON payload: ${err.message}`);
    }
  }
}
