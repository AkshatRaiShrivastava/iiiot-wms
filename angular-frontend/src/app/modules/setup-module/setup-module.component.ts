import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { WmsService } from '../../core/services/wms.service';
import { ApiService } from '../../core/services/api.service';
import { HierarchyValidationReport, HierarchyValidationIssue } from '../../core/models/wms.types';

export interface SetupCategory {
  key: string;
  title: string;
  icon: string;
  screens: { id: string; name: string }[];
}

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-setup-module',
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
  templateUrl: './setup-module.component.html',
  styleUrl: './setup-module.component.css',
})
export class SetupModuleComponent implements OnInit {
  constructor(
    private wmsService: WmsService,
    private http: HttpClient,
    private apiService: ApiService
  ) { }

  ngOnInit(): void {
    this.wmsService.masterSetupRecords$.subscribe((recs) => {
      if (recs && Object.keys(recs).length > 0) {
        this.records = { ...this.records, ...recs };
        this.populateDynamicFieldOptions();
      }
    });

    this.wmsService.poApprovalRules$.subscribe((rules) => {
      if (rules && rules.length > 0) {
        this.records['poApprovalMatrix'] = rules;
      }
    });

    this.wmsService.setupActiveCategory$.subscribe((catKey) => {
      if (catKey && catKey !== this.activeCategoryKey) {
        this.selectCategory(catKey, false);
      }
    });

    this.loadDeviceTopologyData();
    this.loadPickingRulesAndStrategies();
    this.loadCartonizationData();
  }

  loadCartonizationData(): void {
    this.apiService.getContainerLoadRelationships().then((rels) => {
      if (rels && rels.length > 0) {
        this.records['containerItem'] = rels.map(r => ({
          id: r.id,
          skuCode: r.skuCode,
          containerBoxCode: r.containerBoxCode,
          maxUnitsPerContainer: r.maxUnitsPerContainer,
          uom: r.uom || 'CS',
          remarks: r.remarks || '',
          status: r.isActive ? 'Active' : 'Inactive',
          container: r.containerBoxCode,
          item: r.skuCode,
          maxQty: r.maxUnitsPerContainer
        }));
      }
    }).catch(err => console.warn('Could not load container-load relationships:', err));

    this.apiService.getCartonGroups().then((groups) => {
      if (groups && groups.length > 0) {
        this.records['cartonGroups'] = groups.map(g => ({
          id: g.id,
          groupCode: g.groupCode,
          groupName: g.groupName,
          allowedBoxCodes: g.allowedBoxCodes,
          description: g.description || '',
          status: g.isActive ? 'Active' : 'Inactive'
        }));
      }
    }).catch(err => console.warn('Could not load carton groups:', err));

    this.apiService.getCartonizationRules().then((rules) => {
      if (rules && rules.length > 0) {
        this.records['cartonizationRules'] = rules.map(r => ({
          id: r.id,
          ruleCode: r.ruleCode,
          ruleName: r.ruleName,
          priority: r.priority,
          targetBoxCode: r.targetBoxCode || 'ANY',
          customerName: r.customerName || 'Universal',
          carrier: r.carrier || 'Universal',
          orderType: r.orderType || 'Universal',
          maxWeightKg: r.maxWeightKg,
          status: r.isActive ? 'Active' : 'Inactive'
        }));
      }
    }).catch(err => console.warn('Could not load cartonization rules:', err));

    this.apiService.getCartonBoxMasters().then((boxes) => {
      if (boxes && boxes.length > 0) {
        this.records['boxMasters'] = boxes.map(b => ({
          id: b.id,
          boxTypeCode: b.boxTypeCode,
          description: b.description,
          dimensions: `${b.lengthM}m × ${b.widthM}m × ${b.heightM}m`,
          lengthM: b.lengthM,
          widthM: b.widthM,
          heightM: b.heightM,
          maxVolumeM3: b.maxVolumeM3 != null ? b.maxVolumeM3.toFixed(3) : '0.000',
          maxWeightCapacityKg: `${b.maxWeightCapacityKg} kg`,
          tareWeightKg: b.tareWeightKg,
          status: b.isActive ? 'Active' : 'Inactive'
        }));
      }
    }).catch(err => console.warn('Could not load carton box masters:', err));
  }

  loadPickingRulesAndStrategies(): void {
    this.apiService.getPickingRules().then((rules) => {
      if (rules && rules.length > 0) {
        this.records['wmsRules'] = rules.map(r => ({
          id: r.ruleId,
          ruleCode: r.ruleCode,
          name: r.ruleName,
          strategyType: r.strategyType,
          sortCriteria: r.sortCriteriaPrimary || 'FIFO',
          sortCriteriaPrimary: r.sortCriteriaPrimary || 'FIFO',
          sortCriteriaSecondary: r.sortCriteriaSecondary || 'PICK_PATH_ASC',
          consistencyConstraint: r.consistencyConstraint || 'SINGLE_LOT_ONLY',
          zoneRestriction: r.zoneRestriction || 'All Zones',
          restriction: r.zoneRestriction ? `Zone: ${r.zoneRestriction}` : 'No Restriction',
          tempRange: (r.requiredTemperatureMin != null && r.requiredTemperatureMax != null) ? `${r.requiredTemperatureMin}°C to ${r.requiredTemperatureMax}°C` : 'Any Temp',
          requiredTemperatureMin: r.requiredTemperatureMin,
          requiredTemperatureMax: r.requiredTemperatureMax,
          priority: r.priorityOrder,
          status: r.isActive ? 'Active' : 'Inactive'
        }));
      }
    }).catch(err => console.warn('Could not load picking rules:', err));

    this.apiService.getStrategyAssignments().then((asgns) => {
      if (asgns && asgns.length > 0) {
        this.records['strategyAssignment'] = asgns.map(a => ({
          id: a.id,
          assignmentCode: a.assignmentCode,
          priority: a.priority,
          customerTier: a.customerTier || 'ANY',
          itemCategory: a.itemCategory || 'ALL',
          orderType: a.orderType || 'ALL',
          strategy: a.strategyCode,
          strategyCode: a.strategyCode,
          orgSub: `${a.site || 'CFS-BHIWANDI'} / ${a.customerTier || 'COMMERCIAL'}`,
          description: a.description || '',
          status: 'Active'
        }));
      }
    }).catch(err => console.warn('Could not load strategy assignments:', err));
  }

  loadDeviceTopologyData(): void {
    this.apiService.getDeviceSpatialMappings().then((mappings) => {
      if (mappings && mappings.length > 0) {
        this.records['deviceSpatialMappings'] = mappings;
      }
    }).catch((err) => console.warn('Could not load spatial mappings from API:', err));

    this.apiService.getBusinessFlowAssignments().then((flows) => {
      if (flows && flows.length > 0) {
        this.records['flowLabelAssignments'] = flows;
      }
    }).catch((err) => console.warn('Could not load flow assignments from API:', err));

    this.apiService.getActiveDeviceSessions().then((sessions) => {
      if (sessions && sessions.length > 0) {
        this.records['deviceSessions'] = sessions;
      }
    }).catch((err) => console.warn('Could not load active sessions from API:', err));
  }

  populateDynamicFieldOptions(): void {
    const orgs = (this.records['organizations'] || []).map((r) => r.code || r.name).filter(Boolean);
    if (orgs.length > 0) this.fieldOptions['organization'] = Array.from(new Set(orgs));

    const subs = (this.records['subinventories'] || []).map((r) => r.code || r.description || r.id).filter(Boolean);
    if (subs.length > 0) this.fieldOptions['subinventory'] = Array.from(new Set(subs));

    const zns = (this.records['zones'] || []).map((r) => r.zoneCode || r.storageLine || r.id).filter(Boolean);
    if (zns.length > 0) {
      this.fieldOptions['zone'] = Array.from(new Set(zns));
      this.fieldOptions['zonestorageline'] = (this.records['zones'] || []).map((r) => `${r.storageLine || 'LINE-01'} (${r.zoneCode || 'ZONE-A'})`);
    }

    const racks = (this.records['aisleRacks'] || []).map((r) => r.rackCode || r.id).filter(Boolean);
    if (racks.length > 0) {
      this.fieldOptions['rack'] = Array.from(new Set(racks));
      this.fieldOptions['aislerack'] = (this.records['aisleRacks'] || []).map((r) => `${r.aisleCode || 'AISLE-01'} / ${r.rackCode || 'RACK-01'}`);
    }

    const layers = (this.records['rackLayers'] || []).map((r) => r.layerCode || r.id).filter(Boolean);
    if (layers.length > 0) {
      this.fieldOptions['layer'] = Array.from(new Set(layers));
      this.fieldOptions['racklevellayer'] = (this.records['rackLayers'] || []).map((r) => `${r.layerCode} (${r.type || 'Tier'})`);
    }
  }

  activeCategoryKey = 'warehouse';
  activeScreenId = 'organizations';

