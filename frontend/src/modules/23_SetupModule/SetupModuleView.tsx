import React, { useState, useEffect, useMemo } from 'react';
import {
  Warehouse,
  Package,
  Users,
  Printer,
  Route,
  Inbox,
  Send,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  Check,
  Sliders,
  Database,
  RefreshCw,
} from 'lucide-react';
import { fetchApiData, createApiRecord, updateApiRecord, deleteApiRecord } from '../../services/api';

/* ============================================================
   TYPES & CONFIGURATIONS
   ============================================================ */

export interface FieldConfig {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox' | 'number';
  required?: boolean;
  options?: string[];
  placeholder?: string;
  derived?: string;
}

export interface ScreenConfig {
  title: string;
  subtitle: string | null;
  idKey?: string;
  single?: boolean;
  matrix?: boolean;
  ruleEngine?: boolean;
  twoTab?: boolean;
  columns?: [string, string][];
  fields?: FieldConfig[];
  seed?: any;
  rows?: string[];
  cols?: string[];
  seedGrid?: Record<string, string[]>;
  ruleTypes?: string[];
  seedByType?: Record<string, any[]>;
  tabs?: {
    key: string;
    label: string;
    idKey: string;
    columns: [string, string][];
    fields: FieldConfig[];
    seed: any[];
  }[];
}

