export type UserRole = 
  | 'Administrator'
  | 'Corporate'
  | 'Warehouse Manager'
  | 'Warehouse Supervisor'
  | 'Receptionist'
  | 'Pick Operator'
  | 'Safety Officer'
  | 'Driver';

export type SiteName = 'CFS Bhiwandi' | 'Noida Sec-15';

export interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  site: SiteName;
  avatar: string;
  email?: string;
  phone?: string;
  tfaEnabled?: boolean;
}

export interface UserSettings {
  defaultSite: SiteName;
  emailAlerts: boolean;
  smsAlerts: boolean;
  pushNotifications: boolean;
  autoRefreshIntervalSec: number;
  compactTableMode: boolean;
  zebraPrinterIp: string;
  ewayBillApiKey: string;
}

export interface ClientCompany {
  id: string;
  name: string;
  gstin: string;
  isClient: boolean;
  isProvider: boolean;
  status: 'Active' | 'Inactive';
}

export interface SkuItem {
  id: string;
  code: string;
  description: string;
  clientId: string;
  clientName: string;
  presentation: string; // e.g. "Box of 12", "Pallet of 50"
  uom: string; // e.g. "KG", "Boxes", "Pallets"
  fefoEnabled: boolean;
  tempRequirement: 'Freezer (-18°C)' | 'Cold Room (2-8°C)' | 'Chilled (8-15°C)' | 'Ambient (15-25°C)';
  status: 'Active' | 'Inactive';
}

export interface FuaItem {
  id: string;
  code: string; // e.g. FUA-00000003-0012
  clientId: string;
  clientName: string;
  skuId: string;
  skuCode: string;
  skuDescription: string;
  lot: string;
  expiry: string;
  qty: number;
  uom: string;
  binLocation: string; // e.g. Cold A2 - Bin 14
  zone: string;
  site: SiteName;
  tempReading: number;
  status: 'Available' | 'Reserved' | 'On Hold' | 'QC Hold' | 'Allocated';
  createdAt: string;
  parentLpn?: string;
  childLpns?: string[];
  parentLot?: string;
  genealogy?: LotGenealogyNode[];
}

export interface GrnLineItem {
  id: string;
  skuCode: string;
  description: string;
  expectedQty: number;
  receivedQty: number;
  lot: string;
  expiry: string;
  visionStatus: 'Matched' | 'Shortage' | 'Overage' | 'Pending';
}

export interface GrnItem {
  id: string;
  grnNumber: string;
  date: string;
  supplierClientId: string;
  supplierName: string;
  transportCompany: string;
  truckPlate: string;
  cargoType: 'Own Fleet' | 'Third-Party Carrier' | 'Rail Freight';
  skuCount: number;
  expectedQty: number;
  receivedQty: number;
  qcStatus: 'Pending QC' | 'Passed' | 'Failed';
  docStatus: 'Complete' | 'Partial';
  overallStatus: 'Mismatch' | 'Putaway Done' | 'Quarantined' | 'In Progress';
  site: SiteName;
  dock: string;
  lineItems: GrnLineItem[];
  requiredDocs: { name: string; received: boolean; mandatory: boolean }[];
}

export interface PutawayTask {
  id: string;
  fuaCode: string;
  skuCode: string;
  skuDescription: string;
  qty: number;
  uom: string;
  directedBin: string;
  actualBin?: string;
  overrideReason?: string;
  equipmentCode?: string;
  zone: string;
  allocationRule: 'FEFO' | 'Velocity';
  status: 'Pending' | 'Assigned' | 'In Progress' | 'Confirmed';
  site: SiteName;
  tempCompatible: boolean;
}

export interface DispatchItem {
  id: string;
  dispatchCode: string;
  date: string;
  clientId: string;
  clientName: string;
  transportCompany: string;
  truckPlate: string;
  driverName: string;
  driverLicense: string;
  orderCount: number;
  totalQty: number;
  dock?: string;
  ewayBillNumber?: string;
  ewayBillRequired?: boolean;
  status: 'Open' | 'Finalized';
  site: SiteName;
  videoVerified: boolean;
  sealConfirmed: boolean;
}

export interface CalendarTask {
  id: string;
  code: string;
  taskType: 'Inbound Receipt' | 'Dispatch' | 'QC Inspection' | 'Cold Chain Audit' | 'Maintenance';
  date: string;
  startTime: string;
  endTime: string;
  dock: string;
  receptionistName: string;
  personInCharge: string;
  clientId: string;
  clientName: string;
  branch: string;
  notes: string;
  status: 'Completed' | 'In Progress' | 'Scheduled' | 'Pending' | 'Cancelled';
  site: SiteName;
}

export interface WaveItem {
  id: string;
  waveCode: string;
  site: SiteName;
  carrier: string;
  cutoffTime: string;
  priority: 'Standard' | 'High' | 'Urgent';
  zones: string[];
  operatorCount: number;
  picksDone: number;
  totalPicks: number;
  shortPickCount: number;
  eta: string;
  status: 'Unallocated' | 'Allocated' | 'Released' | 'In Progress' | 'Complete';
  autoReleaseTime: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  clientId: string;
  clientName: string;
  lineCount: number;
  priority: 'Standard' | 'High' | 'Urgent';
  cutoffTime: string;
  waveId?: string;
  status: 'Unallocated' | 'Allocated' | 'Released' | 'In Progress' | 'Complete';
  site: SiteName;
}