  searchQuery = '';
  showCreateModal = false;
  editingRecord: any = null;
  newRecord: any = {};
  ruleActiveTab: 'restrictions' | 'sortCriteria' | 'consistency' = 'restrictions';
  validationErrorMessage = '';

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
    approverrole: ['Warehouse Supervisor', 'Warehouse Manager', 'Corporate', 'Administrator'],
    site: ['All Sites', 'CFS Bhiwandi', 'Noida Sec-15', 'Noida Sec-62', 'CFS Mumbai Hub'],
    autoapprovalallowed: ['Yes', 'No'],
    slahours: ['4', '12', '24', '48', '72'],
    level: ['1', '2', '3', '4', '5'],
    devicetype: ['PRINTER', 'RFID_PORTAL', 'RF_TERMINAL', 'IOT_SCALE', 'IOT_SENSOR'],
    protocol: ['RAW_SOCKET_ZPL', 'HTTP_POST', 'LLRP_RFID', 'MODBUS_TCP', 'MQTT', 'BLUETOOTH'],
    businessmilestone: ['ON_RECEIPT', 'ON_PUTAWAY', 'ON_PICK', 'ON_SHIP', 'ON_CYCLE_COUNT', 'ON_QC_DISPOSITION'],
    targetprintertype: ['PRINTER', 'RFID_PORTAL'],
    isdefault: ['Yes', 'No'],
    isactive: ['Yes', 'No'],
    subinventorycode: ['MICRO_PICK', 'HIGH_BAY', 'COLD_ZONE', 'FRZ-01', 'RCV-DOCK'],
    formatcode: ['COLD-LPN-01', 'COLD-LOC-01', 'RFID-PALLET-EPC', 'SHIPPING-BOL-01'],
  };

  // Contextual Hardware Resolution Simulation State
  simMilestone = 'ON_RECEIPT';
  simSubinventory = 'COLD_ZONE';
  simLocator = '02.01.SL1.R01.L02.c';
  simSite = 'CFS-BHIWANDI';
  simLoading = false;
  simResult: any = null;

  async testResolvePrinter(): Promise<void> {
    this.simLoading = true;
    try {
      this.simResult = await this.apiService.resolveFlowPrinter({
        businessMilestone: this.simMilestone,
        subinventoryCode: this.simSubinventory,
        locatorCode: this.simLocator,
        site: this.simSite,
      });
    } catch (err) {
      console.warn('Simulation error:', err);
      this.simResult = {
        success: true,
        printerId: 'PRN-FALLBACK-LOCAL',
        printerName: 'Zebra Default Network Gateway',
        ipAddress: '192.168.10.45',
        port: 9100,
        formatCode: 'COLD-LPN-01',
        isFallback: true,
        message: 'Routed to default hardware gateway (192.168.10.45:9100).',
      };
    } finally {
      this.simLoading = false;
    }
  }

  getDeviceTypeSeverity(type: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch ((type || '').toUpperCase()) {
      case 'PRINTER': return 'info';
      case 'RFID_PORTAL': return 'success';
      case 'RF_TERMINAL': return 'warn';
      case 'IOT_SCALE': return 'contrast';
      case 'IOT_SENSOR': return 'secondary';
      default: return 'info';
    }
  }

  getMilestoneSeverity(milestone: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast' {
    switch ((milestone || '').toUpperCase()) {
      case 'ON_RECEIPT': return 'info';
      case 'ON_PUTAWAY': return 'success';
      case 'ON_PICK': return 'warn';
      case 'ON_SHIP': return 'contrast';
      default: return 'secondary';
    }
  }

  getStatusSeverity(val: any): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    if (val === 'Active' || val === 'Yes' || val === true || val === 'Passed') return 'success';
    if (val === 'Inactive' || val === 'No' || val === false || val === 'Draft') return 'secondary';
    if (val === 'Blocked' || val === 'Failed' || val === 'QC-HOLD' || val === 'Terminated' || val === 'Scrap') return 'danger';
    if (val === 'Hold' || val === 'Pending') return 'warn';
    return 'info';
  }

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
        { id: 'transactionReasons', name: 'Transaction Reasons & Actions' },
      ],
    },
    {
      key: 'devices',
      title: 'Device Topology',
      icon: 'cpu',
      screens: [
        { id: 'deviceSpatialMappings', name: 'Spatial Device Registration' },
        { id: 'flowLabelAssignments', name: 'Business Flow Milestone Routing' },
        { id: 'deviceSessions', name: 'Active RF Terminal Sessions & MHE' },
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
        { id: 'cartonizationRules', name: 'Cartonization Rules' },
        { id: 'cartonGroups', name: 'Carton Groups' },
        { id: 'boxMasters', name: 'Carton Box Masters' },
      ],
    },
    {
      key: 'inbound',
      title: 'Inbound & Procurement Setup',
      icon: 'truck',
      screens: [
        { id: 'receivingOptions', name: 'Receiving Options' },
        { id: 'poApprovalMatrix', name: 'PO Approval Matrix & Governance' },
      ],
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
      { id: '1', code: 'MICRO_PICK', description: 'Micro Picking Zone', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', locatorControlType: 'PRESPECIFIED', defaultLocatorId: '', pickingOrder: 10, status: 'Active' },
      { id: '2', code: 'HIGH_BAY', description: 'High-Bay Racking Zone', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', locatorControlType: 'PRESPECIFIED', defaultLocatorId: '', pickingOrder: 20, status: 'Active' },
      { id: '3', code: 'COLD_ZONE', description: 'Chilled Storage (+2 to +8°C)', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', locatorControlType: 'PRESPECIFIED', defaultLocatorId: '', pickingOrder: 30, status: 'Active' },
      { id: '4', code: 'FRZ-01', description: 'Freezer Zone (-18°C)', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', locatorControlType: 'PRESPECIFIED', defaultLocatorId: '', pickingOrder: 40, status: 'Active' },
      { id: '5', code: 'RCV-DOCK', description: 'Receiving Dock', type: 'Receiving', defaultCostGroup: 'COLD-STD', locatorControlled: 'Yes', locatorControlType: 'DYNAMIC', defaultLocatorId: 'LOC-RCV-01', pickingOrder: 99, status: 'Active' },
    ],
    zones: [
      { id: '1', zoneCode: 'A1', zoneName: 'Blast Freezer A1', warehouseCode: 'WH-BHW', buildingCode: 'BHW-B1', zoneType: 'Freezer', tempClass: 'FROZEN', setpointC: -20, alarmLowC: -28, alarmHighC: -18, rhMaxPct: null, binCount: 30, status: 'Active', createdBy: 'usr-01', createdAt: '02 Nov 2026, 02:29 pm', updatedBy: 'usr-01', updatedAt: '02 Nov 2026, 02:29 pm' },
      { id: '2', zoneCode: 'A2', zoneName: 'Chilled Vault A2', warehouseCode: 'WH-BHW', buildingCode: 'BHW-B1', zoneType: 'Chilled', tempClass: 'CHILL', setpointC: 4, alarmLowC: 2, alarmHighC: 8, rhMaxPct: 85, binCount: 60, status: 'Active', createdBy: 'usr-01', createdAt: '02 Nov 2026, 02:29 pm', updatedBy: 'usr-01', updatedAt: '02 Nov 2026, 02:29 pm' },
      { id: '3', zoneCode: 'B1', zoneName: 'Cold Room B1', warehouseCode: 'WH-BHW', buildingCode: 'BHW-B2', zoneType: 'Cold Room', tempClass: 'CHILL', setpointC: 2, alarmLowC: 0, alarmHighC: 5, rhMaxPct: 90, binCount: 48, status: 'Active', createdBy: 'usr-01', createdAt: '02 Nov 2026, 02:29 pm', updatedBy: 'usr-01', updatedAt: '02 Nov 2026, 02:29 pm' },
      { id: '4', zoneCode: 'C1', zoneName: 'Ambient High-Bay C1', warehouseCode: 'WH-BHW', buildingCode: 'BHW-B2', zoneType: 'Ambient', tempClass: 'DRY', setpointC: 22, alarmLowC: 15, alarmHighC: 28, rhMaxPct: 65, binCount: 120, status: 'Active', createdBy: 'usr-01', createdAt: '02 Nov 2026, 02:29 pm', updatedBy: 'usr-01', updatedAt: '02 Nov 2026, 02:29 pm' },
      { id: '5', zoneCode: 'Z0', zoneName: 'Decommissioned Vault Z0', warehouseCode: 'WH-BHW', buildingCode: 'BHW-B3', zoneType: 'Freezer', tempClass: 'FROZEN', setpointC: -18, alarmLowC: -25, alarmHighC: -15, rhMaxPct: null, binCount: 15, status: 'Inactive', createdBy: 'usr-01', createdAt: '02 Nov 2026, 02:29 pm', updatedBy: 'usr-01', updatedAt: '02 Nov 2026, 02:29 pm' },
    ],
    aisleRacks: [
      { id: '1', aisleCode: 'AISLE-01', rackCode: 'RACK-02', length_m: 3.6, width_m: 1.0, height_m: 8.0, volume_m3: 28.8, max_weight_capacity_kg: 12000, total_capacity_units: 600, maxWeightKg: '12000 kg', status: 'Active' },
      { id: '2', aisleCode: 'AISLE-02', rackCode: 'RACK-01', length_m: 3.6, width_m: 1.0, height_m: 8.0, volume_m3: 28.8, max_weight_capacity_kg: 12000, total_capacity_units: 600, maxWeightKg: '12000 kg', status: 'Active' },
      { id: '3', aisleCode: 'AISLE-03', rackCode: 'RACK-05', length_m: 4.2, width_m: 1.2, height_m: 9.0, volume_m3: 45.36, max_weight_capacity_kg: 18000, total_capacity_units: 900, maxWeightKg: '18000 kg', status: 'Active' },
      { id: '4', aisleCode: 'AISLE-04', rackCode: 'RACK-08', length_m: 3.6, width_m: 1.0, height_m: 8.0, volume_m3: 28.8, max_weight_capacity_kg: 12000, total_capacity_units: 600, maxWeightKg: '12000 kg', status: 'Active' },
    ],
    rackLayers: [
      { id: '1', layerCode: 'LAYER-01', type: 'Ground Pallet Tier', length_m: 3.6, width_m: 1.0, height_m: 1.8, volume_m3: 6.48, max_weight_capacity_kg: 3000, total_capacity_units: 150, heightMeters: '1.8m', status: 'Active' },
      { id: '2', layerCode: 'LAYER-02', type: 'Chill Shelf Tier', length_m: 3.6, width_m: 1.0, height_m: 2.1, volume_m3: 7.56, max_weight_capacity_kg: 3000, total_capacity_units: 150, heightMeters: '2.1m', status: 'Active' },
      { id: '3', layerCode: 'LAYER-03', type: 'Multi-Level Bin Tier', length_m: 3.6, width_m: 1.0, height_m: 1.8, volume_m3: 6.48, max_weight_capacity_kg: 3000, total_capacity_units: 150, heightMeters: '1.8m', status: 'Active' },
      { id: '4', layerCode: 'LAYER-05', type: 'High-Rack Tier', length_m: 4.2, width_m: 1.2, height_m: 2.4, volume_m3: 12.096, max_weight_capacity_kg: 4500, total_capacity_units: 200, heightMeters: '2.4m', status: 'Active' },
    ],
    locators: [
      { id: '1', code: 'BIN-CHAMBER-01-A01', subinventory: 'CHILL-01', length_m: 1.2, width_m: 1.0, height_m: 1.5, volume_m3: 1.8, max_weight_kg: 1000, capacityUnits: 50, status: 'Active' },
      { id: '2', code: 'BIN-CHAMBER-01-A02', subinventory: 'CHILL-01', length_m: 1.2, width_m: 1.0, height_m: 1.5, volume_m3: 1.8, max_weight_kg: 1000, capacityUnits: 50, status: 'Active' },
      { id: '3', code: 'BIN-FREEZER-02-B01', subinventory: 'FRZ-01', length_m: 1.2, width_m: 1.0, height_m: 1.5, volume_m3: 1.8, max_weight_kg: 1000, capacityUnits: 50, status: 'Active' },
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
      { id: '1', skuCode: 'SKU-FZ-MEAT-01', containerBoxCode: 'BOX_MED_02', maxUnitsPerContainer: 12, uom: 'CS', remarks: 'Max 12 cases per medium container', status: 'Active', container: 'BOX_MED_02', item: 'SKU-FZ-MEAT-01', maxQty: 12 },
      { id: '2', skuCode: 'SKU-IC-VAN-5L', containerBoxCode: 'BOX_MED_02', maxUnitsPerContainer: 4, uom: 'TUBS', remarks: 'Fragile Ice Cream tub limit', status: 'Active', container: 'BOX_MED_02', item: 'SKU-IC-VAN-5L', maxQty: 4 },
      { id: '3', skuCode: 'SKU-DY-MILK-200M', containerBoxCode: 'BOX_SMALL_01', maxUnitsPerContainer: 24, uom: 'EA', remarks: 'Small box limit', status: 'Active', container: 'BOX_SMALL_01', item: 'SKU-DY-MILK-200M', maxQty: 24 },
    ],
    cartonGroups: [
      { id: '1', groupCode: 'CUST_A_PACK', groupName: 'Special Customer A Pack Group', allowedBoxCodes: 'BOX_CUST_A', description: 'Restricted custom packaging', status: 'Active' },
      { id: '2', groupCode: 'STANDARD_CARTONS', groupName: 'Standard Distribution Cartons', allowedBoxCodes: 'BOX_SMALL_01,BOX_MED_02,BOX_LARGE_03', description: 'Standard warehouse boxes', status: 'Active' },
      { id: '3', groupCode: 'HEAVY_DUTY_PALLETS', groupName: 'Euro and Heavy Pallets', allowedBoxCodes: 'PALLET-EUR-STD,PALLET-IND-HEAVY', description: 'Pallet sized containers', status: 'Active' },
    ],
    cartonizationRules: [
      { id: '1', ruleCode: 'RESTRICT_BOX_CUST_A', ruleName: 'Direct Customer A to Custom Carton', priority: 1, targetBoxCode: 'BOX_CUST_A', customerName: 'Reliance Retail', carrier: 'Universal', orderType: 'Universal', status: 'Active' },
      { id: '2', ruleCode: 'CARRIER_AIR_LIGHT', ruleName: 'Air Express Small Box Restriction', priority: 2, targetBoxCode: 'BOX_SMALL_01', customerName: 'Universal', carrier: 'Blue Dart Air Express', orderType: 'ECOMMERCE_EXPRESS', status: 'Active' },
      { id: '3', ruleCode: 'BULK_PALLET_RULE', ruleName: 'Bulk Pallet Default Assignment', priority: 5, targetBoxCode: 'PALLET-EUR-STD', customerName: 'Universal', carrier: 'Universal', orderType: 'COMMERCIAL_OUTBOUND', status: 'Active' },
    ],
    boxMasters: [
      { id: '1', boxTypeCode: 'BOX_SMALL_01', description: 'Small Cold Shipper (0.3m x 0.25m x 0.2m)', dimensions: '0.3m × 0.25m × 0.2m', maxVolumeM3: '0.015', maxWeightCapacityKg: '10.00 kg', status: 'Active' },
      { id: '2', boxTypeCode: 'BOX_MED_02', description: 'Medium Insulated Carton (0.45m x 0.35m x 0.3m)', dimensions: '0.45m × 0.35m × 0.3m', maxVolumeM3: '0.047', maxWeightCapacityKg: '25.00 kg', status: 'Active' },
      { id: '3', boxTypeCode: 'BOX_LARGE_03', description: 'Large Master Cold Carton (0.6m x 0.45m x 0.4m)', dimensions: '0.6m × 0.45m × 0.4m', maxVolumeM3: '0.108', maxWeightCapacityKg: '40.00 kg', status: 'Active' },
      { id: '4', boxTypeCode: 'BOX_CUST_A', description: 'Customer Reliance Custom Carton', dimensions: '0.5m × 0.4m × 0.3m', maxVolumeM3: '0.060', maxWeightCapacityKg: '30.00 kg', status: 'Active' },
      { id: '5', boxTypeCode: 'PALLET-EUR-STD', description: 'Euro Standard Wood Pallet (1.2m x 0.8m x 1.6m)', dimensions: '1.2m × 0.8m × 1.6m', maxVolumeM3: '1.536', maxWeightCapacityKg: '1000.00 kg', status: 'Active' },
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
    deviceSpatialMappings: [
      {
        id: '1',
        deviceId: 'PRN-RCV-01',
        deviceName: 'Receiving Dock Thermal Printer 1',
        deviceType: 'PRINTER',
        subinventoryCode: 'RCV-DOCK',
        locatorCode: '',
        ipAddress: '192.168.10.45',
        port: 9100,
        protocol: 'RAW_SOCKET_ZPL',
        isDefault: true,
        status: 'Active',
      },
      {
        id: '2',
        deviceId: 'PRN-COLD-01',
        deviceName: 'Cold Zone Direct Thermal Printer',
        deviceType: 'PRINTER',
        subinventoryCode: 'COLD_ZONE',
        locatorCode: '02.01.SL1.R01.L02.c',
        ipAddress: '192.168.10.46',
        port: 9100,
        protocol: 'RAW_SOCKET_ZPL',
        isDefault: true,
        status: 'Active',
      },
      {
        id: '3',
        deviceId: 'RFID-PORTAL-IN-01',
        deviceName: 'Inbound Ingest RFID Portal Antenna 1',
        deviceType: 'RFID_PORTAL',
        subinventoryCode: 'RCV-DOCK',
        locatorCode: '01.02.SL1.R02.L03.b',
        ipAddress: '192.168.10.88',
        port: 5084,
        protocol: 'LLRP_RFID',
        isDefault: false,
        status: 'Active',
      },
    ],
    flowLabelAssignments: [
      {
        id: '1',
        businessMilestone: 'ON_RECEIPT',
        flowName: 'Inbound Pallet GRN LPN Labeling',
        formatCode: 'COLD-LPN-01',
        subinventoryFilter: '',
        targetPrinterType: 'PRINTER',
        isActive: true,
      },
      {
        id: '2',
        businessMilestone: 'ON_PUTAWAY',
        flowName: 'Directed Putaway Location Bin Labeling',
        formatCode: 'COLD-LOC-01',
        subinventoryFilter: 'COLD_ZONE',
        targetPrinterType: 'PRINTER',
        isActive: true,
      },
      {
        id: '3',
        businessMilestone: 'ON_RECEIPT',
        flowName: 'Passive RFID Pallet Tag Encoding Flow',
        formatCode: 'RFID-PALLET-EPC',
        subinventoryFilter: 'RCV-DOCK',
        targetPrinterType: 'RFID_PORTAL',
        isActive: true,
      },
    ],
    deviceSessions: [
      {
        id: '1',
        userName: 'rf_operator_1',
        userRole: 'Forklift Operator',
        terminalIdentifier: 'RF-GUN-04',
        assignedEquipmentCode: 'FL-01',
        currentSubinventory: 'COLD_ZONE',
        loginTimestamp: '2026-10-19 14:30:00',
        isActive: true,
      },
    ],
  };

  // Explicit Screen Keys Map for all screens
  SCREEN_KEYS: Record<string, string[]> = {
    deviceSpatialMappings: ['deviceId', 'deviceName', 'deviceType', 'subinventoryCode', 'locatorCode', 'printMode', 'ipAddress', 'port', 'spoolerDirectory', 'isDefault', 'status'],
    flowLabelAssignments: ['businessMilestone', 'flowName', 'formatCode', 'preferredPrintMode', 'xmlRootFormatName', 'subinventoryFilter', 'targetPrinterType', 'isActive'],
    deviceSessions: ['userName', 'userRole', 'terminalIdentifier', 'assignedEquipmentCode', 'currentSubinventory', 'loginTimestamp', 'isActive'],
    organizations: ['code', 'name', 'shortName', 'type', 'description', 'status', 'address', 'timezone', 'companyId', 'businessUnitId', 'parentWarehouseId', 'warehouseGroupId', 'defaultCostGroup', 'lpnPrefix', 'locatorControl', 'wmsEnabled'],
    subinventories: ['organization', 'code', 'type', 'description', 'locatorControlType', 'defaultLocatorId', 'pickingOrder', 'status'],
    zones: ['zoneCode', 'zoneName', 'warehouseCode', 'buildingCode', 'zoneType', 'tempClass', 'setpointC', 'alarmLowC', 'alarmHighC', 'rhMaxPct', 'binCount', 'status', 'createdBy', 'createdAt', 'updatedBy', 'updatedAt'],
    aisleRacks: ['zone', 'aisleCode', 'rackCode', 'length_m', 'width_m', 'height_m', 'volume_m3', 'max_weight_capacity_kg', 'total_capacity_units', 'status'],
    rackLayers: ['rack', 'layerCode', 'type', 'length_m', 'width_m', 'height_m', 'volume_m3', 'max_weight_capacity_kg', 'total_capacity_units', 'status'],
    locators: ['layer', 'code', 'subinventory', 'length_m', 'width_m', 'height_m', 'volume_m3', 'max_weight_kg', 'capacityUnits', 'status'],
    dockStaging: ['dockDoor', 'stagingLane', 'direction', 'status'],
    locationHierarchy: ['organization', 'subinventory', 'zoneStorageLine', 'aisleRack', 'rackLevelLayer', 'locatorCode', 'coordXYZ', 'outerLpn', 'innerLpn', 'itemSku', 'serialNumber', 'status'],
    masterItems: ['sku', 'description', 'uom', 'netWeightKg', 'grossWeightKg', 'scaleTolerance', 'tempZone', 'lotControlled', 'status'],
    materialStatus: ['code', 'description', 'allowPick', 'allowShip', 'status'],
    valueSets: ['code', 'format', 'values', 'status'],
    flexSegments: ['segmentName', 'valueSet', 'enabled', 'status'],
    flexContext: ['contextName', 'appliesTo', 'segment', 'status'],
    categories: ['code', 'description', 'categorySet', 'status'],
    categorySets: ['name', 'controlLevel', 'mandatory', 'status'],
    containerItem: ['skuCode', 'containerBoxCode', 'maxUnitsPerContainer', 'uom', 'remarks', 'status'],
    transactionReasons: ['reasonCode', 'description', 'reasonType', 'systemAction', 'targetMaterialStatus', 'isMobileEnabled', 'isActive'],
    cartonizationRules: ['ruleCode', 'ruleName', 'priority', 'targetBoxCode', 'customerName', 'carrier', 'orderType', 'status'],
    cartonGroups: ['groupCode', 'groupName', 'allowedBoxCodes', 'description', 'status'],
    boxMasters: ['boxTypeCode', 'description', 'dimensions', 'maxVolumeM3', 'maxWeightCapacityKg', 'status'],
    resources: ['code', 'type', 'department', 'status'],
    standardOperations: ['code', 'description', 'defaultUom', 'status'],
    departments: ['code', 'subinventory', 'shift', 'status'],
    labelFormats: ['name', 'labelType', 'fields', 'status'],
    labelAssignment: ['flow', 'labelType', 'status'],
    strategySearchOrder: ['businessObject', 'searchLevel1', 'searchLevel2', 'searchLevel3', 'status'],
    wmsStrategies: ['name', 'businessObject', 'rules', 'status'],
    strategyAssignment: ['assignmentCode', 'priority', 'customerTier', 'itemCategory', 'orderType', 'strategyCode', 'status'],
    wmsRules: ['ruleCode', 'name', 'sortCriteriaPrimary', 'consistencyConstraint', 'zoneRestriction', 'tempRange', 'status'],
    receivingOptions: ['org', 'receiptNumbering', 'overReceiptTolerancePct', 'inspectionRequired', 'status'],
    poApprovalMatrix: ['ruleCode', 'level', 'minAmount', 'maxAmount', 'approverRole', 'site', 'autoApprovalAllowed', 'slaHours', 'status', 'description'],
    releaseRules: ['name', 'groupBy', 'priority', 'status'],
    shippingParameters: ['org', 'defaultCarrier', 'docSetPrinting', 'coldChainSealRequired', 'status'],
  };

  selectCategory(categoryKey: string, notifyService = true): void {
    this.activeCategoryKey = categoryKey;
    const cat = this.domainCategories.find((c) => c.key === categoryKey);
    if (cat && cat.screens.length > 0) {
      this.activeScreenId = cat.screens[0].id;
    }
    if (notifyService) {
      this.wmsService.setSetupActiveCategory(categoryKey);
    }
  }

  selectScreen(screenId: string): void {
    this.activeScreenId = screenId;
    if (screenId === 'wmsRules' || screenId === 'strategyAssignment') {
      this.loadPickingRulesAndStrategies();
    }
    if (['containerItem', 'cartonizationRules', 'cartonGroups', 'boxMasters'].includes(screenId)) {
      this.loadCartonizationData();
    }
    if (screenId === 'transactionReasons') {
      this.loadTransactionReasons();
    }
  }

  loadTransactionReasons(): void {
    this.apiService.getTransactionReasons().then((data) => {
      this.records['transactionReasons'] = data;
    });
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

  // --- SEQUENTIAL NAMING & CODE VALIDATION ENGINE ---
  extractSequenceNumber(str: string): number | null {
    if (!str) return null;
    const match = str.match(/(\d+)(?!.*\d)/); // extracts last sequence of digits
    return match ? parseInt(match[1], 10) : null;
  }

  extractSequenceLetter(str: string): number | null {
    if (!str) return null;
    const clean = str.trim().toLowerCase();
    if (clean.length === 1 && clean >= 'a' && clean <= 'z') {
      return clean.charCodeAt(0) - 96; // 'a' -> 1, 'b' -> 2, etc.
    }
    return null;
  }

  validateSequentialLocationNaming(screenId: string, record: any): { valid: boolean; message: string } {
    const list = this.records[screenId] || [];
    const isEdit = !!this.editingRecord;
    const otherRecords = isEdit ? list.filter((r) => String(r.id) !== String(this.editingRecord.id)) : list;

    // 1. ZONES & STORAGE LINES (SL)
    if (screenId === 'zones') {
      const slInput = (record.storageLine || record.zoneCode || '').trim();
      const slNum = this.extractSequenceNumber(slInput);
      if (slNum !== null) {
        const existingNums = otherRecords
          .map((r) => this.extractSequenceNumber(r.storageLine || r.zoneCode))
          .filter((n): n is number => n !== null);

        const maxExisting = existingNums.length > 0 ? Math.max(...existingNums) : 0;
        if (slNum > maxExisting + 1) {
          const nextExpected = maxExisting + 1;
          const prefix = slInput.toUpperCase().includes('LINE') ? 'LINE' : 'SL';
          return {
            valid: false,
            message: `Sequential Validation Error: Storage Line '${slInput}' (#${slNum}) cannot be created before '${prefix}-${nextExpected.toString().padStart(2, '0')}' exists. Storage lines must be built sequentially (${prefix}-01 ➔ ${prefix}-02 ➔ ...).`,
          };
        }
      }
    }

    // 2. AISLES & RACKS
    if (screenId === 'aisleRacks') {
      const aisleInput = (record.aisleCode || '').trim();
      const rackInput = (record.rackCode || '').trim();

      // Check Aisle sequence
      const aisleNum = this.extractSequenceNumber(aisleInput);
      if (aisleNum !== null) {
        const existingAisles = Array.from(
          new Set(otherRecords.map((r) => this.extractSequenceNumber(r.aisleCode)).filter((n): n is number => n !== null))
        );
        const maxAisle = existingAisles.length > 0 ? Math.max(...existingAisles) : 0;
        if (aisleNum > maxAisle + 1) {
          return {
            valid: false,
            message: `Sequential Validation Error: Aisle '${aisleInput}' (#${aisleNum}) cannot be created before 'AISLE-${(maxAisle + 1).toString().padStart(2, '0')}' is established. Aisles must be built in sequential order.`,
          };
        }
      }

      // Check Rack sequence within this Aisle
      const rackNum = this.extractSequenceNumber(rackInput);
      if (rackNum !== null) {
        const sameAisleRecords = otherRecords.filter((r) => (r.aisleCode || '').trim().toLowerCase() === aisleInput.toLowerCase());
        const existingRacks = sameAisleRecords
          .map((r) => this.extractSequenceNumber(r.rackCode))
          .filter((n): n is number => n !== null);

        const maxRack = existingRacks.length > 0 ? Math.max(...existingRacks) : 0;
        if (rackNum > maxRack + 1) {
          const nextRack = maxRack + 1;
          return {
            valid: false,
            message: `Sequential Validation Error: Rack '${rackInput}' (#${rackNum}) in ${aisleInput} cannot be created before 'RACK-${nextRack.toString().padStart(2, '0')}' (or 'R${nextRack}') is built. First build Rack #${nextRack}!`,
          };
        }
      }
    }

    // 3. RACK LEVELS & LAYERS
    if (screenId === 'rackLayers') {
      const layerInput = (record.layerCode || '').trim();
      const layerNum = this.extractSequenceNumber(layerInput);
      if (layerNum !== null) {
        const existingLayers = otherRecords
          .map((r) => this.extractSequenceNumber(r.layerCode))
          .filter((n): n is number => n !== null);
        const maxLayer = existingLayers.length > 0 ? Math.max(...existingLayers) : 0;
        if (layerNum > maxLayer + 1) {
          const nextLayer = maxLayer + 1;
          return {
            valid: false,
            message: `Sequential Validation Error: Rack Level/Layer '${layerInput}' (#${layerNum}) cannot be created before 'LAYER-${nextLayer.toString().padStart(2, '0')}' is established. Vertical tiers must be built sequentially (LAYER-01 ➔ LAYER-02 ➔ ...).`,
          };
        }
      }
    }

    // 4. STOCK LOCATORS / BINS
    if (screenId === 'locators') {
      const binCode = (record.code || '').trim();
      const sub = (record.subinventory || '').trim();
      const binNum = this.extractSequenceNumber(binCode);
      if (binNum !== null) {
        const sameSubLocators = otherRecords.filter((r) => !sub || (r.subinventory || '').trim().toLowerCase() === sub.toLowerCase());
        const existingBins = sameSubLocators
          .map((r) => this.extractSequenceNumber(r.code))
          .filter((n): n is number => n !== null);
        const maxBin = existingBins.length > 0 ? Math.max(...existingBins) : 0;
        if (binNum > maxBin + 1) {
          const nextBin = maxBin + 1;
          return {
            valid: false,
            message: `Sequential Validation Error: Bin Slot '${binCode}' (#${binNum}) cannot be created before 'BIN-${nextBin.toString().padStart(2, '0')}' exists. Bin slots must follow sequential numbering.`,
          };
        }
      }
    }

    // 5. LOCATION HIERARCHY (6-Segment Delimiter: Aisle.Bay.SL.Rack.Layer.Bin)
    if (screenId === 'locationHierarchy') {
      const locCode = (record.locatorCode || '').trim();
      const parts = locCode.split('.');
      if (parts.length === 6) {
        const [aStr, bayStr, slStr, rStr, lStr, bStr] = parts;

        // Check SL
        const slNum = this.extractSequenceNumber(slStr);
        if (slNum !== null && slNum > 1) {
          const existingSls = (this.records['zones'] || []).map((z) => this.extractSequenceNumber(z.storageLine || z.zoneCode)).filter((n): n is number => n !== null);
          const maxSl = existingSls.length > 0 ? Math.max(...existingSls) : 0;
          if (slNum > maxSl + 1 && maxSl > 0) {
            return {
              valid: false,
              message: `Sequential Validation Error: Storage Line '${slStr}' in locator '${locCode}' requires previous SL (SL${slNum - 1}) to exist in Master Setup first.`,
            };
          }
        }

        // Check Rack
        const rNum = this.extractSequenceNumber(rStr);
        if (rNum !== null && rNum > 1) {
          const existingRacks = (this.records['aisleRacks'] || []).map((ar) => this.extractSequenceNumber(ar.rackCode)).filter((n): n is number => n !== null);
          const maxRack = existingRacks.length > 0 ? Math.max(...existingRacks) : 0;
          if (rNum > maxRack + 1 && maxRack > 0) {
            return {
              valid: false,
              message: `Sequential Validation Error: Rack '${rStr}' in locator '${locCode}' requires previous Rack (R0${rNum - 1}) to be built in Master Setup first.`,
            };
          }
        }

        // Check Bin Slot letter/number
        const binLetterNum = this.extractSequenceLetter(bStr);
        if (binLetterNum !== null && binLetterNum > 1) {
          const prevLetter = String.fromCharCode(96 + binLetterNum - 1);
          const prefixWithoutBin = `${aStr}.${bayStr}.${slStr}.${rStr}.${lStr}.`;
          const prevLocatorCode = prefixWithoutBin + prevLetter;
          const prevExists = otherRecords.some((h) => (h.locatorCode || '').toLowerCase() === prevLocatorCode.toLowerCase());
          if (!prevExists && otherRecords.length > 0) {
            return {
              valid: false,
              message: `Sequential Validation Error: Bin Slot '${bStr}' in locator '${locCode}' cannot be created before Bin Slot '${prevLetter}' ('${prevLocatorCode}') is created. Bins must be built sequentially (a ➔ b ➔ c ...).`,
            };
          }
        }
      }
    }

    return { valid: true, message: '' };
  }

  openCreateModal(): void {
    this.editingRecord = null;
    this.newRecord = {};
    this.validationErrorMessage = '';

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

    if (this.activeScreenId === 'subinventories') {
      const existingSubs = this.records['subinventories'] || [];
      const nextSubNum = existingSubs.length + 1;
      this.newRecord['organization'] = this.getOptionsForKey('organization')[0] || 'WH-NEW-01';
      this.newRecord['code'] = `SUB-0${nextSubNum}`;
      this.newRecord['type'] = 'Storage';
      this.newRecord['description'] = `Subinventory Storage Zone 0${nextSubNum}`;
      this.newRecord['defaultCostGroup'] = 'COLD-STD';
      this.newRecord['locatorControlType'] = 'PRESPECIFIED';
      this.newRecord['locatorControlled'] = 'Yes';
      this.newRecord['defaultLocatorId'] = '';
      this.newRecord['pickingOrder'] = nextSubNum * 10;
      this.newRecord['allowNegativeBalance'] = false;
      this.newRecord['status'] = 'Active';
    }

    // Auto-sequential code pre-population for Zones & Storage Lines
    if (this.activeScreenId === 'zones') {
      const existingSLs = (this.records['zones'] || []).map((z) => this.extractSequenceNumber(z.storageLine)).filter((n): n is number => n !== null);
      const nextSL = (existingSLs.length > 0 ? Math.max(...existingSLs) : 0) + 1;
      this.newRecord['subinventory'] = this.getOptionsForKey('subinventory')[0] || 'CHILL-01';
      this.newRecord['zoneCode'] = `ZONE-${String.fromCharCode(64 + nextSL)}`;
      this.newRecord['storageLine'] = `LINE-${nextSL.toString().padStart(2, '0')}`;
      this.newRecord['description'] = `Storage Line ${nextSL} (Conveyor Zone ${String.fromCharCode(64 + nextSL)})`;
      this.newRecord['length_m'] = 25.0;
      this.newRecord['width_m'] = 12.0;
      this.newRecord['height_m'] = 8.5;
      this.newRecord['volume_m3'] = 2550.0;
      this.newRecord['max_weight_capacity_kg'] = 50000;
      this.newRecord['total_capacity_units'] = 5000;
      this.newRecord['status'] = 'Active';
    }

    // Auto-sequential code pre-population for Aisles & Racks
    if (this.activeScreenId === 'aisleRacks') {
      const aisle = 'AISLE-01';
      const existingRacksInAisle = (this.records['aisleRacks'] || [])
        .filter((r) => (r.aisleCode || '').toUpperCase() === aisle)
        .map((r) => this.extractSequenceNumber(r.rackCode))
        .filter((n): n is number => n !== null);
      const nextRack = (existingRacksInAisle.length > 0 ? Math.max(...existingRacksInAisle) : 0) + 1;
      this.newRecord['zone'] = this.getOptionsForKey('zone')[0] || 'ZONE-CHILL';
      this.newRecord['aisleCode'] = aisle;
      this.newRecord['rackCode'] = `RACK-${nextRack.toString().padStart(2, '0')}`;
      this.newRecord['length_m'] = 3.6;
      this.newRecord['width_m'] = 1.2;
      this.newRecord['height_m'] = 8.0;
      this.newRecord['volume_m3'] = 34.56;
      this.newRecord['max_weight_capacity_kg'] = 12000;
      this.newRecord['total_capacity_units'] = 600;
      this.newRecord['maxWeightKg'] = '12000 kg';
      this.newRecord['status'] = 'Active';
    }

    // Auto-sequential code pre-population for Rack Levels / Layers
    if (this.activeScreenId === 'rackLayers') {
      const existingLayers = (this.records['rackLayers'] || []).map((l) => this.extractSequenceNumber(l.layerCode)).filter((n): n is number => n !== null);
      const nextLayer = (existingLayers.length > 0 ? Math.max(...existingLayers) : 0) + 1;
      this.newRecord['rack'] = this.getOptionsForKey('rack')[0] || 'RACK-01';
      this.newRecord['layerCode'] = `LAYER-${nextLayer.toString().padStart(2, '0')}`;
      this.newRecord['type'] = nextLayer === 1 ? 'Ground Pallet Tier' : nextLayer === 2 ? 'Chill Shelf Tier' : 'Multi-Level Bin Tier';
      this.newRecord['length_m'] = 3.6;
      this.newRecord['width_m'] = 1.0;
      this.newRecord['height_m'] = 1.8;
      this.newRecord['volume_m3'] = 6.48;
      this.newRecord['max_weight_capacity_kg'] = 3000;
      this.newRecord['total_capacity_units'] = 150;
      this.newRecord['heightMeters'] = `${(1.2 * nextLayer).toFixed(1)}m`;
      this.newRecord['status'] = 'Active';
    }

    // Auto-sequential code pre-population for Locators / Bins
    if (this.activeScreenId === 'locators') {
      const existingBins = (this.records['locators'] || []).map((l) => this.extractSequenceNumber(l.code)).filter((n): n is number => n !== null);
      const nextBin = (existingBins.length > 0 ? Math.max(...existingBins) : 0) + 1;
      this.newRecord['layer'] = this.getOptionsForKey('layer')[0] || 'LAYER-01';
      this.newRecord['code'] = `BIN-${nextBin.toString().padStart(2, '0')}`;
      this.newRecord['subinventory'] = this.getOptionsForKey('subinventory')[0] || 'CHILL-01';
      this.newRecord['length_m'] = 1.2;
      this.newRecord['width_m'] = 1.0;
      this.newRecord['height_m'] = 1.8;
      this.newRecord['volume_m3'] = 2.16;
      this.newRecord['max_weight_kg'] = 1000;
      this.newRecord['capacity_units'] = 50;
      this.newRecord['capacityUnits'] = 50;
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'poApprovalMatrix') {
      const nextLevel = (this.records['poApprovalMatrix']?.length || 0) + 1;
      this.newRecord['ruleCode'] = `PO-APPR-T${nextLevel}`;
      this.newRecord['level'] = nextLevel;
      this.newRecord['minAmount'] = 0;
      this.newRecord['maxAmount'] = 100000;
      this.newRecord['approverRole'] = 'Warehouse Manager';
      this.newRecord['site'] = 'All Sites';
      this.newRecord['autoApprovalAllowed'] = 'No';
      this.newRecord['slaHours'] = 24;
      this.newRecord['description'] = `Tier ${nextLevel}: Standard approval threshold`;
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'locationHierarchy') {
      // Find next sequential bin letter
      const existingLetters = (this.records['locationHierarchy'] || [])
        .map((h) => {
          const parts = (h.locatorCode || '').split('.');
          return parts.length === 6 ? this.extractSequenceLetter(parts[5]) : null;
        })
        .filter((n): n is number => n !== null);
      const nextLetterNum = (existingLetters.length > 0 ? Math.max(...existingLetters) : 0) + 1;
      const nextLetter = String.fromCharCode(96 + Math.min(26, nextLetterNum));

      this.segmentAisle = '01';
      this.segmentBay = '02';
      this.segmentStorageLine = 'SL1';
      this.segmentRack = 'R01';
      this.segmentLayer = 'L01';
      this.segmentBin = nextLetter;
      this.coordX = '10.5';
      this.coordY = '4.2';
      this.coordZ = '1.8';
      this.updateHierarchyLocatorCode();
      this.updateHierarchyCoordXYZ();
      if (!this.newRecord['outerLpn']) this.newRecord['outerLpn'] = `TOTE-99${nextLetterNum.toString().padStart(2, '0')}`;
      if (!this.newRecord['innerLpn']) this.newRecord['innerLpn'] = `BAG-00${nextLetterNum.toString().padStart(2, '0')}`;
      if (!this.newRecord['itemSku']) this.newRecord['itemSku'] = 'VIAL-101 (Vaccine 5ml)';
      if (!this.newRecord['serialNumber']) this.newRecord['serialNumber'] = `SN-882${nextLetterNum.toString().padStart(2, '0')}`;
    }

    if (this.activeScreenId === 'deviceSpatialMappings') {
      const nextNum = (this.records['deviceSpatialMappings']?.length || 0) + 1;
      this.newRecord['deviceId'] = `PRN-DEV-0${nextNum}`;
      this.newRecord['deviceName'] = `Network Hardware Device 0${nextNum}`;
      this.newRecord['deviceType'] = 'PRINTER';
      this.newRecord['subinventoryCode'] = this.getOptionsForKey('subinventory')[0] || 'COLD_ZONE';
      this.newRecord['locatorCode'] = '';
      this.newRecord['printMode'] = 'RAW_SOCKET';
      this.newRecord['ipAddress'] = '192.168.10.45';
      this.newRecord['port'] = 9100;
      this.newRecord['spoolerDirectory'] = 'C:\\WMS\\Spooler\\Pending';
      this.newRecord['protocol'] = 'RAW_SOCKET_ZPL';
      this.newRecord['isDefault'] = 'Yes';
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'flowLabelAssignments') {
      this.newRecord['businessMilestone'] = 'ON_RECEIPT';
      this.newRecord['flowName'] = 'Inbound Compliance Label Flow';
      this.newRecord['formatCode'] = 'COLD-LPN-01';
      this.newRecord['preferredPrintMode'] = 'RAW_SOCKET';
      this.newRecord['xmlRootFormatName'] = 'COLD_LPN_FORMAT';
      this.newRecord['subinventoryFilter'] = '';
      this.newRecord['targetPrinterType'] = 'PRINTER';
      this.newRecord['isActive'] = 'Yes';
    }

    if (this.activeScreenId === 'deviceSessions') {
      this.newRecord['userName'] = 'operator_01';
      this.newRecord['userRole'] = 'Forklift Operator';
      this.newRecord['terminalIdentifier'] = 'RF-GUN-01';
      this.newRecord['assignedEquipmentCode'] = 'FL-01';
      this.newRecord['currentSubinventory'] = 'COLD_ZONE';
      this.newRecord['loginTimestamp'] = new Date().toISOString().replace('T', ' ').substring(0, 19);
      this.newRecord['isActive'] = 'Yes';
    }

    if (this.activeScreenId === 'wmsRules') {
      this.ruleActiveTab = 'restrictions';
      this.newRecord['ruleCode'] = 'RULE-' + Math.floor(1000 + Math.random() * 8999);
      this.newRecord['name'] = 'FEFO Cold Chain Allocation';
      this.newRecord['strategyType'] = 'OUTBOUND_ALLOCATION';
      this.newRecord['priority'] = 10;
      this.newRecord['sortCriteriaPrimary'] = 'FEFO';
      this.newRecord['sortCriteriaSecondary'] = 'PICK_PATH_ASC';
      this.newRecord['consistencyConstraint'] = 'SINGLE_LOT_ONLY';
      this.newRecord['zoneRestriction'] = 'CHILL-01';
      this.newRecord['requiredTemperatureMin'] = -25.0;
      this.newRecord['requiredTemperatureMax'] = -18.0;
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'strategyAssignment') {
      this.newRecord['assignmentCode'] = 'ASGN-' + Math.floor(1000 + Math.random() * 8999);
      this.newRecord['priority'] = 10;
      this.newRecord['customerTier'] = 'TIER_1_ENTERPRISE';
      this.newRecord['itemCategory'] = 'FROZEN_PERISHABLE';
      this.newRecord['orderType'] = 'COMMERCIAL_OUTBOUND';
      this.newRecord['strategyCode'] = 'STRAT-TIER1-FEFO';
      this.newRecord['site'] = 'CFS Bhiwandi';
      this.newRecord['description'] = 'Priority allocation for enterprise frozen goods';
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'containerItem') {
      this.newRecord['skuCode'] = 'SKU-FZ-MEAT-01';
      this.newRecord['containerBoxCode'] = 'BOX_MED_02';
      this.newRecord['maxUnitsPerContainer'] = 12;
      this.newRecord['uom'] = 'CS';
      this.newRecord['remarks'] = 'Standard max units per container';
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'cartonGroups') {
      this.newRecord['groupCode'] = 'CUST_A_PACK';
      this.newRecord['groupName'] = 'Customer Packaging Group';
      this.newRecord['allowedBoxCodes'] = 'BOX_SMALL_01,BOX_MED_02';
      this.newRecord['description'] = 'Allowed carton sizes for this group';
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'cartonizationRules') {
      this.newRecord['ruleCode'] = 'CRULE-' + Math.floor(1000 + Math.random() * 8999);
      this.newRecord['ruleName'] = 'Customer Tier 1 Carton Rule';
      this.newRecord['priority'] = 1;
      this.newRecord['targetBoxCode'] = 'BOX_MED_02';
      this.newRecord['customerName'] = 'Reliance Retail';
      this.newRecord['carrier'] = 'Universal';
      this.newRecord['orderType'] = 'Universal';
      this.newRecord['maxWeightKg'] = 25;
      this.newRecord['status'] = 'Active';
    }

    if (this.activeScreenId === 'boxMasters') {
      this.newRecord['boxTypeCode'] = 'BOX_CUSTOM_01';
      this.newRecord['description'] = 'Custom Shipping Box';
      this.newRecord['lengthM'] = 0.40;
      this.newRecord['widthM'] = 0.30;
      this.newRecord['heightM'] = 0.25;
      this.newRecord['maxWeightCapacityKg'] = 20.0;
      this.newRecord['tareWeightKg'] = 1.0;
      this.newRecord['status'] = 'Active';
    }

    this.showCreateModal = true;
  }

  openEditModal(record: any): void {
    this.editingRecord = record;
    this.newRecord = { ...record };
    this.validationErrorMessage = '';
    if (this.activeScreenId === 'wmsRules') {
      this.ruleActiveTab = 'restrictions';
      if (!this.newRecord['sortCriteriaPrimary']) this.newRecord['sortCriteriaPrimary'] = record.sortCriteria || 'FIFO';
      if (!this.newRecord['consistencyConstraint']) this.newRecord['consistencyConstraint'] = 'SINGLE_LOT_ONLY';
    }
    if (this.activeScreenId === 'strategyAssignment') {
      if (!this.newRecord['strategyCode']) this.newRecord['strategyCode'] = record.strategy || 'STRAT-TIER1-FEFO';
    }

    if (this.newRecord['isDefault'] === true) this.newRecord['isDefault'] = 'Yes';
    if (this.newRecord['isDefault'] === false) this.newRecord['isDefault'] = 'No';
    if (this.newRecord['isActive'] === true) this.newRecord['isActive'] = 'Yes';
    if (this.newRecord['isActive'] === false) this.newRecord['isActive'] = 'No';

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

  showHierarchyAuditModal = false;
  auditReport: HierarchyValidationReport | null = null;
  auditLoading = false;

  calculateSetupVolume(): void {
    const l = Number(this.newRecord['length_m']) || 0;
    const w = Number(this.newRecord['width_m']) || 0;
    const h = Number(this.newRecord['height_m']) || 0;
    this.newRecord['volume_m3'] = Number((l * w * h).toFixed(4));
  }

  validateHierarchicalDimensionsAndCapacity(screenId: string, record: any): { valid: boolean; message: string } {
    const l = Number(record['length_m']) || 0;
    const w = Number(record['width_m']) || 0;
    const h = Number(record['height_m']) || 0;
    const vol = Number(record['volume_m3']) || (l * w * h);

    // 1. Stock Locators (Bins) validation against Rack Layers
    if (screenId === 'locators') {
      const capUnits = Number(record['capacityUnits'] || record['capacity_units']) || 0;
      const weight = Number(record['max_weight_kg']) || 0;

      const layers = this.records['rackLayers'] || [];
      if (layers.length > 0) {
        const defaultLayer = layers[0];
        const layerL = Number(defaultLayer.length_m) || 3.6;
        const layerW = Number(defaultLayer.width_m) || 1.0;
        const layerH = Number(defaultLayer.height_m) || 1.8;
        const layerCap = Number(defaultLayer.total_capacity_units) || 150;
        const layerWeight = Number(defaultLayer.max_weight_capacity_kg) || 3000;

        if (l > layerL) {
          return { valid: false, message: `Dimensional Error: Bin length (${l}m) cannot exceed Tier/Layer length (${layerL}m).` };
        }
        if (w > layerW) {
          return { valid: false, message: `Dimensional Error: Bin width (${w}m) cannot exceed Tier/Layer width (${layerW}m).` };
        }
        if (h > layerH) {
          return { valid: false, message: `Dimensional Error: Bin height (${h}m) cannot exceed Tier/Layer clear height (${layerH}m).` };
        }
        if (capUnits > layerCap) {
          return { valid: false, message: `Capacity Error: Bin capacity (${capUnits} units) cannot exceed Tier/Layer total capacity (${layerCap} units).` };
        }
        if (weight > layerWeight) {
          return { valid: false, message: `Weight Capacity Error: Bin max load (${weight} kg) cannot exceed Tier/Layer max capacity (${layerWeight} kg).` };
        }

        // Sum of all sibling bins
        const otherBins = (this.records['locators'] || []).filter(b => !this.editingRecord || b.id !== this.editingRecord.id);
        const sumLen = otherBins.reduce((acc, b) => acc + (Number(b.length_m) || 0), 0) + l;
        const sumCap = otherBins.reduce((acc, b) => acc + (Number(b.capacityUnits || b.capacity_units) || 0), 0) + capUnits;

        if (sumLen > layerL) {
          return { valid: false, message: `Strict Summation Error: Sum of bin lengths (${sumLen.toFixed(2)}m) exceeds shelf length (${layerL}m). Total bins side-by-side cannot overflow the tier length.` };
        }
        if (sumCap > layerCap) {
          return { valid: false, message: `Strict Summation Error: Sum of bin capacities (${sumCap} units) exceeds Layer capacity limit (${layerCap} units).` };
        }
      }
    }

    // 2. Rack Layers validation against Aisles & Racks
    if (screenId === 'rackLayers') {
      const capUnits = Number(record['total_capacity_units']) || 0;
      const racks = this.records['aisleRacks'] || [];
      if (racks.length > 0) {
        const defaultRack = racks[0];
        const rackH = Number(defaultRack.height_m) || 8.0;
        const rackCap = Number(defaultRack.total_capacity_units) || 600;

        if (h > rackH) {
          return { valid: false, message: `Dimensional Error: Layer tier height (${h}m) cannot exceed total Rack height (${rackH}m).` };
        }

        const otherLayers = (this.records['rackLayers'] || []).filter(lItem => !this.editingRecord || lItem.id !== this.editingRecord.id);
        const sumHeight = otherLayers.reduce((acc, lItem) => acc + (Number(lItem.height_m) || 0), 0) + h;
        const sumCap = otherLayers.reduce((acc, lItem) => acc + (Number(lItem.total_capacity_units) || 0), 0) + capUnits;

        if (sumHeight > rackH) {
          return { valid: false, message: `Strict Summation Error: Sum of layer tier heights (${sumHeight.toFixed(2)}m) exceeds total Rack height (${rackH}m).` };
        }
        if (sumCap > rackCap) {
          return { valid: false, message: `Strict Summation Error: Sum of layer capacities (${sumCap} units) exceeds total Rack capacity (${rackCap} units).` };
        }
      }
    }

    // 3. Aisles & Racks validation against Zones
    if (screenId === 'aisleRacks') {
      const capUnits = Number(record['total_capacity_units']) || 0;
      const zones = this.records['zones'] || [];
      if (zones.length > 0) {
        const defaultZone = zones[0];
        const zoneCap = Number(defaultZone.total_capacity_units) || 5000;
        const zoneVol = Number(defaultZone.volume_m3) || 3000;

        const otherRacks = (this.records['aisleRacks'] || []).filter(r => !this.editingRecord || r.id !== this.editingRecord.id);
        const sumCap = otherRacks.reduce((acc, r) => acc + (Number(r.total_capacity_units) || 0), 0) + capUnits;
        const sumVol = otherRacks.reduce((acc, r) => acc + (Number(r.volume_m3) || 0), 0) + vol;

        if (sumCap > zoneCap) {
          return { valid: false, message: `Strict Summation Error: Sum of rack capacities (${sumCap} units) exceeds parent Zone capacity (${zoneCap} units).` };
        }
        if (sumVol > zoneVol) {
          return { valid: false, message: `Strict Summation Error: Sum of rack volumes (${sumVol.toFixed(2)}m³) exceeds Zone volume (${zoneVol}m³).` };
        }
      }
    }

    return { valid: true, message: '' };
  }

  runHierarchyAudit(): void {
    this.auditLoading = true;
    this.http.get<HierarchyValidationReport>('/api/v1/location-master/validate-hierarchy').subscribe({
      next: (res) => {
        this.auditReport = res;
        this.auditLoading = false;
        this.showHierarchyAuditModal = true;
      },
      error: () => {
        // Fallback local client audit calculation
        const issues: HierarchyValidationIssue[] = [];
        const zones = this.records['zones'] || [];
        const racks = this.records['aisleRacks'] || [];
        const layers = this.records['rackLayers'] || [];
        const bins = this.records['locators'] || [];

        const sumBinCap = bins.reduce((a, b) => a + (Number(b.capacityUnits || b.capacity_units) || 0), 0);
        const firstLayer = layers[0];
        if (firstLayer && sumBinCap > (Number(firstLayer.total_capacity_units) || 150)) {
          issues.push({
            level: 'Layer',
            id: firstLayer.id,
            code: firstLayer.layerCode,
            rule: 'Capacity Units Summation',
            expected: Number(firstLayer.total_capacity_units) || 150,
            actual: sumBinCap,
            message: `Layer ${firstLayer.layerCode}: Sum of bin capacities (${sumBinCap} units) exceeds layer capacity limit (${firstLayer.total_capacity_units} units)`
          });
        }

        this.auditReport = {
          success: true,
          totalZones: zones.length,
          totalRacks: racks.length,
          totalLayers: layers.length,
          totalBins: bins.length,
          isValid: issues.length === 0,
          discrepancyCount: issues.length,
          issues
        };
        this.auditLoading = false;
        this.showHierarchyAuditModal = true;
      }
    });
  }

  saveRecord(): void {
    this.validationErrorMessage = '';

    if (!this.records[this.activeScreenId]) {
      this.records[this.activeScreenId] = [];
    }

    if (this.activeScreenId === 'locationHierarchy') {
      this.updateHierarchyLocatorCode();
      this.updateHierarchyCoordXYZ();
    }

    // 1. RUN SEQUENTIAL LOCATION NAMING VALIDATION
    const seqValidation = this.validateSequentialLocationNaming(this.activeScreenId, this.newRecord);
    if (!seqValidation.valid) {
      this.validationErrorMessage = seqValidation.message;
      return;
    }

    // 2. RUN STRICT HIERARCHICAL DIMENSIONS AND CAPACITY VALIDATION
    const dimValidation = this.validateHierarchicalDimensionsAndCapacity(this.activeScreenId, this.newRecord);
    if (!dimValidation.valid) {
      this.validationErrorMessage = dimValidation.message;
      return;
    }

    if (this.activeScreenId === 'poApprovalMatrix') {
      const rulePayload = {
        ruleCode: this.newRecord['ruleCode'] || `PO-APPR-T${this.newRecord['level'] || 1}`,
        level: Number(this.newRecord['level']) || 1,
        minAmount: Number(this.newRecord['minAmount']) || 0,
        maxAmount: Number(this.newRecord['maxAmount']) || 0,
        approverRole: this.newRecord['approverRole'] || 'Warehouse Manager',
        site: this.newRecord['site'] || 'All Sites',
        autoApprovalAllowed: this.newRecord['autoApprovalAllowed'] === 'Yes' || this.newRecord['autoApprovalAllowed'] === true,
        slaHours: Number(this.newRecord['slaHours']) || 24,
        description: this.newRecord['description'] || '',
        status: (this.newRecord['status'] as 'Active' | 'Inactive') || 'Active',
      };
      if (this.editingRecord) {
        this.wmsService.updatePoApprovalRule({
          ...rulePayload,
          id: this.editingRecord.id,
        });
      } else {
        this.wmsService.addPoApprovalRule(rulePayload);
      }
      this.showCreateModal = false;
      this.editingRecord = null;
      return;
    }

    let savedItem: any;
    if (this.editingRecord) {
      savedItem = { ...this.newRecord, id: this.editingRecord.id };
    } else {
      const newId = String(Date.now());
      savedItem = { id: newId, ...this.newRecord };
    }

    if (this.activeScreenId === 'subinventories') {
      savedItem.organizationId = this.newRecord['organization'] || 'WH-NEW-01';
      savedItem.locatorControlType = this.newRecord['locatorControlType'] || (this.newRecord['locatorControlled'] === 'No' ? 'NONE' : 'PRESPECIFIED');
      savedItem.locatorControlled = savedItem.locatorControlType === 'NONE' ? 'No' : 'Yes';
      savedItem.defaultLocatorId = this.newRecord['defaultLocatorId'] || '';
      savedItem.pickingOrder = Number(this.newRecord['pickingOrder']) || 10;
      savedItem.allowNegativeBalance = this.newRecord['allowNegativeBalance'] === true || this.newRecord['allowNegativeBalance'] === 'Yes';
    } else if (this.activeScreenId === 'zones') {
      savedItem.subinventoryId = this.newRecord['subinventory'] || 'CHILL-01';
    } else if (this.activeScreenId === 'aisleRacks') {
      savedItem.zoneStorageLineId = this.newRecord['zone'] || 'ZN-CHILL';
    } else if (this.activeScreenId === 'rackLayers') {
      savedItem.aisleRackId = this.newRecord['rack'] || 'AR-01';
    } else if (this.activeScreenId === 'locators') {
      savedItem.rackLayerId = this.newRecord['layer'] || 'RL-01';
    } else if (this.activeScreenId === 'deviceSpatialMappings') {
      savedItem.isDefault = this.newRecord['isDefault'] === 'Yes' || this.newRecord['isDefault'] === true;
      savedItem.port = Number(this.newRecord['port']) || 9100;
      savedItem.deviceType = this.newRecord['deviceType'] || 'PRINTER';
      savedItem.protocol = this.newRecord['protocol'] || 'RAW_SOCKET_ZPL';
      savedItem.status = this.newRecord['status'] || 'Active';
    } else if (this.activeScreenId === 'flowLabelAssignments') {
      savedItem.isActive = this.newRecord['isActive'] === 'Yes' || this.newRecord['isActive'] === true;
      savedItem.businessMilestone = this.newRecord['businessMilestone'] || 'ON_RECEIPT';
      savedItem.targetPrinterType = this.newRecord['targetPrinterType'] || 'PRINTER';
    } else if (this.activeScreenId === 'deviceSessions') {
      savedItem.isActive = this.newRecord['isActive'] === 'Yes' || this.newRecord['isActive'] === true;
    }

    const currentList = this.records[this.activeScreenId] || [];
    const existingIndex = currentList.findIndex(r => String(r.id) === String(savedItem.id));
    if (existingIndex > -1) {
      currentList[existingIndex] = { ...savedItem };
    } else {
      currentList.push(savedItem);
    }
    this.records[this.activeScreenId] = [...currentList];

    if (this.activeScreenId === 'wmsRules') {
      const rulePayload: any = {
        ruleId: this.editingRecord ? this.editingRecord.id : ('RULE-' + Date.now()),
        ruleCode: this.newRecord['ruleCode'] || ('RULE-' + (this.newRecord['name'] || 'CUSTOM').toUpperCase().replace(/\s+/g, '-')),
        ruleName: this.newRecord['name'] || this.newRecord['ruleName'] || 'Custom Rule',
        strategyType: this.newRecord['strategyType'] || 'OUTBOUND_ALLOCATION',
        priorityOrder: Number(this.newRecord['priority']) || 10,
        site: this.newRecord['site'] || 'CFS Bhiwandi',
        isActive: this.newRecord['status'] !== 'Inactive',
        sortCriteriaPrimary: this.newRecord['sortCriteriaPrimary'] || 'FIFO',
        sortCriteriaSecondary: this.newRecord['sortCriteriaSecondary'] || 'PICK_PATH_ASC',
        consistencyConstraint: this.newRecord['consistencyConstraint'] || 'SINGLE_LOT_ONLY',
        zoneRestriction: this.newRecord['zoneRestriction'] || '',
        requiredTemperatureMin: this.newRecord['requiredTemperatureMin'] != null ? Number(this.newRecord['requiredTemperatureMin']) : null,
        requiredTemperatureMax: this.newRecord['requiredTemperatureMax'] != null ? Number(this.newRecord['requiredTemperatureMax']) : null
      };
      this.apiService.savePickingRule(rulePayload).then(() => {
        this.loadPickingRulesAndStrategies();
      }).catch(err => console.error('Error saving picking rule:', err));
    } else if (this.activeScreenId === 'strategyAssignment') {
      const asgnPayload: any = {
        id: this.editingRecord ? this.editingRecord.id : ('ASGN-' + Date.now()),
        assignmentCode: this.newRecord['assignmentCode'] || ('ASGN-' + Math.floor(1000 + Math.random() * 8999)),
        priority: Number(this.newRecord['priority']) || 10,
        customerTier: this.newRecord['customerTier'] || 'ALL',
        itemCategory: this.newRecord['itemCategory'] || 'ALL',
        orderType: this.newRecord['orderType'] || 'ALL',
        strategyId: this.newRecord['strategyId'] || 'STRAT-01',
        strategyCode: this.newRecord['strategyCode'] || this.newRecord['strategy'] || 'STRAT-TIER1-FEFO',
        site: this.newRecord['site'] || 'CFS Bhiwandi',
        description: this.newRecord['description'] || ''
      };
      this.apiService.saveStrategyAssignment(asgnPayload).then(() => {
        this.loadPickingRulesAndStrategies();
      }).catch(err => console.error('Error saving strategy assignment:', err));
    } else if (this.activeScreenId === 'containerItem') {
      const relPayload: any = {
        id: this.editingRecord ? this.editingRecord.id : ('CLR-' + Date.now()),
        skuCode: this.newRecord['skuCode'] || this.newRecord['item'] || 'SKU-FZ-MEAT-01',
        containerBoxCode: this.newRecord['containerBoxCode'] || this.newRecord['container'] || 'BOX_MED_02',
        maxUnitsPerContainer: Number(this.newRecord['maxUnitsPerContainer'] || this.newRecord['maxQty']) || 12,
        uom: this.newRecord['uom'] || 'CS',
        remarks: this.newRecord['remarks'] || '',
        isActive: this.newRecord['status'] !== 'Inactive'
      };
      this.apiService.saveContainerLoadRelationship(relPayload).then(() => {
        this.loadCartonizationData();
      }).catch(err => console.error('Error saving container load relationship:', err));
    } else if (this.activeScreenId === 'cartonGroups') {
      const grpPayload: any = {
        id: this.editingRecord ? this.editingRecord.id : ('CGRP-' + Date.now()),
        groupCode: this.newRecord['groupCode'] || ('GRP-' + Date.now()),
        groupName: this.newRecord['groupName'] || 'New Carton Group',
        allowedBoxCodes: this.newRecord['allowedBoxCodes'] || 'BOX_SMALL_01,BOX_MED_02',
        description: this.newRecord['description'] || '',
        isActive: this.newRecord['status'] !== 'Inactive'
      };
      this.apiService.saveCartonGroup(grpPayload).then(() => {
        this.loadCartonizationData();
      }).catch(err => console.error('Error saving carton group:', err));
    } else if (this.activeScreenId === 'cartonizationRules') {
      const rulePayload: any = {
        id: this.editingRecord ? this.editingRecord.id : ('CRULE-' + Date.now()),
        ruleCode: this.newRecord['ruleCode'] || ('CRULE-' + Date.now()),
        ruleName: this.newRecord['ruleName'] || 'Custom Cartonization Rule',
        priority: Number(this.newRecord['priority']) || 10,
        targetBoxCode: this.newRecord['targetBoxCode'] || null,
        customerName: this.newRecord['customerName'] || null,
        carrier: this.newRecord['carrier'] || null,
        orderType: this.newRecord['orderType'] || null,
        maxWeightKg: this.newRecord['maxWeightKg'] != null ? Number(this.newRecord['maxWeightKg']) : null,
        isActive: this.newRecord['status'] !== 'Inactive'
      };
      this.apiService.saveCartonizationRule(rulePayload).then(() => {
        this.loadCartonizationData();
      }).catch(err => console.error('Error saving cartonization rule:', err));
    } else if (this.activeScreenId === 'boxMasters') {
      const boxPayload: any = {
        id: this.editingRecord ? this.editingRecord.id : ('BOX-' + Date.now()),
        boxTypeCode: this.newRecord['boxTypeCode'] || ('BOX_' + Date.now()),
        description: this.newRecord['description'] || 'Custom Shipping Carton',
        lengthM: Number(this.newRecord['lengthM']) || 0.4,
        widthM: Number(this.newRecord['widthM']) || 0.3,
        heightM: Number(this.newRecord['heightM']) || 0.25,
        maxWeightCapacityKg: Number(this.newRecord['maxWeightCapacityKg']) || 25,
        tareWeightKg: Number(this.newRecord['tareWeightKg']) || 1.2,
        isActive: this.newRecord['status'] !== 'Inactive'
      };
      this.apiService.saveCartonBoxMaster(boxPayload).then(() => {
        this.loadCartonizationData();
      }).catch(err => console.error('Error saving box master:', err));
    }

    this.wmsService.saveMasterSetupRecord(this.activeScreenId, savedItem);
    this.showCreateModal = false;
    this.editingRecord = null;
  }

  deleteRecord(id: string): void {
    if (this.activeScreenId === 'wmsRules') {
      if (!confirm('Are you sure you want to delete this Picking Rule?')) return;
      this.apiService.deletePickingRule(id).then(() => {
        this.loadPickingRulesAndStrategies();
      }).catch(e => console.warn(e));
    } else if (this.activeScreenId === 'strategyAssignment') {
      if (!confirm('Are you sure you want to delete this Strategy Assignment?')) return;
      this.apiService.deleteStrategyAssignment(id).then(() => {
        this.loadPickingRulesAndStrategies();
      }).catch(e => console.warn(e));
    }
    if (this.activeScreenId === 'containerItem') {
      if (!confirm('Are you sure you want to delete this Container-Load Relationship?')) return;
      this.apiService.deleteContainerLoadRelationship(id).then(() => {
        this.loadCartonizationData();
      }).catch(e => console.warn(e));
    } else if (this.activeScreenId === 'cartonGroups') {
      if (!confirm('Are you sure you want to delete this Carton Group?')) return;
      this.apiService.deleteCartonGroup(id).then(() => {
        this.loadCartonizationData();
      }).catch(e => console.warn(e));
    } else if (this.activeScreenId === 'cartonizationRules') {
      if (!confirm('Are you sure you want to delete this Cartonization Rule?')) return;
      this.apiService.deleteCartonizationRule(id).then(() => {
        this.loadCartonizationData();
      }).catch(e => console.warn(e));
    } else if (this.activeScreenId === 'boxMasters') {
      if (!confirm('Are you sure you want to delete this Carton Box Master?')) return;
      this.apiService.deleteCartonBoxMaster(id).then(() => {
        this.loadCartonizationData();
      }).catch(e => console.warn(e));
    }

    if (this.activeScreenId === 'poApprovalMatrix') {
      if (confirm('Are you sure you want to delete this PO Approval Matrix rule?')) {
        this.wmsService.deletePoApprovalRule(id);
      }
      return;
    }
    if (this.activeScreenId === 'deviceSpatialMappings') {
      if (!confirm('Are you sure you want to delete this hardware device mapping?')) return;
    }
    if (this.activeScreenId === 'flowLabelAssignments') {
      if (!confirm('Are you sure you want to delete this milestone label assignment?')) return;
    }
    if (this.records[this.activeScreenId]) {
      this.records[this.activeScreenId] = this.records[this.activeScreenId].filter((r) => String(r.id) !== String(id));
    }
    this.wmsService.deleteMasterSetupRecord(this.activeScreenId, id);
  }

  // -------------------------------------------------------------------------
  // Hardware Print Test Station (WMS 3-Mode Gateway)
  // -------------------------------------------------------------------------
  showTestPrintDialog = false;
  testPrintLoading = false;
  testPrintSelectedPrinter: any = null;
  testPrintMilestone: string = 'ON_RECEIPT';
  testPrintCopies: number = 1;
  testPrintSimulateOnly: boolean = false;
  testPrintPayloadRaw: string = '';
  testPrintResult: any = null;

  openTestPrint(printer: any): void {
    this.testPrintSelectedPrinter = printer;
    this.testPrintResult = null;
    this.testPrintCopies = 1;
    this.testPrintSimulateOnly = false;

    if (printer.printMode === 'XML_FILE_DROP') {
      this.testPrintMilestone = 'CARTON_PACK';
    } else if (printer.printMode === 'XML_DIRECT_SOCKET') {
      this.testPrintMilestone = 'DISPATCH';
    } else {
      this.testPrintMilestone = 'ON_RECEIPT';
    }

    this.updateTestPayloadPreview();
    this.showTestPrintDialog = true;
  }

  updateTestPayloadPreview(): void {
    if (this.testPrintMilestone === 'CARTON_PACK') {
      this.testPrintPayloadRaw = JSON.stringify(
        {
          TRACKING_NO: 'FX-' + Math.floor(100000000 + Math.random() * 900000000),
          CARRIER: 'FedEx Cold-Chain Logistics',
          DESTINATION: 'North Zone Distribution Hub',
          CARTON_ID: 'CTN-2026-' + Math.floor(1000 + Math.random() * 9000),
          QTY: '24',
        },
        null,
        2
      );
    } else if (this.testPrintMilestone === 'DISPATCH') {
      this.testPrintPayloadRaw = JSON.stringify(
        {
          BOL_NUMBER: 'BOL-CFS-' + Math.floor(10000 + Math.random() * 90000),
          VEHICLE_NO: 'MH-04-CZ-7721',
          SEAL_NO: 'SEAL-SECURE-9901',
          CARRIER: 'Apex Cold 3PL',
        },
        null,
        2
      );
    } else {
      this.testPrintPayloadRaw = JSON.stringify(
        {
          LPN_NUMBER: 'LPN-' + Math.floor(1000000 + Math.random() * 9000000),
          SKU_CODE: 'SKU-FROZEN-880',
          LOT_NO: 'LOT-2026-B1',
          QTY: '50',
          UOM: 'CASE',
          LOCATOR: this.testPrintSelectedPrinter?.locatorCode || 'STAGE-DOCK-1',
          TEMP_ZONE: '-18°C Deep Frozen',
        },
        null,
        2
      );
    }
  }

  async dispatchTestPrint(): Promise<void> {
    if (!this.testPrintSelectedPrinter) return;
    this.testPrintLoading = true;
    this.testPrintResult = null;

    try {
      let parsedVars: Record<string, string> = {};
      try {
        parsedVars = JSON.parse(this.testPrintPayloadRaw);
      } catch {
        parsedVars = { DATA: this.testPrintPayloadRaw };
      }

      const payload = {
        printerId: this.testPrintSelectedPrinter.deviceId || this.testPrintSelectedPrinter.id,
        subinventoryCode: this.testPrintSelectedPrinter.subinventoryCode,
        locatorCode: this.testPrintSelectedPrinter.locatorCode,
        businessMilestone: this.testPrintMilestone,
        variableData: parsedVars,
        copies: this.testPrintCopies || 1,
        simulateOnly: this.testPrintSimulateOnly,
      };

      const result = await this.apiService.executeDevicePrint(payload);
      this.testPrintResult = result;
    } catch (err: any) {
      this.testPrintResult = {
        success: false,
        message: err?.message || 'Error dispatching print test job.',
      };
    } finally {
      this.testPrintLoading = false;
    }
  }
}