const CONFIGS: Record<string, ScreenConfig> = {
  organizations: {
    title: 'Organizations',
    subtitle: 'Define Warehouses',
    idKey: 'code',
    columns: [
      ['code', 'Code'],
      ['name', 'Name'],
      ['timezone', 'Timezone'],
      ['wmsEnabled', 'WMS Enabled'],
    ],
    fields: [
      { key: 'code', label: 'Organization Code', type: 'text', required: true },
      { key: 'name', label: 'Organization Name', type: 'text', required: true },
      { key: 'address', label: 'Address', type: 'textarea' },
      { key: 'timezone', label: 'Timezone', type: 'select', options: ['IST (UTC+5:30)', 'UTC', 'EST', 'PST'] },
      { key: 'wmsEnabled', label: 'WMS Enabled', type: 'checkbox' },
    ],
    seed: [
      { id: '1', code: 'CFS-DEL', name: 'Delhi Cold Chain CFS', address: 'Dadri, UP', timezone: 'IST (UTC+5:30)', wmsEnabled: true },
      { id: '2', code: '3PL-MUM', name: 'Mumbai 3PL Facility', address: 'JNPT, Mumbai', timezone: 'IST (UTC+5:30)', wmsEnabled: true },
    ],
  },

  orgParameters: {
    title: 'Organization Parameters',
    subtitle: 'Warehouse Setup — per-org WMS settings',
    single: true,
    fields: [
      { key: 'org', label: 'Organization', type: 'select', options: ['CFS-DEL', '3PL-MUM'], required: true },
      { key: 'defaultCostGroup', label: 'Default Cost Group', type: 'text' },
      { key: 'lpnPrefix', label: 'LPN Number Prefix', type: 'text' },
      { key: 'locatorControl', label: 'Locator Control', type: 'select', options: ['Prespecified', 'Dynamic Entry', 'None'] },
      { key: 'wmsEnabled', label: 'WMS Enabled Flag', type: 'checkbox' },
    ],
    seed: { org: 'CFS-DEL', defaultCostGroup: 'COLD-STD', lpnPrefix: 'LPN', locatorControl: 'Prespecified', wmsEnabled: true },
  },

  subinventories: {
    title: 'Subinventories',
    subtitle: 'Warehouse Setup',
    idKey: 'code',
    columns: [
      ['code', 'Code'],
      ['description', 'Description'],
      ['type', 'Type'],
      ['defaultCostGroup', 'Default Cost Group'],
    ],
    fields: [
      { key: 'code', label: 'Subinventory Code', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'text' },
      { key: 'type', label: 'Type', type: 'select', options: ['Storage', 'Receiving', 'Staging', 'Quarantine'] },
      { key: 'defaultCostGroup', label: 'Default Cost Group', type: 'text' },
      { key: 'locatorControlled', label: 'Locator Controlled', type: 'checkbox' },
    ],
    seed: [
      { id: '1', code: 'CHILL-01', description: 'Chiller Zone 1 (2–8°C)', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: true },
      { id: '2', code: 'FRZ-01', description: 'Freezer Zone 1 (-18°C)', type: 'Storage', defaultCostGroup: 'COLD-STD', locatorControlled: true },
      { id: '3', code: 'RCV-DOCK', description: 'Receiving Dock', type: 'Receiving', defaultCostGroup: '', locatorControlled: false },
    ],
  },

  locators: {
    title: 'Stock Locators',
    subtitle: 'Warehouse Setup',
    idKey: 'code',
    columns: [
      ['code', 'Locator Code'],
      ['subinventory', 'Subinventory'],
      ['capacityUnits', 'Capacity'],
      ['status', 'Status'],
    ],
    fields: [
      { key: 'code', label: 'Locator Code', type: 'text', required: true, placeholder: 'A-01-02-03' },
      { key: 'subinventory', label: 'Subinventory', type: 'select', options: ['CHILL-01', 'FRZ-01', 'RCV-DOCK'], required: true },
      { key: 'capacityUnits', label: 'Pallet Capacity', type: 'number' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive', 'Blocked'] },
    ],
    seed: [
      { id: '1', code: 'A-01-01-01', subinventory: 'CHILL-01', capacityUnits: 2, status: 'Active' },
      { id: '2', code: 'A-01-01-02', subinventory: 'CHILL-01', capacityUnits: 2, status: 'Active' },
      { id: '3', code: 'F-02-01-01', subinventory: 'FRZ-01', capacityUnits: 1, status: 'Active' },
    ],
  },

  dockStaging: {
    title: 'Dock Door ↔ Staging Lane',
    subtitle: 'Warehouse Setup — Associate Staging Lanes to Dock Door',
    idKey: 'dockDoor',
    columns: [
      ['dockDoor', 'Dock Door'],
      ['stagingLane', 'Staging Lane'],
      ['direction', 'Direction'],
    ],
    fields: [
      { key: 'dockDoor', label: 'Dock Door', type: 'text', required: true },
      { key: 'stagingLane', label: 'Staging Lane', type: 'text', required: true },
      { key: 'direction', label: 'Direction', type: 'select', options: ['Inbound', 'Outbound', 'Both'] },
    ],
    seed: [
      { id: '1', dockDoor: 'DOCK-01', stagingLane: 'STG-IN-A', direction: 'Inbound' },
      { id: '2', dockDoor: 'DOCK-02', stagingLane: 'STG-OUT-B', direction: 'Outbound' },
    ],
  },

  masterItems: {
    title: 'Master Items',
    subtitle: 'Material Setup',
    idKey: 'sku',
    columns: [
      ['sku', 'SKU'],
      ['description', 'Description'],
      ['uom', 'UOM'],
      ['lotControlled', 'Lot'],
      ['tempZone', 'Temp Zone'],
    ],
    fields: [
      { key: 'sku', label: 'Item / SKU Code', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'text', required: true },
      { key: 'uom', label: 'Primary UOM', type: 'select', options: ['EA', 'CS', 'PLT', 'KG'] },
      { key: 'tempZone', label: 'Temperature Zone', type: 'select', options: ['Ambient', 'Chilled 2–8°C', 'Frozen -18°C'] },
      { key: 'lotControlled', label: 'Lot Controlled', type: 'checkbox' },
      { key: 'serialControlled', label: 'Serial Controlled', type: 'checkbox' },
      { key: 'weightKg', label: 'Unit Weight (kg)', type: 'number' },
    ],
    seed: [
      { id: '1', sku: 'DAIRY-2KG', description: 'Cheese Block 2kg', uom: 'CS', tempZone: 'Chilled 2–8°C', lotControlled: true, serialControlled: false, weightKg: 2 },
      { id: '2', sku: 'FRZ-CHK-1KG', description: 'Frozen Chicken 1kg', uom: 'CS', tempZone: 'Frozen -18°C', lotControlled: true, serialControlled: false, weightKg: 1 },
    ],
  },

  materialStatus: {
    title: 'Material Status Definition',
    subtitle: 'Material Setup',
    idKey: 'code',
    columns: [
      ['code', 'Status Code'],
      ['description', 'Description'],
      ['allowPick', 'Allow Pick'],
      ['allowShip', 'Allow Ship'],
    ],
    fields: [
      { key: 'code', label: 'Status Code', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'text' },
      { key: 'allowPick', label: 'Allow Pick', type: 'checkbox' },
      { key: 'allowShip', label: 'Allow Ship', type: 'checkbox' },
      { key: 'allowReceive', label: 'Allow Receive', type: 'checkbox' },
    ],
    seed: [
      { id: '1', code: 'AVAILABLE', description: 'Available for use', allowPick: true, allowShip: true, allowReceive: true },
      { id: '2', code: 'QC-HOLD', description: 'Quality hold — cold chain excursion', allowPick: false, allowShip: false, allowReceive: true },
      { id: '3', code: 'EXPIRED', description: 'Past expiry date', allowPick: false, allowShip: false, allowReceive: false },
    ],
  },

  valueSets: {
    title: 'Value Sets & Values',
    subtitle: 'Material Setup — Lot / Serial Attributes',
    idKey: 'code',
    columns: [
      ['code', 'Value Set'],
      ['valueCount', '# Values'],
      ['format', 'Format'],
    ],
    fields: [
      { key: 'code', label: 'Value Set Code', type: 'text', required: true },
      { key: 'format', label: 'Format Type', type: 'select', options: ['Char', 'Number', 'Date'] },
      { key: 'values', label: 'Values (comma separated)', type: 'textarea', derived: 'values' },
    ],
    seed: [
      { id: '1', code: 'TEMP_EXCURSION_REASON', format: 'Char', values: ['Door left open', 'Reefer failure', 'Loading delay'] },
      { id: '2', code: 'QUALITY_GRADE', format: 'Char', values: ['Grade A', 'Grade B', 'Reject'] },
    ],
  },

  flexSegments: {
    title: 'Descriptive Flexfields Segments',
    subtitle: 'Material Setup',
    idKey: 'segmentName',
    columns: [
      ['segmentName', 'Segment Name'],
      ['valueSet', 'Value Set'],
      ['enabled', 'Enabled'],
    ],
    fields: [
      { key: 'segmentName', label: 'Segment Name', type: 'text', required: true },
      { key: 'valueSet', label: 'Value Set', type: 'select', options: ['TEMP_EXCURSION_REASON', 'QUALITY_GRADE'] },
      { key: 'enabled', label: 'Enabled', type: 'checkbox' },
    ],
    seed: [
      { id: '1', segmentName: 'Excursion Reason', valueSet: 'TEMP_EXCURSION_REASON', enabled: true },
      { id: '2', segmentName: 'Quality Grade', valueSet: 'QUALITY_GRADE', enabled: true },
    ],
  },

  flexContext: {
    title: 'Flexfield Context Mapping',
    subtitle: 'Material Setup',
    idKey: 'contextName',
    columns: [
      ['contextName', 'Context'],
      ['appliesTo', 'Applies To'],
      ['segment', 'Segment'],
    ],
    fields: [
      { key: 'contextName', label: 'Context Name', type: 'text', required: true },
      { key: 'appliesTo', label: 'Applies To (Item Category)', type: 'text' },
      { key: 'segment', label: 'Segment', type: 'select', options: ['Excursion Reason', 'Quality Grade'] },
    ],
    seed: [{ id: '1', contextName: 'COLD_CHAIN_ITEMS', appliesTo: 'Dairy / Frozen', segment: 'Quality Grade' }],
  },

  categories: {
    title: 'Categories',
    subtitle: 'Material Setup',
    idKey: 'code',
    columns: [
      ['code', 'Category Code'],
      ['description', 'Description'],
      ['categorySet', 'Category Set'],
    ],
    fields: [
      { key: 'code', label: 'Category Code', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'text' },
      { key: 'categorySet', label: 'Category Set', type: 'select', options: ['Storage Class', 'Handling Class'] },
    ],
    seed: [
      { id: '1', code: 'DAIRY', description: 'Dairy products', categorySet: 'Storage Class' },
      { id: '2', code: 'FROZEN', description: 'Frozen goods', categorySet: 'Storage Class' },
      { id: '3', code: 'FRAGILE', description: 'Handle with care', categorySet: 'Handling Class' },
    ],
  },

  categorySets: {
    title: 'Category Sets',
    subtitle: 'Material Setup',
    idKey: 'name',
    columns: [
      ['name', 'Category Set'],
      ['controlLevel', 'Control Level'],
      ['mandatory', 'Mandatory'],
    ],
    fields: [
      { key: 'name', label: 'Category Set Name', type: 'text', required: true },
      { key: 'controlLevel', label: 'Control Level', type: 'select', options: ['Item', 'Item / Org'] },
      { key: 'mandatory', label: 'Mandatory', type: 'checkbox' },
    ],
    seed: [
      { id: '1', name: 'Storage Class', controlLevel: 'Item / Org', mandatory: true },
      { id: '2', name: 'Handling Class', controlLevel: 'Item', mandatory: false },
    ],
  },

  containerItem: {
    title: 'Container-Item Relationships',
    subtitle: 'Material Setup',
    idKey: 'container',
    columns: [
      ['container', 'Container Type'],
      ['item', 'Item / SKU'],
      ['maxQty', 'Max Qty per Container'],
    ],
    fields: [
      { key: 'container', label: 'Container Type', type: 'select', options: ['Pallet - EURO', 'Pallet - CHEP', 'Tote - 40L', 'Reefer Cage'], required: true },
      { key: 'item', label: 'Item / SKU', type: 'text', required: true },
      { key: 'maxQty', label: 'Max Qty per Container', type: 'number' },
    ],
    seed: [
      { id: '1', container: 'Pallet - EURO', item: 'DAIRY-2KG', maxQty: 480 },
      { id: '2', container: 'Reefer Cage', item: 'FRZ-CHK-1KG', maxQty: 200 },
    ],
  },

  resources: {
    title: 'Resources',
    subtitle: 'Task Management Setup',
    idKey: 'code',
    columns: [
      ['code', 'Resource Code'],
      ['type', 'Type'],
      ['department', 'Department'],
    ],
    fields: [
      { key: 'code', label: 'Resource Code', type: 'text', required: true },
      { key: 'type', label: 'Type', type: 'select', options: ['Employee', 'Equipment'] },
      { key: 'department', label: 'Department', type: 'text' },
    ],
    seed: [
      { id: '1', code: 'FL-01', type: 'Equipment', department: 'Chilled Ops' },
      { id: '2', code: 'EMP-1042', type: 'Employee', department: 'Frozen Ops' },
    ],
  },

  standardOperations: {
    title: 'Standard Operations',
    subtitle: 'Task Management Setup — Task Types',
    idKey: 'code',
    columns: [
      ['code', 'Task Type'],
      ['description', 'Description'],
      ['defaultUom', 'Default UOM'],
    ],
    fields: [
      { key: 'code', label: 'Task Type Code', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'text' },
      { key: 'defaultUom', label: 'Default UOM', type: 'select', options: ['EA', 'CS', 'PLT'] },
    ],
    seed: [
      { id: '1', code: 'PUTAWAY', description: 'Directed put-away', defaultUom: 'PLT' },
      { id: '2', code: 'PICK', description: 'Directed pick', defaultUom: 'CS' },
      { id: '3', code: 'REPLEN', description: 'Replenishment', defaultUom: 'PLT' },
    ],
  },

  departments: {
    title: 'Departments',
    subtitle: 'Task Management Setup',
    idKey: 'code',
    columns: [
      ['code', 'Department'],
      ['subinventory', 'Assigned Subinventory'],
      ['shift', 'Shift'],
    ],
    fields: [
      { key: 'code', label: 'Department Code', type: 'text', required: true },
      { key: 'subinventory', label: 'Assigned Subinventory', type: 'select', options: ['CHILL-01', 'FRZ-01', 'RCV-DOCK'] },
      { key: 'shift', label: 'Shift', type: 'select', options: ['Day', 'Night', 'Rotating'] },
    ],
    seed: [
      { id: '1', code: 'Chilled Ops', subinventory: 'CHILL-01', shift: 'Rotating' },
      { id: '2', code: 'Frozen Ops', subinventory: 'FRZ-01', shift: 'Night' },
    ],
  },

  labelFormats: {
    title: 'Define Label Formats',
    subtitle: 'Compliance Labeling Setup',
    idKey: 'name',
    columns: [
      ['name', 'Label Format'],
      ['labelType', 'Label Type'],
      ['fields', 'Fields'],
    ],
    fields: [
      { key: 'name', label: 'Label Format Name', type: 'text', required: true },
      { key: 'labelType', label: 'Label Type', type: 'select', options: ['LPN Content', 'Shipping', 'Shipping Content', 'Materials', 'Serial'] },
      { key: 'fields', label: 'Fields on Label (comma separated)', type: 'textarea', derived: 'fields' },
    ],
    seed: [{ id: '1', name: 'COLD-LPN-01', labelType: 'LPN Content', fields: ['SKU', 'Lot', 'Expiry', 'Temp Zone', 'Qty'] }],
  },

  labelAssignment: {
    title: 'Assign Label Types to Business Flows',
    subtitle: 'Compliance Labeling Setup',
    matrix: true,
    rows: ['Receipt', 'Inspection', 'Put Away Drop', 'Pick Release', 'Shipping', 'LPN Correction'],
    cols: ['Materials', 'Serial', 'LPN', 'LPN Contents', 'Shipping', 'Shipping Content'],
    seedGrid: {
      Receipt: ['Materials', 'Serial', 'LPN', 'LPN Contents'],
      Inspection: ['Materials', 'LPN'],
      'Put Away Drop': ['Materials', 'LPN'],
      'Pick Release': ['LPN'],
      Shipping: ['Shipping', 'Shipping Content'],
      'LPN Correction': ['LPN', 'LPN Contents'],
    },
  },

  strategySearchOrder: {
    title: 'Strategy Search Order',
    subtitle: 'WMS Rules Engine',
    idKey: 'businessObject',
    columns: [
      ['businessObject', 'Business Object'],
      ['searchLevel1', '1st'],
      ['searchLevel2', '2nd'],
      ['searchLevel3', '3rd'],
    ],
    fields: [
      { key: 'businessObject', label: 'Business Object', type: 'select', options: ['Put Away', 'Pick Release', 'Cost Group', 'Task Type'], required: true },
      { key: 'searchLevel1', label: '1st Search Level', type: 'select', options: ['Item', 'Subinventory', 'Organization'] },
      { key: 'searchLevel2', label: '2nd Search Level', type: 'select', options: ['Item', 'Subinventory', 'Organization'] },
      { key: 'searchLevel3', label: '3rd Search Level', type: 'select', options: ['Item', 'Subinventory', 'Organization'] },
    ],
    seed: [{ id: '1', businessObject: 'Put Away', searchLevel1: 'Item', searchLevel2: 'Subinventory', searchLevel3: 'Organization' }],
  },

  wmsStrategies: {
    title: 'WMS Strategies',
    subtitle: 'WMS Rules Engine',
    idKey: 'name',
    columns: [
      ['name', 'Strategy'],
      ['businessObject', 'Business Object'],
      ['ruleCount', 'Rules in Sequence'],
    ],
    fields: [
      { key: 'name', label: 'Strategy Name', type: 'text', required: true },
      { key: 'businessObject', label: 'Business Object', type: 'select', options: ['Put Away', 'Pick Release', 'Cost Group', 'Task Type'] },
      { key: 'rules', label: 'Rule Sequence (comma separated)', type: 'textarea', derived: 'rules' },
    ],
    seed: [{ id: '1', name: 'COLD-PUTAWAY-STD', businessObject: 'Put Away', rules: ['Match Temp Zone', 'Nearest Empty Locator', 'Fixed Locator'] }],
  },

  strategyAssignment: {
    title: 'Strategy Assignment',
    subtitle: 'WMS Rules Engine',
    matrix: true,
    rows: ['CFS-DEL / CHILL-01', 'CFS-DEL / FRZ-01', '3PL-MUM / CHILL-01'],
    cols: ['COLD-PUTAWAY-STD', 'STD-PICK-FEFO'],
    seedGrid: {
      'CFS-DEL / CHILL-01': ['COLD-PUTAWAY-STD', 'STD-PICK-FEFO'],
      'CFS-DEL / FRZ-01': ['COLD-PUTAWAY-STD'],
      '3PL-MUM / CHILL-01': ['STD-PICK-FEFO'],
    },
  },

  wmsRules: {
    title: 'WMS Rules',
    subtitle: 'WMS Rules Engine',
    ruleEngine: true,
    ruleTypes: ['Put Away', 'Picking', 'Task Type', 'Cost Group', 'Label Format'],
    idKey: 'name',
    columns: [
      ['name', 'Rule Name'],
      ['restriction', 'Restriction'],
      ['sortCriteria', 'Sort Criteria'],
    ],
    fields: [
      { key: 'name', label: 'Rule Name', type: 'text', required: true },
      { key: 'restriction', label: 'Restriction (Consistency)', type: 'text', placeholder: 'e.g. Temp Zone = Item Temp Zone' },
      { key: 'sortCriteria', label: 'Sort Criteria', type: 'select', options: ['Nearest Locator', 'FEFO (First Expiry First Out)', 'FIFO', 'Fixed Sequence'] },
    ],
    seedByType: {
      'Put Away': [{ id: '1', name: 'Match Temp Zone', restriction: 'Locator Temp Zone = Item Temp Zone', sortCriteria: 'Nearest Locator' }],
      Picking: [{ id: '2', name: 'FEFO Cold Chain', restriction: 'Lot Status = Available', sortCriteria: 'FEFO (First Expiry First Out)' }],
      'Task Type': [{ id: '3', name: 'Auto-assign Putaway', restriction: '', sortCriteria: 'Fixed Sequence' }],
      'Cost Group': [{ id: '4', name: 'Default Cold Storage', restriction: 'Subinventory = CHILL-01', sortCriteria: 'Fixed Sequence' }],
      'Label Format': [{ id: '5', name: 'Cold LPN Label', restriction: 'Temp Zone is set', sortCriteria: 'Fixed Sequence' }],
    },
  },

  receivingOptions: {
    title: 'Receiving Options',
    subtitle: 'Inbound Setup',
    single: true,
    fields: [
      { key: 'org', label: 'Organization', type: 'select', options: ['CFS-DEL', '3PL-MUM'] },
      { key: 'receiptNumbering', label: 'Receipt Numbering', type: 'select', options: ['Automatic'] },
      { key: 'overReceiptTolerancePct', label: 'Over-Receipt Tolerance (%)', type: 'number' },
      { key: 'inspectionRequired', label: 'Inspection Required by Default', type: 'checkbox' },
      { key: 'asnMatchingEnabled', label: 'ASN Auto-Matching Enabled', type: 'checkbox' },
    ],
    seed: { org: 'CFS-DEL', receiptNumbering: 'Automatic', overReceiptTolerancePct: 5, inspectionRequired: true, asnMatchingEnabled: true },
  },

  releaseRules: {
    title: 'Release Rules',
    subtitle: 'Outbound Setup',
    twoTab: true,
    tabs: [
      {
        key: 'pickSlip',
        label: 'Pick Slip Grouping Rules',
        idKey: 'name',
        columns: [
          ['name', 'Rule Name'],
          ['groupBy', 'Group By'],
        ],
        fields: [
          { key: 'name', label: 'Rule Name', type: 'text', required: true },
          { key: 'groupBy', label: 'Group By', type: 'select', options: ['Order', 'Zone', 'Carrier Route'] },
        ],
        seed: [{ id: '1', name: 'Group by Route', groupBy: 'Carrier Route' }],
      },
      {
        key: 'releaseSeq',
        label: 'Release Sequence Rules',
        idKey: 'name',
        columns: [
          ['name', 'Rule Name'],
          ['priority', 'Priority Basis'],
        ],
        fields: [
          { key: 'name', label: 'Rule Name', type: 'text', required: true },
          { key: 'priority', label: 'Priority Basis', type: 'select', options: ['Ship Date', 'Order Priority', 'Temp-Sensitive First'] },
        ],
        seed: [{ id: '1', name: 'Cold chain priority', priority: 'Temp-Sensitive First' }],
      },
    ],
  },

  shippingParameters: {
    title: 'Shipping Parameters',
    subtitle: 'Outbound Setup',
    single: true,
    fields: [
      { key: 'org', label: 'Organization', type: 'select', options: ['CFS-DEL', '3PL-MUM'] },
      { key: 'defaultCarrier', label: 'Default Carrier', type: 'text' },
      { key: 'docSetPrinting', label: 'Auto-Print Doc Set', type: 'checkbox' },
      { key: 'coldChainSealRequired', label: 'Cold Chain Seal Required', type: 'checkbox' },
    ],
    seed: { org: 'CFS-DEL', defaultCarrier: 'ColdTrans Logistics', docSetPrinting: true, coldChainSealRequired: true },
  },
};

/* DOMAIN CATEGORIES FOR TOP SEGMENTED NAVIGATION */
interface DomainCategory {
  key: string;
  title: string;
  icon: React.ReactNode;
  screens: { id: string; name: string }[];
}

const DOMAIN_CATEGORIES: DomainCategory[] = [
  {
    key: 'warehouse',
    title: 'Warehouse Setup',
    icon: <Warehouse size={16} />,
    screens: [
      { id: 'organizations', name: 'Organizations' },
      { id: 'orgParameters', name: 'Org Parameters' },
      { id: 'subinventories', name: 'Subinventories' },
      { id: 'locators', name: 'Stock Locators' },
      { id: 'dockStaging', name: 'Dock ↔ Staging Lane' },
    ],
  },
  {
    key: 'material',
    title: 'Material Setup',
    icon: <Package size={16} />,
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
    icon: <Users size={16} />,
    screens: [
      { id: 'resources', name: 'Resources' },
      { id: 'standardOperations', name: 'Standard Operations' },
      { id: 'departments', name: 'Departments' },
    ],
  },
  {
    key: 'labeling',
    title: 'Compliance Labeling',
    icon: <Printer size={16} />,
    screens: [
      { id: 'labelFormats', name: 'Define Label Formats' },
      { id: 'labelAssignment', name: 'Assign Labels to Flows' },
    ],
  },
  {
    key: 'rules',
    title: 'WMS Rules Engine',
    icon: <Route size={16} />,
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
    icon: <Inbox size={16} />,
    screens: [{ id: 'receivingOptions', name: 'Receiving Options' }],
  },
  {
    key: 'outbound',
    title: 'Outbound Setup',
    icon: <Send size={16} />,
    screens: [
      { id: 'releaseRules', name: 'Release Rules' },
      { id: 'shippingParameters', name: 'Shipping Parameters' },
    ],
  },
];

/* ============================================================
   FORM & TABLE SUB-COMPONENTS
   ============================================================ */

function FieldInput({ field, value, onChange }: { field: FieldConfig; value: any; onChange: (v: any) => void }) {
  const inputStyle: React.CSSProperties = {
    width: '100%',
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    padding: '9px 12px',
    fontSize: '13px',
    color: '#0F172A',
    outline: 'none',
  };

  if (field.type === 'textarea') {
    const strVal = Array.isArray(value) ? value.join(', ') : value ?? '';
    return (
      <textarea
        rows={2}
        style={inputStyle}
        placeholder={field.placeholder}
        value={strVal}
        onChange={(e) =>
          onChange(field.derived ? e.target.value.split(',').map((s) => s.trim()).filter(Boolean) : e.target.value)
        }
      />
    );
  }

  if (field.type === 'select') {
    return (
      <select style={inputStyle} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">— Select Option —</option>
        {field.options?.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === 'checkbox') {
    return (
      <button
        type="button"
        onClick={() => onChange(!value)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          borderRadius: '8px',
          border: value ? '1px solid var(--brand-red)' : '1px solid #CBD5E1',
          backgroundColor: value ? 'var(--brand-red-light)' : '#F8FAFC',
          color: value ? 'var(--brand-red)' : '#64748B',
          fontSize: '13px',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        <span
          style={{
            width: '16px',
            height: '16px',
            borderRadius: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: value ? '1px solid var(--brand-red)' : '1px solid #94A3B8',
            backgroundColor: value ? 'var(--brand-red)' : 'transparent',
          }}
        >
          {value && <Check size={12} color="#FFFFFF" />}
        </span>
        {value ? 'Enabled (Yes)' : 'Disabled (No)'}
      </button>
    );
  }

  if (field.type === 'number') {
    return (
      <input
        type="number"
        style={inputStyle}
        placeholder={field.placeholder}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
      />
    );
  }

  return (
    <input
      type="text"
      style={inputStyle}
      placeholder={field.placeholder}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function RecordFormModal({
  config,
  record,
  onCancel,
  onSave,
  onDelete,
}: {
  config: ScreenConfig;
  record: any;
  onCancel: () => void;
  onSave: (draft: any) => void;
  onDelete?: (rec: any) => void;
}) {
  const [draft, setDraft] = useState<Record<string, any>>(record || {});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: string, val: any) => {
    setDraft((d) => ({ ...d, [key]: val }));
  };

  const handleSave = () => {
    const errs: Record<string, string> = {};
    config.fields?.forEach((f) => {
      if (f.required && !draft[f.key]) errs[f.key] = 'Field is required';
    });
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    onSave(draft);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(18, 18, 30, 0.7)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onCancel}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '90vh',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--brand-red)', fontWeight: 700 }}>
              {record ? 'Edit Setup Entry' : 'Create New Setup Entry'}
            </span>
            <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#0F172A' }}>{config.title}</h3>
          </div>
          <button onClick={onCancel} style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {config.fields?.map((f) => (
            <div key={f.key}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                {f.label} {f.required && <span style={{ color: '#EF4444' }}>*</span>}
              </label>
              <FieldInput field={f} value={draft[f.key]} onChange={(v) => set(f.key, v)} />
              {errors[f.key] && <div style={{ fontSize: '11px', color: '#EF4444', marginTop: '4px' }}>{errors[f.key]}</div>}
            </div>
          ))}
        </div>

        <div style={{ padding: '14px 20px', borderTop: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {record && onDelete ? (
            <button onClick={() => onDelete(record)} style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '13px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Trash2 size={15} /> Delete Record
            </button>
          ) : (
            <span />
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSave}>
              Save Setup Record
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ListScreen({
  activeId,
  config,
  records,
  setRecords,
}: {
  activeId: string;
  config: ScreenConfig;
  records: any[];
  setRecords: React.Dispatch<React.SetStateAction<any[]>>;
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<any | null>(null);
  const idKey = config.idKey || 'code';

  const filtered = useMemo(() => {
    if (!query) return records;
    const q = query.toLowerCase();
    return records.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
  }, [records, query]);

  const handleSave = async (draft: any) => {
    const recId = draft.id || draft[idKey] || Date.now().toString();
    const payload = { ...draft, id: recId };

    const exists = records.some((r) => r[idKey] === editing?.[idKey] || r.id === editing?.id);
    if (exists) {
      await updateApiRecord(activeId, recId, payload);
      setRecords((prev: any[]) => prev.map((r) => (r[idKey] === editing[idKey] || r.id === editing?.id ? payload : r)));
    } else {
      await createApiRecord(activeId, payload);
      setRecords((prev: any[]) => [...prev, payload]);
    }
    setEditing(null);
  };

  const handleDelete = async (rec: any) => {
    const recId = rec.id || rec[idKey];
    if (recId) {
      await deleteApiRecord(activeId, recId);
    }
    setRecords((prev: any[]) => prev.filter((r) => r[idKey] !== rec[idKey] && r.id !== rec.id));
    setEditing(null);
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <input
            type="text"
            placeholder="Search records in this screen..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              fontSize: '13px',
            }}
          />
          <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
        </div>

        <button className="btn btn-primary btn-sm" onClick={() => setEditing({})}>
          <Plus size={15} /> Add Setup Record
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="wms-table">
          <thead>
            <tr>
              {config.columns?.map(([k, label]) => (
                <th key={k}>{label}</th>
              ))}
              <th style={{ width: '40px' }} />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={(config.columns?.length || 1) + 1} style={{ textAlign: 'center', padding: '32px', color: '#64748B' }}>
                  No setup records found in {config.title}.
                </td>
              </tr>
            )}
            {filtered.map((r, idx) => (
              <tr key={r.id || r[idKey] || idx} onClick={() => setEditing(r)} style={{ cursor: 'pointer' }}>
                {config.columns?.map(([k]) => (
                  <td key={k}>
                    {typeof r[k] === 'boolean' ? (
                      r[k] ? (
                        <span className="badge badge-green">Yes ✓</span>
                      ) : (
                        <span className="badge badge-gray">No</span>
                      )
                    ) : Array.isArray(r[k]) ? (
                      `${r[k].length} values`
                    ) : (
                      r[k] ?? '—'
                    )}
                  </td>
                ))}
                <td>
                  <Pencil size={14} color="#64748B" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing !== null && (
        <RecordFormModal
          config={config}
          record={Object.keys(editing).length ? editing : null}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

function SettingsScreen({ activeId, config, record, setRecord }: { activeId: string; config: ScreenConfig; record: any; setRecord: (rec: any) => void }) {
  const [draft, setDraft] = useState(record || {});
  const [saved, setSaved] = useState(false);

  const set = (k: string, v: any) => {
    setDraft((d: any) => ({ ...d, [k]: v }));
    setSaved(false);
  };

  const save = async () => {
    setRecord(draft);
    await updateApiRecord(activeId, '1', draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="card" style={{ maxWidth: '580px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>{config.title} Configuration</h4>
      {config.fields?.map((f) => (
        <div key={f.key}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
            {f.label}
          </label>
          <FieldInput field={f} value={draft[f.key]} onChange={(v) => set(f.key, v)} />
        </div>
      ))}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
        <button className="btn btn-primary" onClick={save}>
          Save Settings
        </button>
        {saved && (
          <span style={{ fontSize: '12px', color: '#047857', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Check size={16} /> Saved to Server
          </span>
        )}
      </div>
    </div>
  );
}

function MatrixScreen({ config, grid, setGrid }: { config: ScreenConfig; grid: Record<string, string[]>; setGrid: React.Dispatch<React.SetStateAction<Record<string, string[]>>> }) {
  const toggle = (row: string, col: string) => {
    setGrid((g) => {
      const current = g[row] || [];
      const next = current.includes(col) ? current.filter((c) => c !== col) : [...current, col];
      return { ...g, [row]: next };
    });
  };

  return (
    <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
      <table className="wms-table">
        <thead>
          <tr>
            <th>Business Flow / Subinventory</th>
            {config.cols?.map((c) => (
              <th key={c} style={{ textAlign: 'center' }}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {config.rows?.map((r) => (
            <tr key={r}>
              <td style={{ fontWeight: 700, color: '#0F172A' }}>{r}</td>
              {config.cols?.map((c) => {
                const on = (grid[r] || []).includes(c);
                return (
                  <td key={c} style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      onClick={() => toggle(r, c)}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '6px',
                        border: on ? '1px solid var(--brand-red)' : '1px solid #CBD5E1',
                        backgroundColor: on ? 'var(--brand-red)' : '#F8FAFC',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {on && <Check size={14} color="#FFFFFF" />}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RulesEngineScreen({ activeId, config, byType, setByType }: { activeId: string; config: ScreenConfig; byType: Record<string, any[]>; setByType: React.Dispatch<React.SetStateAction<Record<string, any[]>>> }) {
  const [activeType, setActiveType] = useState(config.ruleTypes?.[0] || 'Put Away');
  const records = byType[activeType] || [];

  const setRecordsForType = (updater: any) => {
    setByType((prev) => ({
      ...prev,
      [activeType]: typeof updater === 'function' ? updater(prev[activeType] || []) : updater,
    }));
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {config.ruleTypes?.map((t) => (
          <button
            key={t}
            onClick={() => setActiveType(t)}
            style={{
              padding: '6px 14px',
              borderRadius: '9999px',
              fontSize: '12px',
              fontWeight: activeType === t ? 700 : 500,
              border: '1px solid',
              borderColor: activeType === t ? 'var(--brand-red)' : '#CBD5E1',
              backgroundColor: activeType === t ? 'var(--brand-red-light)' : '#FFFFFF',
              color: activeType === t ? 'var(--brand-red)' : '#64748B',
              cursor: 'pointer',
            }}
          >
            {t} Rules
          </button>
        ))}
      </div>
      <ListScreen activeId={activeId} config={{ ...config, title: `${activeType} Rules`, subtitle: null }} records={records} setRecords={setRecordsForType} />
    </div>
  );
}

function TwoTabScreen({ activeId, config, tabState, setTabState }: { activeId: string; config: ScreenConfig; tabState: Record<string, any[]>; setTabState: React.Dispatch<React.SetStateAction<Record<string, any[]>>> }) {
  const [activeTab, setActiveTab] = useState(config.tabs?.[0].key || 'pickSlip');
  const rawTabCfg = config.tabs?.find((t) => t.key === activeTab) || config.tabs![0];
  const tabCfg: ScreenConfig = {
    title: rawTabCfg.label,
    subtitle: config.title,
    idKey: rawTabCfg.idKey,
    columns: rawTabCfg.columns,
    fields: rawTabCfg.fields,
  };
  const records = tabState[activeTab] || [];

  const setRecordsForTab = (updater: any) => {
    setTabState((prev) => ({
      ...prev,
      [activeTab]: typeof updater === 'function' ? updater(prev[activeTab]) : updater,
    }));
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        {config.tabs?.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: activeTab === t.key ? 700 : 500,
              border: '1px solid',
              borderColor: activeTab === t.key ? 'var(--brand-red)' : '#CBD5E1',
              backgroundColor: activeTab === t.key ? 'var(--brand-red-light)' : '#FFFFFF',
              color: activeTab === t.key ? 'var(--brand-red)' : '#64748B',
              cursor: 'pointer',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ListScreen activeId={activeId} config={tabCfg} records={records} setRecords={setRecordsForTab} />
    </div>
  );
}

/* ============================================================
   MAIN MODULE VIEW
   ============================================================ */

export const SetupModuleView: React.FC = () => {
  const [selectedDomainKey, setSelectedDomainKey] = useState('warehouse');
  const [activeId, setActiveId] = useState('organizations');
  const [isServerConnected, setIsServerConnected] = useState<boolean>(false);

  // Store per setup screen
  const [store, setStore] = useState<Record<string, any>>(() => {
    const s: Record<string, any> = {};
    Object.entries(CONFIGS).forEach(([id, cfg]) => {
      if (cfg.matrix) s[id] = cfg.seedGrid;
      else if (cfg.single) s[id] = cfg.seed;
      else if (cfg.ruleEngine) s[id] = cfg.seedByType;
      else if (cfg.twoTab) {
        const t: Record<string, any[]> = {};
        cfg.tabs?.forEach((tab) => (t[tab.key] = tab.seed));
        s[id] = t;
      } else s[id] = cfg.seed;
    });
    return s;
  });

  // Load from JSON server REST API
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      const cfg = CONFIGS[activeId];
      if (!cfg || cfg.matrix) return;

      const fallback = store[activeId];
      const data = await fetchApiData(activeId, fallback);
      if (isMounted && data) {
        setStore((prev) => ({ ...prev, [activeId]: data }));
        // Check connection
        if (Array.isArray(data) && data !== fallback) {
          setIsServerConnected(true);
        }
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [activeId]);

  const activeDomain = DOMAIN_CATEGORIES.find((d) => d.key === selectedDomainKey) || DOMAIN_CATEGORIES[0];
  const config = CONFIGS[activeId] || CONFIGS['organizations'];

  const handleDomainSelect = (domainKey: string) => {
    setSelectedDomainKey(domainKey);
    const dom = DOMAIN_CATEGORIES.find((d) => d.key === domainKey);
    if (dom && dom.screens.length > 0) {
      setActiveId(dom.screens[0].id);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Banner Header */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #1A1A2E 0%, #12121E 100%)',
          color: '#FFFFFF',
          padding: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              backgroundColor: 'var(--brand-red)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 16px rgba(185, 28, 28, 0.5)',
            }}
          >
            <Sliders size={24} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 700, letterSpacing: '0.05em' }}>
              Module #23 • Oracle WMS Master Engine
            </div>
            <h1 style={{ fontSize: '20px', fontWeight: 800, marginTop: '2px' }}>
              System Setup & Master Configuration
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Live JSON Server REST Indicator */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            <Database size={16} color={isServerConnected ? '#10B981' : '#F59E0B'} />
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {isServerConnected ? 'JSON Server REST Connected' : 'Mock REST Sync Ready'}
                <RefreshCw size={11} className="spin" color="#94A3B8" />
              </div>
              <div style={{ fontSize: '10px', color: '#94A3B8' }}>
                Target: <code>http://localhost:3000</code> / <code>db.json</code>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Domain Category Selector Tabs (Unified Top Menu) */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '2px solid #E2E8F0', paddingBottom: '4px', overflowX: 'auto' }}>
        {DOMAIN_CATEGORIES.map((domain) => {
          const isSelected = domain.key === selectedDomainKey;
          return (
            <button
              key={domain.key}
              onClick={() => handleDomainSelect(domain.key)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '10px 10px 0 0',
                border: 'none',
                backgroundColor: isSelected ? '#FFFFFF' : 'transparent',
                color: isSelected ? 'var(--brand-red)' : '#64748B',
                fontSize: '13px',
                fontWeight: isSelected ? 700 : 500,
                cursor: 'pointer',
                borderBottom: isSelected ? '3px solid var(--brand-red)' : '3px solid transparent',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
              }}
            >
              <span style={{ color: isSelected ? 'var(--brand-red)' : '#94A3B8' }}>{domain.icon}</span>
              <span>{domain.title}</span>
              <span
                style={{
                  fontSize: '10px',
                  backgroundColor: isSelected ? 'var(--brand-red-light)' : '#F1F5F9',
                  color: isSelected ? 'var(--brand-red)' : '#64748B',
                  padding: '2px 6px',
                  borderRadius: '10px',
                  fontWeight: 700,
                }}
              >
                {domain.screens.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sub-Screen Pill Selector */}
      <div className="card" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#64748B', fontWeight: 700, marginRight: '4px' }}>
          Select Screen:
        </span>
        {activeDomain.screens.map((scr) => {
          const isActive = scr.id === activeId;
          return (
            <button
              key={scr.id}
              onClick={() => setActiveId(scr.id)}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: isActive ? 700 : 500,
                border: '1px solid',
                borderColor: isActive ? 'var(--brand-red)' : '#E2E8F0',
                backgroundColor: isActive ? 'var(--brand-red)' : '#F8FAFC',
                color: isActive ? '#FFFFFF' : '#334155',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {scr.name}
            </button>
          );
        })}
      </div>

      {/* Screen Title Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A' }}>{config.title}</h2>
          {config.subtitle && (
            <span style={{ fontSize: '12px', color: 'var(--brand-red)', fontWeight: 600 }}>
              {config.subtitle}
            </span>
          )}
        </div>
      </div>

      {/* Screen Canvas Render */}
      <div style={{ minHeight: '400px' }}>
        {config.matrix && (
          <MatrixScreen
            config={config}
            grid={store[activeId]}
            setGrid={(u) => setStore((s) => ({ ...s, [activeId]: typeof u === 'function' ? u(s[activeId]) : u }))}
          />
        )}
        {config.single && (
          <SettingsScreen activeId={activeId} config={config} record={store[activeId]} setRecord={(r) => setStore((s) => ({ ...s, [activeId]: r }))} />
        )}
        {config.ruleEngine && (
          <RulesEngineScreen
            activeId={activeId}
            config={config}
            byType={store[activeId]}
            setByType={(u) => setStore((s) => ({ ...s, [activeId]: typeof u === 'function' ? u(s[activeId]) : u }))}
          />
        )}
        {config.twoTab && (
          <TwoTabScreen
            activeId={activeId}
            config={config}
            tabState={store[activeId]}
            setTabState={(u) => setStore((s) => ({ ...s, [activeId]: typeof u === 'function' ? u(s[activeId]) : u }))}
          />
        )}
        {!config.matrix && !config.single && !config.ruleEngine && !config.twoTab && (
          <ListScreen
            activeId={activeId}
            config={config}
            records={store[activeId]}
            setRecords={(u) => setStore((s) => ({ ...s, [activeId]: typeof u === 'function' ? u(s[activeId]) : u }))}
          />
        )}
      </div>
    </div>
  );
};