export interface PickTask {
  id: string;
  taskId: string;
  waveId: string;
  skuCode: string;
  skuDescription: string;
  qty: number;
  fromLocation: string;
  operatorName: string;
  equipmentCode?: string;
  coordX?: number;
  coordY?: number;
  coordZ?: number;
  visionStatus: 'Matched' | 'Scanning' | 'Short';
  status: 'Assigned' | 'In Progress' | 'Complete' | 'Exception';
  site: SiteName;
}

export interface CartonItem {
  id: string;
  cartonId: string;
  orderId: string;
  clientName: string;
  cartonType: 'Heavy Insulated Box' | 'Standard Cold Tote' | 'Ambient Corrugated' | 'Pallet Box';
  expectedWeightKg: number;
  actualWeightKg: number;
  weightVariancePct: number;
  packedBy: string;
  visionStatus: 'Verified' | 'Mismatch' | 'Pending';
  sealedAt?: string;
}

export interface CycleCountVariance {
  id: string;
  bin: string;
  skuCode: string;
  systemQty: number;
  sensorQty: number;
  variance: number;
  trigger: 'IoT Weight Variance' | 'RFID Gap' | 'Shelf Empty Alert';
  assignedTo: string;
  status: 'Investigation' | 'Count Task Sent' | 'Critical' | 'Reconciled';
  site: SiteName;
}

export interface SensorItem {
  id: string;
  name: string;
  type: 'Temperature' | 'Smart Shelf Weight' | 'RFID Reader' | 'BLE Beacon' | 'Humidity' | 'Energy Meter';
  site: SiteName;
  zone: string;
  currentReading: number;
  minThreshold: number;
  maxThreshold: number;
  unit: string;
  status: 'Normal' | 'Breach' | 'Offline';
  batteryPct: number;
  lastUpdated: string;
}

export interface RfidEvent {
  id: string;
  timestamp: string;
  eventType: 'Pallet Scan' | 'Putaway Confirmed' | 'Pick Confirmed' | 'Gate-Out Scan';
  fuaOrTag: string;
  fromLocation: string;
  toLocation: string;
  readerId: string;
  direction: 'Inbound' | 'Putaway' | 'Pick' | 'Outbound';
}

export interface CameraItem {
  id: string;
  name: string;
  location: string;
  site: SiteName;
  status: 'Online' | 'Offline' | 'Alerting';
  activeAnalytics: 'ANPR' | 'Loading Watch' | 'Vision QC' | 'PPE Detection';
  violationsToday: number;
}

export interface AnprEvent {
  id: string;
  timestamp: string;
  plate: string;
  direction: 'Entry' | 'Exit';
  driverName: string;
  matchStatus: 'Matched ASN' | 'Matched Dispatch' | 'Sealed & Verified' | 'Unmatched';
  site: SiteName;
}

export interface AlertItem {
  id: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  type: 'Temperature' | 'Receiving' | 'Safety' | 'Inventory' | 'Dock SLA' | 'Equipment';
  description: string;
  location: string;
  raisedAt: string;
  assignedRole: UserRole;
  slaMinutes: number;
  acknowledgedAt?: string;
  resolvedAt?: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  site: SiteName;
}

export interface PredictiveInsight {
  id: string;
  category: 'Stock-out prediction' | 'Equipment maintenance-due' | 'Peak-demand forecast';
  title: string;
  description: string;
  confidencePct: number;
  createdAt: string;
}

export interface EquipmentItem {
  id: string;
  code: string; // e.g. FK-001, PT-002, RT-004
  name: string;
  type: 'Reach Truck' | 'Forklift' | 'Pallet Jack' | 'Order Picker' | 'Cart';
  capacityKg: number;
  status: 'Active' | 'Maintenance' | 'Inactive';
  assignedOperator?: string;
  site: SiteName;
}

export interface LotGenealogyNode {
  id: string;
  lotCode: string;
  parentLotCode?: string;
  action: 'Created' | 'Split' | 'Merged';
  qty: number;
  timestamp: string;
  notes?: string;
}

export interface LocationNode {
  id: string;
  complex: SiteName;
  building: string;
  zone: string;
  zoneType: 'Freezer' | 'Cold Room' | 'Chilled' | 'Ambient';
  tempSetpoint: number;
  liveUtilizationPct: number;
  binCount: number;
  coordX?: number;
  coordY?: number;
  coordZ?: number;
}

export interface TransportCompany {
  id: string;
  name: string;
  gstin: string;
  phone: string;
  status: 'Active' | 'Inactive';
}

export interface DriverItem {
  id: string;
  name: string;
  license: string;
  transportCompanyId: string;
  transportCompanyName: string;
  status: 'Active' | 'Inactive';
}

export interface RegionConfig {
  id: string;
  regionName: string;
  gstStateCode: string;
  country: string;
  status: 'Active' | 'Inactive';
}

export interface ReceptionDocumentConfig {
  id: string;
  docType: string;
  mandatory: 'Yes' | 'Cold-Chain-conditional';
  status: 'Active' | 'Inactive';
}

export interface CargoTransportTypeConfig {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
}

export interface IntegrationConnection {
  id: string;
  systemName: string;
  category: 'IIOT Product Suite' | 'Enterprise & Regulatory';
  direction: 'Inbound' | 'Outbound' | 'Bi-directional';
  protocol: string;
  status: 'Connected' | 'In Setup' | 'Config' | 'Planned';
  description: string;
}
