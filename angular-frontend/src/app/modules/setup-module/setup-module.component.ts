import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';

export interface SetupCategory {
  key: string;
  title: string;
  icon: string;
  screens: { id: string; name: string }[];
}

@Component({
  selector: 'app-setup-module',
  standalone: false,
  templateUrl: './setup-module.component.html',
  styleUrl: './setup-module.component.css',
})
export class SetupModuleComponent implements OnInit {
  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.masterSetupRecords$.subscribe((recs) => {
      if (recs && Object.keys(recs).length > 0) {
        this.records = { ...this.records, ...recs };
      }
    });
  }

  activeCategoryKey = 'warehouse';
  activeScreenId = 'organizations';

  searchQuery = '';
  showCreateModal = false;
  editingRecord: any = null;
  newRecord: any = {};

  fieldOptions: Record<string, string[]> = {
    organization: ['CFS-BHIWANDI', 'CFS-NOIDA', 'CFS-MUMBAI-MAIN', 'CFS-DELHI-SOUTH'],
    subinventory: ['HIGH_BAY', 'COLD_ZONE', 'MICRO_PICK', 'CHILL-01', 'FRZ-01'],
    zonestorageline: ['LINE-01 (ZONE-A)', 'LINE-02 (ZONE-B)', 'LINE-03 (COLD-LINE)', 'SL1 (PICK-LINE-1)'],
    aislerack: ['AISLE-01 / RACK-02', 'AISLE-02 / RACK-01', 'AISLE-03 / RACK-05', 'AISLE-04 / RACK-08'],
    racklevellayer: ['LAYER-01 (GROUND)', 'LAYER-02 (CHILL-SHELF)', 'LAYER-03 (MULTI-LEVEL)', 'LAYER-05 (HIGH-RACK)'],
    status: ['Active', 'Draft', 'Inactive', 'Closed'],
    wmsenabled: ['Yes', 'No'],
    wms: ['Yes', 'No'],
    timezone: ['IST (UTC+5:30)', 'UTC', 'EST', 'PST'],
    type: [
      'Distribution Center',
      'Manufacturing Warehouse',
      'Finished Goods Warehouse',
      'Cold Storage',
      'Frozen Warehouse',
      '3PL Warehouse',
      'Cross-Dock Facility',
      'Quarantine Warehouse',
      'Virtual Warehouse',
      'Storage',
      'Receiving',
      'Staging',
    ],
    companyid: ['COMP-1000', 'COMP-2000', 'COMP-GLOBAL'],
    businessunitid: ['BU-100', 'BU-200', 'BU-LOGISTICS'],
    parentwarehouseid: ['None', 'WH-MAIN-01', 'WH-HUB-NORTH'],
    warehousegroupid: ['GRP-WEST-01', 'GRP-NORTH-01', 'GRP-SOUTH-01'],
    locatorcontrol: ['Prespecified', 'Dynamic Entry', 'None'],
    locatorcontrolled: ['Yes', 'No'],
    direction: ['Inbound', 'Outbound', 'Both'],
    tempzone: ['Ambient (+15°C to +25°C)', 'Chilled (+2°C to +8°C)', 'Freezer (-18°C to -25°C)', 'Deep Freeze (-30°C)'],
    uom: [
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
    ],
    shift: ['Day', 'Night', 'Rotating'],
    mandatory: ['Yes', 'No'],
    enabled: ['Yes', 'No'],
    lotcontrolled: ['Yes', 'No'],
    allowpick: ['Yes', 'No'],
    allowship: ['Yes', 'No'],
    docsetprinting: ['Yes', 'No'],
    coldchainsealrequired: ['Yes', 'No'],
  };

  // Segment fields for Multi-Segment Location Hierarchy (Aisle.Bay.SL.Rack.Layer.Bin)
  segmentAisle = '01';
  segmentBay = '02';
  segmentStorageLine = 'SL1';
  segmentRack = 'R02';
  segmentLayer = 'L03';
  segmentBin = 'b';

  // 3D Spatial Coordinates
  coordX = '10.5';
  coordY = '4.2';
  coordZ = '1.8';

  domainCategories: SetupCategory[] = [
    {
      key: 'warehouse',
      title: 'Warehouse Setup',
      icon: 'building-2',
      screens: [
        { id: 'organizations', name: 'Organization & Org Parameters' },
        { id: 'subinventories', name: 'Subinventories / Sublocations' },
        { id: 'zones', name: 'Zones & Storage Lines (SL)' },
        { id: 'aisleRacks', name: 'Aisles & Racks' },
        { id: 'rackLayers', name: 'Rack Levels & Layers' },
        { id: 'locators', name: 'Stock Locators / Bin Slots' },
        { id: 'dockStaging', name: 'Dock ↔ Staging Lane' },
        { id: 'locationHierarchy', name: 'Location Hierarchy & Micro-Tracking' },
      ],
    },
    {
      key: 'material',
      title: 'Material Setup',
      icon: 'boxes',
      screens: [
        { id: 'masterItems', name: 'Master Items' },
        { id: 'materialStatus', name: 'Material Status' },
        { id: 'valueSets', name: 'Value Sets & Values' },
        { id: 'flexSegments', name: 'Flexfield Segments' },
        { id: 'flexContext', name: 'Flexfield Context' },
        { id: 'categories', name: 'Categories' },
        { id: 'categorySets', name: 'Category Sets' },
        { id: 'containerItem', name: 'Container-Item Rel.' },
      ],
    },
    {
      key: 'task',
      title: 'Task Management',
      icon: 'users',
      screens: [
        { id: 'resources', name: 'Resources' },
        { id: 'standardOperations', name: 'Standard Operations' },
        { id: 'departments', name: 'Departments' },
      ],
    },
    {
      key: 'labeling',
      title: 'Compliance Labeling',
      icon: 'file-text',
      screens: [
        { id: 'labelFormats', name: 'Define Label Formats' },
        { id: 'labelAssignment', name: 'Assign Labels to Flows' },
      ],
    },
    {
      key: 'rules',
      title: 'WMS Rules Engine',
      icon: 'sliders',
      screens: [
        { id: 'strategySearchOrder', name: 'Strategy Search Order' },
        { id: 'wmsStrategies', name: 'WMS Strategies' },
        { id: 'strategyAssignment', name: 'Strategy Assignment' },
        { id: 'wmsRules', name: 'WMS Rules' },
      ],
    },
    {
      key: 'inbound',
      title: 'Inbound Setup',
      icon: 'truck',
      screens: [{ id: 'receivingOptions', name: 'Receiving Options' }],
    },
    {
      key: 'outbound',
      title: 'Outbound Setup',
      icon: 'layers',
      screens: [
        { id: 'releaseRules', name: 'Release Rules' },
        { id: 'shippingParameters', name: 'Shipping Parameters' },
      ],
    },
  ];

  records: Record<string, any[]> = {
    organizations: [
      { id: '1', code: 'CFS-BHIWANDI', name: 'CFS Bhiwandi Cold Hub', shortName: 'BHIWANDI', type: 'Cold Storage', description: 'Primary cold chain distribution center', address: 'Bhiwandi-Kalyan Expressway, MH', timezone: 'IST (UTC+5:30)', defaultCostGroup: 'COLD-STD', lpnPrefix: 'LPN-BHW', locatorControl: 'Prespecified', wmsEnabled: 'Yes', companyId: 'COMP-1000', businessUnitId: 'BU-100', parentWarehouseId: 'WH-MAIN-01', warehouseGroupId: 'GRP-WEST-01', status: 'Active' },
      { id: '2', code: 'CFS-NOIDA', name: 'Noida Sec-15 Cold Facility', shortName: 'NOIDA', type: 'Cold Storage', description: 'Secondary cold chain facility', address: 'Sector 15, Noida, UP', timezone: 'IST (UTC+5:30)', defaultCostGroup: 'COLD-NOIDA', lpnPrefix: 'LPN-NOD', locatorControl: 'Prespecified', wmsEnabled: 'Yes', companyId: 'COMP-1000', businessUnitId: 'BU-100', parentWarehouseId: 'WH-MAIN-01', warehouseGroupId: 'GRP-NORTH-01', status: 'Active' },
    ],
    subinventories: [
      { id: '1', code: 'MICRO_PICK', description: 'Micro Picking Zone', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', status: 'Active' },
      { id: '2', code: 'HIGH_BAY', description: 'High-Bay Racking Zone', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', status: 'Active' },
      { id: '3', code: 'COLD_ZONE', description: 'Chilled Storage (+2 to +8°C)', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', status: 'Active' },
      { id: '4', code: 'FRZ-01', description: 'Freezer Zone (-18°C)', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', status: 'Active' },
      { id: '5', code: 'RCV-DOCK', description: 'Receiving Dock', type: 'Receiving', defaultCostGroup: 'COLD-STD', locatorControlled: 'No', status: 'Active' },
    ],
    zones: [
      { id: '1', zoneCode: 'ZONE-A', storageLine: 'LINE-01', description: 'Fast Pick Conveyor Line A', status: 'Active' },
      { id: '2', zoneCode: 'ZONE-B', storageLine: 'LINE-02', description: 'Bulk Storage Line B', status: 'Active' },
      { id: '3', zoneCode: 'COLD-ZONE', storageLine: 'LINE-03', description: 'Cold Chain Refrigerated Line 3', status: 'Active' },
      { id: '4', zoneCode: 'MICRO_ZONE', storageLine: 'SL1', description: 'Micro-Item Carousel Line 1', status: 'Active' },
    ],
    aisleRacks: [
      { id: '1', aisleCode: 'AISLE-01', rackCode: 'RACK-02', maxWeightKg: '5000 kg', status: 'Active' },
      { id: '2', aisleCode: 'AISLE-02', rackCode: 'RACK-01', maxWeightKg: '4000 kg', status: 'Active' },
      { id: '3', aisleCode: 'AISLE-03', rackCode: 'RACK-05', maxWeightKg: '8000 kg', status: 'Active' },
      { id: '4', aisleCode: 'AISLE-04', rackCode: 'RACK-08', maxWeightKg: '6000 kg', status: 'Active' },
    ],
    rackLayers: [
      { id: '1', layerCode: 'LAYER-01', type: 'Ground Pallet Tier', heightMeters: '1.2m', status: 'Active' },
      { id: '2', layerCode: 'LAYER-02', type: 'Chill Shelf Tier', heightMeters: '2.1m', status: 'Active' },
      { id: '3', layerCode: 'LAYER-03', type: 'Multi-Level Bin Tier', heightMeters: '1.8m', status: 'Active' },
      { id: '4', layerCode: 'LAYER-05', type: 'High-Rack Tier', heightMeters: '6.5m', status: 'Active' },
    ],
    locators: [
      { id: '1', code: 'BIN-CHAMBER-01-A01', subinventory: 'CHILL-01', capacityUnits: 2, status: 'Active' },
      { id: '2', code: 'BIN-CHAMBER-01-A02', subinventory: 'CHILL-01', capacityUnits: 2, status: 'Active' },
      { id: '3', code: 'BIN-FREEZER-02-B01', subinventory: 'FRZ-01', capacityUnits: 1, status: 'Active' },
    ],
    locationHierarchy: [
      {
        id: '1',
        organization: 'CFS-BHIWANDI',
        subinventory: 'MICRO_PICK',
        zoneStorageLine: 'LINE-01 (ZONE-A)',
        aisleRack: 'AISLE-01 / RACK-02',
        rackLevelLayer: 'LAYER-03 (MULTI-LEVEL)',
        locatorCode: '01.02.SL1.R02.L03.b',
        coordXYZ: 'X: 10.5m, Y: 4.2m, Z: 1.8m',
        outerLpn: 'TOTE-9901',
        innerLpn: 'BAG-0042',
        itemSku: 'VIAL-101 (Vaccine 5ml)',
        serialNumber: 'SN-88219',
        status: 'Active',
      },
      {
        id: '2',
        organization: 'CFS-BHIWANDI',
        subinventory: 'HIGH_BAY',
        zoneStorageLine: 'LINE-02 (ZONE-B)',
        aisleRack: 'AISLE-03 / RACK-05',
        rackLevelLayer: 'LAYER-05 (HIGH-RACK)',
        locatorCode: '03.04.SL2.R05.L05.a',
        coordXYZ: 'X: 22.0m, Y: 14.5m, Z: 6.5m',
        outerLpn: 'TOTE-8812',
        innerLpn: 'BAG-0099',
        itemSku: 'AMP-502 (Ampoule 2ml)',
        serialNumber: 'SN-99012',
        status: 'Active',
      },
      {
        id: '3',
        organization: 'CFS-NOIDA',
        subinventory: 'COLD_ZONE',
        zoneStorageLine: 'LINE-01 (COLD-LINE)',
        aisleRack: 'AISLE-02 / RACK-01',
        rackLevelLayer: 'LAYER-02 (CHILL-SHELF)',
        locatorCode: '02.01.SL1.R01.L02.c',
        coordXYZ: 'X: 8.4m, Y: 6.0m, Z: 2.1m',
        outerLpn: 'TOTE-7704',
        innerLpn: 'BAG-0210',
        itemSku: 'REAG-108 (Diagnostic Kit)',
        serialNumber: 'SN-77401',
        status: 'Active',
      },
    ],
    dockStaging: [
      { id: '1', dockDoor: 'Dock 01 (Inbound)', stagingLane: 'STG-IN-A', direction: 'Inbound', status: 'Active' },
      { id: '2', dockDoor: 'Dock 03 (Outbound)', stagingLane: 'STG-OUT-B', direction: 'Outbound', status: 'Active' },
    ],
    masterItems: [
      { id: '1', sku: 'SKU-FZN-PEAS-10K', description: 'Frozen Green Peas 10kg', uom: 'BOX (Box)', netWeightKg: '10.0 kg', grossWeightKg: '10.8 kg', scaleTolerance: '±2.0%', tempZone: 'Freezer (-18°C to -25°C)', lotControlled: 'Yes', status: 'Active' },
      { id: '2', sku: 'SKU-BUTTER-500G', description: 'Amul Butter 500g', uom: 'CTN (Carton)', netWeightKg: '0.5 kg', grossWeightKg: '0.55 kg', scaleTolerance: '±1.5%', tempZone: 'Chilled (+2°C to +8°C)', lotControlled: 'Yes', status: 'Active' },
    ],
    materialStatus: [
      { id: '1', code: 'AVAILABLE', description: 'Available for pick & ship', allowPick: 'Yes', allowShip: 'Yes', status: 'Active' },
      { id: '2', code: 'QC-HOLD', description: 'Quality hold — cold chain breach', allowPick: 'No', allowShip: 'No', status: 'Active' },
    ],
    valueSets: [
      { id: '1', code: 'TEMP_EXCURSION_REASON', format: 'Char', values: 'Door left open, Reefer failure, Loading delay', status: 'Active' },
      { id: '2', code: 'QUALITY_GRADE', format: 'Char', values: 'Grade A, Grade B, Reject', status: 'Active' },
    ],
    flexSegments: [
      { id: '1', segmentName: 'Excursion Reason', valueSet: 'TEMP_EXCURSION_REASON', enabled: 'Yes', status: 'Active' },
      { id: '2', segmentName: 'Quality Grade', valueSet: 'QUALITY_GRADE', enabled: 'Yes', status: 'Active' },
    ],
    flexContext: [
      { id: '1', contextName: 'COLD_CHAIN_ITEMS', appliesTo: 'Dairy / Frozen', segment: 'Quality Grade', status: 'Active' }
    ],
    categories: [
      { id: '1', code: 'DAIRY', description: 'Dairy products', categorySet: 'Storage Class', status: 'Active' },
      { id: '2', code: 'FROZEN', description: 'Frozen goods', categorySet: 'Storage Class', status: 'Active' },
    ],
    categorySets: [
      { id: '1', name: 'Storage Class', controlLevel: 'Item / Org', mandatory: 'Yes', status: 'Active' },
    ],
    containerItem: [
      { id: '1', container: 'Pallet - EURO', item: 'SKU-FZN-PEAS-10K', maxQty: 480, status: 'Active' },
    ],
    resources: [
      { id: '1', code: 'FL-01', type: 'Equipment', department: 'Chilled Ops', status: 'Active' },
      { id: '2', code: 'EMP-1042', type: 'Employee', department: 'Frozen Ops', status: 'Active' },
    ],
    standardOperations: [
      { id: '1', code: 'PUTAWAY', description: 'Directed put-away', defaultUom: 'PLT (Pallet)', status: 'Active' },
      { id: '2', code: 'PICK', description: 'Directed pick', defaultUom: 'CS (Case)', status: 'Active' },
    ],
    departments: [
      { id: '1', code: 'Chilled Ops', subinventory: 'CHILL-01', shift: 'Rotating', status: 'Active' },
      { id: '2', code: 'Frozen Ops', subinventory: 'FRZ-01', shift: 'Night', status: 'Active' },
    ],
    labelFormats: [
      { id: '1', name: 'COLD-LPN-01', labelType: 'LPN Content', fields: 'SKU, Lot, Expiry, Temp Zone, Qty', status: 'Active' },
    ],
    labelAssignment: [
      { id: '1', flow: 'Receipt', labelType: 'LPN Content', status: 'Active' },
    ],
    strategySearchOrder: [
      { id: '1', businessObject: 'Put Away', searchLevel1: 'Item', searchLevel2: 'Subinventory', searchLevel3: 'Organization', status: 'Active' }
    ],
    wmsStrategies: [
      { id: '1', name: 'COLD-PUTAWAY-STD', businessObject: 'Put Away', rules: 'Match Temp Zone, Nearest Empty Locator', status: 'Active' },
    ],
    strategyAssignment: [
      { id: '1', orgSub: 'CFS-BHIWANDI / CHILL-01', strategy: 'COLD-PUTAWAY-STD', status: 'Active' },
    ],
    wmsRules: [
      { id: '1', name: 'Match Temp Zone', restriction: 'Locator Temp Zone = Item Temp Zone', sortCriteria: 'Nearest Locator', status: 'Active' },
    ],
    receivingOptions: [
      { id: '1', org: 'CFS-BHIWANDI', receiptNumbering: 'Automatic', overReceiptTolerancePct: 5, inspectionRequired: 'Yes', status: 'Active' },
    ],
    releaseRules: [
      { id: '1', name: 'Pick Slip Grouping - Cold Chain Priority', groupBy: 'Carrier Route', priority: 'Temp-Sensitive First', status: 'Active' },
    ],
    shippingParameters: [
      { id: '1', org: 'CFS-BHIWANDI', defaultCarrier: 'Apex Cold Logistics', docSetPrinting: 'Yes', coldChainSealRequired: 'Yes', status: 'Active' },
    ],
  };

  // Explicit Screen Keys Map for all 28 screens
  SCREEN_KEYS: Record<string, string[]> = {
    organizations: ['code', 'name', 'shortName', 'type', 'description', 'status', 'address', 'timezone', 'companyId', 'businessUnitId', 'parentWarehouseId', 'warehouseGroupId', 'defaultCostGroup', 'lpnPrefix', 'locatorControl', 'wmsEnabled'],
    subinventories: ['code', 'type', 'description', 'defaultCostGroup', 'locatorControlled', 'status'],
    zones: ['zoneCode', 'storageLine', 'description', 'status'],
    aisleRacks: ['aisleCode', 'rackCode', 'maxWeightKg', 'status'],
    rackLayers: ['layerCode', 'type', 'heightMeters', 'status'],
    locators: ['code', 'subinventory', 'capacityUnits', 'status'],
    dockStaging: ['dockDoor', 'stagingLane', 'direction', 'status'],
    locationHierarchy: ['organization', 'subinventory', 'zoneStorageLine', 'aisleRack', 'rackLevelLayer', 'locatorCode', 'coordXYZ', 'outerLpn', 'innerLpn', 'itemSku', 'serialNumber', 'status'],
    masterItems: ['sku', 'description', 'uom', 'netWeightKg', 'grossWeightKg', 'scaleTolerance', 'tempZone', 'lotControlled', 'status'],
    materialStatus: ['code', 'description', 'allowPick', 'allowShip', 'status'],
    valueSets: ['code', 'format', 'values', 'status'],
    flexSegments: ['segmentName', 'valueSet', 'enabled', 'status'],
    flexContext: ['contextName', 'appliesTo', 'segment', 'status'],
    categories: ['code', 'description', 'categorySet', 'status'],
    categorySets: ['name', 'controlLevel', 'mandatory', 'status'],
    containerItem: ['container', 'item', 'maxQty', 'status'],
    resources: ['code', 'type', 'department', 'status'],
    standardOperations: ['code', 'description', 'defaultUom', 'status'],
    departments: ['code', 'subinventory', 'shift', 'status'],
    labelFormats: ['name', 'labelType', 'fields', 'status'],
    labelAssignment: ['flow', 'labelType', 'status'],
    strategySearchOrder: ['businessObject', 'searchLevel1', 'searchLevel2', 'searchLevel3', 'status'],
    wmsStrategies: ['name', 'businessObject', 'rules', 'status'],
    strategyAssignment: ['orgSub', 'strategy', 'status'],
    wmsRules: ['name', 'restriction', 'sortCriteria', 'status'],
    receivingOptions: ['org', 'receiptNumbering', 'overReceiptTolerancePct', 'inspectionRequired', 'status'],
    releaseRules: ['name', 'groupBy', 'priority', 'status'],
    shippingParameters: ['org', 'defaultCarrier', 'docSetPrinting', 'coldChainSealRequired', 'status'],
  };

  selectCategory(categoryKey: string): void {
    this.activeCategoryKey = categoryKey;
    const cat = this.domainCategories.find((c) => c.key === categoryKey);
    if (cat && cat.screens.length > 0) {
      this.activeScreenId = cat.screens[0].id;
    }
  }

  selectScreen(screenId: string): void {
    this.activeScreenId = screenId;
  }

  get activeCategory(): SetupCategory | undefined {
    return this.domainCategories.find((c) => c.key === this.activeCategoryKey);
  }

  get currentScreenName(): string {
    for (const cat of this.domainCategories) {
      const scr = cat.screens.find((s) => s.id === this.activeScreenId);
      if (scr) return scr.name;
    }
    return 'Setup Screen';
  }

  get activeRecords(): any[] {
    const list = this.records[this.activeScreenId] || [];
    if (!this.searchQuery) return list;
    const q = this.searchQuery.toLowerCase();
    return list.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }

  get RecordKeys(): string[] {
    if (this.SCREEN_KEYS[this.activeScreenId]) {
      return this.SCREEN_KEYS[this.activeScreenId];
    }
    const list = this.records[this.activeScreenId] || [];
    if (list.length > 0) {
      return Object.keys(list[0]).filter((k) => k !== 'id');
    }
    return ['code', 'name', 'status'];
  }

  formatHeader(key: string): string {
    if (!key) return '';
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/_/g, ' ')
      .trim()
      .toUpperCase();
  }

  isDropdownKey(key: string): boolean {
    const k = key.toLowerCase();
    return !!Object.keys(this.fieldOptions).find((optKey) => k.includes(optKey.toLowerCase()));
  }

  getOptionsForKey(key: string): string[] {
    const k = key.toLowerCase();
    if (k.includes('timezone')) {
      return this.fieldOptions['timezone'] || ['IST (UTC+5:30)', 'UTC', 'EST', 'PST'];
    }
    if (k.includes('organization')) {
      const orgs = (this.records['organizations'] || []).map((r) => r.code || r.name);
      if (orgs.length > 0) return Array.from(new Set([...orgs, ...(this.fieldOptions['organization'] || [])]));
    }
    if (k.includes('subinventory')) {
      const subs = (this.records['subinventories'] || []).map((r) => r.code || r.description);
      if (subs.length > 0) return Array.from(new Set([...subs, ...(this.fieldOptions['subinventory'] || [])]));
    }
    if (k.includes('zone') || k.includes('line')) {
      const zns = (this.records['zones'] || []).map((r) => `${r.storageLine} (${r.zoneCode})`);
      if (zns.length > 0) return Array.from(new Set([...zns, ...(this.fieldOptions['zonestorageline'] || [])]));
    }
    if (k.includes('aisle') || k.includes('rack')) {
      const ar = (this.records['aisleRacks'] || []).map((r) => `${r.aisleCode} / ${r.rackCode}`);
      if (ar.length > 0) return Array.from(new Set([...ar, ...(this.fieldOptions['aislerack'] || [])]));
    }
    if (k.includes('layer') || k.includes('level')) {
      const ly = (this.records['rackLayers'] || []).map((r) => `${r.layerCode} (${r.type || 'Tier'})`);
      if (ly.length > 0) return Array.from(new Set([...ly, ...(this.fieldOptions['racklevellayer'] || [])]));
    }

    const matched = Object.keys(this.fieldOptions).find((optKey) => k.includes(optKey.toLowerCase()));
    return matched ? this.fieldOptions[matched] : ['Yes', 'No'];
  }

  updateHierarchyLocatorCode(): void {
    const code = `${this.segmentAisle || '00'}.${this.segmentBay || '00'}.${this.segmentStorageLine || 'SL1'}.${this.segmentRack || 'R01'}.${this.segmentLayer || 'L01'}.${this.segmentBin || 'a'}`;
    this.newRecord['locatorCode'] = code;
  }

  updateHierarchyCoordXYZ(): void {
    const xyz = `X: ${this.coordX || '0'}m, Y: ${this.coordY || '0'}m, Z: ${this.coordZ || '0'}m`;
    this.newRecord['coordXYZ'] = xyz;
  }

  onMasterSelectionChange(): void {
    // Extract Storage Line from Zone selection e.g. "LINE-01 (ZONE-A)" or "SL1 (MICRO_ZONE)"
    if (this.newRecord['zoneStorageLine']) {
      const lineMatch = this.newRecord['zoneStorageLine'].match(/^([^\s\(]+)/);
      if (lineMatch) {
        this.segmentStorageLine = lineMatch[1];
      }
    }

    // Extract Aisle and Rack e.g. "AISLE-01 / RACK-02"
    if (this.newRecord['aisleRack']) {
      const aisleMatch = this.newRecord['aisleRack'].match(/AISLE-(\d+)/i);
      if (aisleMatch) {
        this.segmentAisle = aisleMatch[1].padStart(2, '0');
      }
      const rackMatch = this.newRecord['aisleRack'].match(/RACK-([^\s\/]+)/i);
      if (rackMatch) {
        const rVal = rackMatch[1].toUpperCase();
        this.segmentRack = rVal.startsWith('R') ? rVal : 'R' + rVal;
      }
    }

    // Extract Layer e.g. "LAYER-03 (Multi-Level Bin Tier)"
    if (this.newRecord['rackLevelLayer']) {
      const layerMatch = this.newRecord['rackLevelLayer'].match(/(LAYER-\d+|L\d+)/i);
      if (layerMatch) {
        const val = layerMatch[1].toUpperCase();
        this.segmentLayer = val.startsWith('LAYER-') ? 'L' + val.replace('LAYER-', '') : val;
      }
    }

    this.updateHierarchyLocatorCode();
  }

  openCreateModal(): void {
    this.editingRecord = null;
    this.newRecord = {};
    const keys = this.RecordKeys;
    keys.forEach((k) => {
      if (this.isDropdownKey(k)) {
        this.newRecord[k] = this.getOptionsForKey(k)[0];
      } else {
        this.newRecord[k] = '';
      }
    });

    if (!this.newRecord['status']) {
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'organizations') {
      if (!this.newRecord['code']) this.newRecord['code'] = 'WH-NEW-01';
      if (!this.newRecord['name']) this.newRecord['name'] = 'New Warehouse Facility';
      if (!this.newRecord['shortName']) this.newRecord['shortName'] = 'WH-NEW';
      if (!this.newRecord['type']) this.newRecord['type'] = 'Cold Storage';
      if (!this.newRecord['description']) this.newRecord['description'] = 'Primary cold chain distribution facility';
      if (!this.newRecord['address']) this.newRecord['address'] = 'Expressway Hub, Sector 1';
      if (!this.newRecord['timezone']) this.newRecord['timezone'] = 'IST (UTC+5:30)';
      if (!this.newRecord['defaultCostGroup']) this.newRecord['defaultCostGroup'] = 'COLD-STD';
      if (!this.newRecord['lpnPrefix']) this.newRecord['lpnPrefix'] = 'LPN-NEW';
      if (!this.newRecord['locatorControl']) this.newRecord['locatorControl'] = 'Prespecified';
      if (!this.newRecord['wmsEnabled']) this.newRecord['wmsEnabled'] = 'Yes';
      if (!this.newRecord['companyId']) this.newRecord['companyId'] = 'COMP-1000';
      if (!this.newRecord['businessUnitId']) this.newRecord['businessUnitId'] = 'BU-100';
      if (!this.newRecord['parentWarehouseId']) this.newRecord['parentWarehouseId'] = 'WH-MAIN-01';
      if (!this.newRecord['warehouseGroupId']) this.newRecord['warehouseGroupId'] = 'GRP-WEST-01';
      if (!this.newRecord['status']) this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'locationHierarchy') {
      this.segmentAisle = '01';
      this.segmentBay = '02';
      this.segmentStorageLine = 'SL1';
      this.segmentRack = 'R02';
      this.segmentLayer = 'L03';
      this.segmentBin = 'b';
      this.coordX = '10.5';
      this.coordY = '4.2';
      this.coordZ = '1.8';
      this.updateHierarchyLocatorCode();
      this.updateHierarchyCoordXYZ();
      if (!this.newRecord['outerLpn']) this.newRecord['outerLpn'] = 'TOTE-9901';
      if (!this.newRecord['innerLpn']) this.newRecord['innerLpn'] = 'BAG-0042';
      if (!this.newRecord['itemSku']) this.newRecord['itemSku'] = 'VIAL-101 (Vaccine 5ml)';
      if (!this.newRecord['serialNumber']) this.newRecord['serialNumber'] = 'SN-88219';
    }

    this.showCreateModal = true;
  }

  openEditModal(record: any): void {
    this.editingRecord = record;
    this.newRecord = { ...record };

    if (this.activeScreenId === 'locationHierarchy') {
      if (record.locatorCode) {
        const parts = record.locatorCode.split('.');
        if (parts.length === 6) {
          this.segmentAisle = parts[0];
          this.segmentBay = parts[1];
          this.segmentStorageLine = parts[2];
          this.segmentRack = parts[3];
          this.segmentLayer = parts[4];
          this.segmentBin = parts[5];
        }
      }
      if (record.coordXYZ) {
        const match = record.coordXYZ.match(/X:\s*([\d\.]+)m,\s*Y:\s*([\d\.]+)m,\s*Z:\s*([\d\.]+)m/);
        if (match) {
          this.coordX = match[1];
          this.coordY = match[2];
          this.coordZ = match[3];
        }
      }
    }

    this.showCreateModal = true;
  }

  saveRecord(): void {
    if (!this.records[this.activeScreenId]) {
      this.records[this.activeScreenId] = [];
    }

    if (this.activeScreenId === 'locationHierarchy') {
      this.updateHierarchyLocatorCode();
      this.updateHierarchyCoordXYZ();
    }

    let savedItem: any;
    if (this.editingRecord) {
      savedItem = { ...this.newRecord, id: this.editingRecord.id };
    } else {
      const newId = String(Date.now());
      savedItem = { id: newId, ...this.newRecord };
    }

    this.wmsService.saveMasterSetupRecord(this.activeScreenId, savedItem);
    this.showCreateModal = false;
    this.editingRecord = null;
  }

  deleteRecord(id: string): void {
    this.wmsService.deleteMasterSetupRecord(this.activeScreenId, id);
  }
}
