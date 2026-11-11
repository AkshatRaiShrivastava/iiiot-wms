export type UserRole =
  | 'Administrator'
  | 'Corporate'
  | 'Facility Warehouse Admin'
  | 'Warehouse Manager'
  | 'Warehouse Supervisor'
  | 'Receptionist'
  | 'Pick Operator'
  | 'Safety Officer'
  | 'Driver';

export type ModuleAccessLevel = 'full' | 'execute' | 'read' | 'none';

export interface ModulePermissionRule {
  moduleId: number;
  moduleName: string;
  access: ModuleAccessLevel;
  canCreate: boolean;
  canApprove: boolean;
}

export type RolePermissionsMap = {
  [role in UserRole]: {
    [moduleId: number]: ModulePermissionRule;
  };
};

export type SiteName = string;

export interface BaseAuditFields {
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface UserGroup extends BaseAuditFields {
  id: string;
  code: string;
  name: string;
  description: string;
  assignedRoles: UserRole[];
  site: SiteName;
  status: 'Active' | 'Inactive';
  memberUserIds: string[];
}

export interface User extends BaseAuditFields {
  id: string;
  username: string;
  name: string;
  email?: string;
  phone?: string;
  isActive?: boolean;
  tfaEnabled?: boolean;
}

export interface UserProfile extends BaseAuditFields {
  id: string;
  userId?: string;
  user?: User;
  designation?: string;
  username: string;
  name: string;
  role: UserRole;
  companyId?: string;
  companyName?: string;
  warehouseId?: string;
  groupId?: string;
  groupName?: string;
  site: string;
  avatar: string;
  email?: string;
  phone?: string;
  tfaEnabled?: boolean;
  isActive?: boolean;
  lastLoginAt?: string;
  password?: string;
  mustChangePassword?: boolean;
  isTemporaryPassword?: boolean;
  resetRequested?: boolean;
  resetRequestedAt?: string;
}

export interface SkillMaster extends BaseAuditFields {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  minExperienceMonths: number;
  validityDays: number;
  status: 'Active' | 'Deprecated';
}

export interface UserSkillMapping extends BaseAuditFields {
  id: string;
  userId: string;
  skillId: string;
  skillCode?: string;
  skillName?: string;
  certifiedDate: string;
  expiryDate: string;
  certifiedBy: string;
  certificationStatus: 'Active' | 'Expired' | 'Pending Renewal';
}

export interface UserSettings {
  themeMode: 'white-black' | 'dark-black' | 'high-contrast' | 'custom';
  primaryColor: string;
  fontColor: string;
  cardBgColor: string;
  surfaceBgColor: string;
  sidebarBgColor: string;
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
  clientCode?: string;
  name: string;
  gstin: string;
  pan?: string;
  isClient: boolean;
  isProvider: boolean;
  businessType?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  pincode?: string;
  district?: string;
  state?: string;
  country?: string;
  billingModel?: string;
  status: 'Active' | 'Inactive';
}

export interface SkuItem {
  id: string;
  code: string;
  description: string;
  clientId: string;
  clientName: string;
  presentation: string;
  uom: string;
  fefoEnabled: boolean;
  tempRequirement: 'Freezer (-18°C)' | 'Cold Room (2-8°C)' | 'Chilled (8-15°C)' | 'Ambient (15-25°C)';
  status: 'Active' | 'Inactive';
  weightKg?: number;
  grossWeightKg?: number;
  tareWeightKg?: number;
  weightTolerancePct?: number;
  unitPrice?: number;
  category?: string;

  // Item Dimensions and Cost (Unit / Each UOM Level)
  unit_cost?: number;
  unit_length?: number;
  unit_width?: number;
  unit_height?: number;
  unit_weight?: number;
  unit_volume?: number;

  unitCost?: number;
  unitLength?: number;
  unitWidth?: number;
  unitHeight?: number;
  unitWeight?: number;
  unitVolume?: number;
  conversionFactor?: number;
}

export interface FuaItem {
  id: string;
  code: string;
  clientId: string;
  clientName: string;
  skuId: string;
  skuCode: string;
  skuDescription: string;
  lot: string;
  expiry: string;
  qty: number;
  uom: string;
  binLocation: string;
  zone: string;
  site: SiteName;
  tempReading: number;
  status: 'Available' | 'Reserved' | 'On Hold' | 'QC Hold' | 'Allocated' | 'Quarantined' | 'Scrapped' | 'Returned to Vendor';
  materialStatus?: string;
  createdAt: string;
  poNumber?: string;
  parentLpn?: string;
  dispositionAction?: 'Scrapped' | 'Returned to Vendor' | 'Released to Stock' | 'Repacked & Released';
  dispositionReason?: string;
  dispositionCertOrRma?: string;
  dispositionDate?: string;
  dispositionBy?: string;
  childLpns?: string[];
  parentLot?: string;
  genealogy?: LotGenealogyNode[];

  // LPN Item Dimensions and Cost
  unit_cost?: number;
  unit_length?: number;
  unit_width?: number;
  unit_height?: number;
  unit_weight?: number;
  unit_volume?: number;
  total_cost?: number;
  total_weight_kg?: number;
  total_volume?: number;

  unitCost?: number;
  unitLength?: number;
  unitWidth?: number;
  unitHeight?: number;
  unitWeight?: number;
  unitVolume?: number;
  totalCost?: number;
  totalWeightKg?: number;
  totalVolume?: number;
}

export interface ItemLotSummary {
  fuaCode: string;
  lot: string;
  expiry: string;
  qty: number;
  binLocation: string;
  zone: string;
  site: SiteName;
  tempReading: number;
  status: string;
  clientName: string;
}

export interface ItemWiseInventory {
  skuId: string;
  skuCode: string;
  skuName: string;
  category: string;
  uom: string;
  totalOnHandQty: number;
  availableQty: number;
  qcHoldQty: number;
  quarantinedQty: number;
  reservedQty: number;
  palletCount: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  lots: ItemLotSummary[];
}

export interface QcDispositionRecord {
  id: string;
  fuaCode: string;
  skuCode: string;
  description: string;
  lot: string;
  qty: number;
  uom: string;
  clientName: string;
  originalZone: string;
  action: 'Scrapped' | 'Returned to Vendor' | 'Released to Stock' | 'Repacked & Released';
  reason: string;
  certOrRmaNumber: string;
  carrierOrNotes?: string;
  actionDate: string;
  actionBy: string;
  site: SiteName;
}

export interface GrnLineItem {
  id: string;
  skuCode: string;
  description: string;
  expectedQty: number;
  receivedQty: number;
  passedQty?: number;
  holdQty?: number;
  failedQty?: number;
  damagedQty?: number;
  damageType?: string;
  damageProofUrls?: string[];
  lot: string;
  expiry: string;
  visionStatus: 'Matched' | 'Shortage' | 'Overage' | 'Pending';
  qcStatus?: 'Passed' | 'Failed' | 'Hold' | 'Pending QC';
  qcRemarks?: string;
  conversionFactor?: number;
}

export interface GrnItem {
  id: string;
  grnNumber: string;
  poNumber?: string;
  date: string;
  supplierClientId: string;
  supplierName: string;
  supplierEmail?: string;
  emailSent?: boolean;
  emailSentAt?: string;
  transportCompany: string;
  truckPlate: string;
  cargoType: 'Own Fleet' | 'Third-Party Carrier' | 'Rail Freight';
  skuCount: number;
  expectedQty: number;
  receivedQty: number;
  qcStatus: 'Pending Manager Verification' | 'Pending QC' | 'Passed' | 'Failed' | 'Hold';
  qcRemarks?: string;
  docStatus: 'Complete' | 'Partial';
  overallStatus: 'Mismatch' | 'Putaway Done' | 'Quarantined' | 'In Progress';
  site: SiteName;
  dock: string;
  assignedGateNumber?: string;
  palletCount?: number;
  palletType?: 'Euro (1200x800mm)' | 'Industrial (1200x1000mm)' | 'Plastic Hygienic Pallet' | 'Wooden ISPM-15' | 'Custom';
  palletHeightM?: number;
  palletGrossWeightKg?: number;
  stackability?: 'Stackable (Max 2 Tiers)' | 'Non-Stackable (Fragile)' | 'Heavy Bottom Base Only';
  targetTemperatureZone?: 'Deep Freeze (-25°C to -18°C)' | 'Chilled (+2°C to +4°C)' | 'Controlled Ambient (+15°C to +25°C)';
  preAssignedZone?: string;
  putawayStrategyDirective?: 'FEFO (First-Expired-First-Out)' | 'FIFO (First-In-First-Out)' | 'Velocity Fast-Pick';
  pallets?: GrnPalletDetail[];
  lineItems: GrnLineItem[];
  requiredDocs: { name: string; received: boolean; mandatory: boolean }[];
}

export interface GrnPalletDetail {
  id?: string;
  grnItemId?: string;
  grnNumber?: string;
  palletNumber: number;
  palletLpn: string;
  skuCode: string;
  skuDescription: string;
  qty: number;
  uom: string;
  lotNumber: string;
  expiryDate: string;
  targetBin?: string;
  targetZone?: string;
  weightKg?: number;
  palletType?: string;
  stackable?: boolean;
  status?: string;
  conversionFactor?: number;
  isFullPallet?: boolean;

  // LPN Table Item Dimensions and Cost (Unit / Each UOM Level)
  unit_cost?: number;
  unit_length?: number;
  unit_width?: number;
  unit_height?: number;
  unit_weight?: number;
  unit_volume?: number;
  total_cost?: number;
  total_weight_kg?: number;
  total_volume?: number;

  unitCost?: number;
  unitLength?: number;
  unitWidth?: number;
  unitHeight?: number;
  unitWeight?: number;
  unitVolume?: number;
  totalCost?: number;
  totalWeightKg?: number;
  totalVolume?: number;
}

export interface PutawayTask {
  id: string;
  fuaCode: string;
  skuCode: string;
  skuDescription: string;
  qty: number;
  uom: string;
  palletNo?: number;
  totalPallets?: number;
  directedBin: string;
  actualBin?: string;
  overrideReason?: string;
  equipmentCode?: string;
  zone: string;
  allocationRule: 'FEFO' | 'Velocity' | 'Quarantine Isolation' | 'QC Hold';
  status: 'Pending' | 'Assigned' | 'In Progress' | 'Confirmed';
  site: SiteName;
  tempCompatible: boolean;
  clientId?: string;
  clientName?: string;
  lot?: string;
  expiry?: string;
  grnNumber?: string;
  assignedGroup?: string;
  assignedTo?: string;
  assignedToUserId?: string;
  assignedBy?: string;
  assignedAt?: string;
  completedBy?: string;
  completedAt?: string;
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
  status: 'Open' | 'Finalized' | 'QC Hold' | 'Ready for Loading' | string;
  site: SiteName;
  videoVerified: boolean;
  sealConfirmed: boolean;
  // Outbound Pre-Ship Quality Control & Accuracy Audit
  qcAuditPassed?: boolean;
  materialStatusCheckPassed?: boolean;
  qcAuditedBy?: string;
  qcAuditedAt?: string;
  qcRemarks?: string;
  stagingLane?: string;
  dockDoor?: string;
  carrier?: string;
  client?: string;
  orderId?: string;
  shipmentNumber?: string;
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

export type PickSlipGroupingRule = 'ORDER_PICKING' | 'ZONE_PICKING' | 'BULK_PICKING' | 'CLUSTER_PICKING';

export interface WmsWaveTemplate {
  id: string;
  templateCode: string;
  templateName: string;
  site: string;
  carrier?: string;
  customerTier?: string;
  timeFenceHours: number;
  shipMethod?: string;
  pickSlipGroupingRule: PickSlipGroupingRule;
  autoAllocate: boolean;
  autoPickConfirm: boolean;
  enforceShipSets: boolean;
  deliveryGroupingEnabled: boolean;
  allocationStrategy: string;
  isActive: boolean;
  createdAt?: string;
}

export interface WmsDelivery {
  id: string;
  deliveryNumber: string;
  customerId: string;
  customerName: string;
  shipToAddress: string;
  carrier: string;
  shipMethod: string;
  site: string;
  status: 'OPEN' | 'WAVED' | 'ALLOCATED' | 'LOADED' | 'CLOSED' | 'CANCELLED';
  waveId?: string;
  tripId?: string;
  orderCount?: number;
  totalLinesCount?: number;
  totalWeightKg: number;
  totalVolumeM3: number;
  createdAt?: string;
}

export interface WmsPickSlip {
  id: string;
  pickSlipNumber: string;
  waveId: string;
  groupingRule: PickSlipGroupingRule;
  zone?: string;
  // Pre-Pack Quality & Damage Audit fields
  prePackQcStatus?: 'PENDING' | 'PASSED' | 'DAMAGED_HOLD';
  prePackQcAuditedBy?: string;
  prePackQcAuditedAt?: string;
  prePackQcDamageReason?: string;
  prePackQcDamagedQty?: number;
  prePackQcRemarks?: string;
  assignedOperator?: string;
  equipmentCode?: string;
  totalLines: number;
  totalQty: number;
  pickedQty?: number;
  status: 'DISPATCHED' | 'IN_PICKING' | 'COMPLETED';
  site?: string;
  createdAt?: string;
}

export interface WmsWaveBuildRequestDto {
  waveCode?: string;
  site?: string;
  carrier?: string;
  priority?: string;
  cutoffTime?: string;
  operatorCount?: number;
  templateId?: string;
  pickSlipGroupingRule?: PickSlipGroupingRule;
  deliveryGroupingEnabled: boolean;
  enforceShipSets: boolean;
  timeFenceHours?: number;
  customerTier?: string;
  shipMethod?: string;
  autoAllocate?: boolean;
  autoPickConfirm?: boolean;
  selectedOrderIds: string[];
  selectedDeliveryIds?: string[];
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
  templateId?: string;
  pickSlipGroupingRule?: PickSlipGroupingRule;
  enforceShipSets?: boolean;
  deliveryGroupingEnabled?: boolean;
  waveNumber?: string;
  orderCount?: number;
  totalUnits?: number;
}

export interface OrderLine {
  id: string;
  orderId: string;
  lineNumber: number;
  skuCode: string;
  skuDescription: string;
  orderedQty: number;
  allocatedQty: number;
  pickedQty: number;
  packedQty: number;
  shippedQty: number;
  uom: string;
  requiredLotNumber?: string;
  status: 'Unallocated' | 'Partially Allocated' | 'Allocated' | 'In Progress' | 'Picked' | 'Packed' | 'Shipped' | 'Cancelled';
  cutoffTime?: string;
  site?: string;
  unitPrice?: number;
  totalAmount?: number;
  volumeM3?: number;
  weightKg?: number;
  shipSetCode?: string;
  isShipSetRequired?: boolean;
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
  status: 'Unallocated' | 'Allocated' | 'Released' | 'In Progress' | 'Complete' | 'Shipped';
  site: SiteName;
  carrier?: string;
  destinationCity?: string;
  destinationAddress?: string;
  shipToAddress?: string;
  shipMethod?: string;
  deliveryId?: string;
  shipSetCode?: string;
  isShipSetRequired?: boolean;
  customerTier?: string;
  scheduledShipDate?: string;
  materialStatusCheckPassed?: boolean;
  totalOrderedQty?: number;
  totalAllocatedQty?: number;
  totalPickedQty?: number;
  totalShippedQty?: number;
  totalAmount?: number;
  totalVolumeM3?: number;
  totalWeightKg?: number;
  orderDate?: string;
  notes?: string;
  lines?: OrderLine[];
}

export interface WmsSoftAllocation {
  id: string;
  orderId: string;
  orderLineId?: string;
  waveId?: string;
  fuaId: string;
  lpn: string;
  location: string;
  skuCode: string;
  allocatedQty: number;
  status: 'RESERVED' | 'PICKED' | 'RELEASED' | 'CANCELLED';
  reservationExpiresAt?: string;
  allocatedBy?: string;
  allocatedAt?: string;
}

export interface WmsCartonBoxMaster {
  id: string;
  boxCode: string;
  boxName: string;
  lengthM: number;
  widthM: number;
  heightM: number;
  maxVolumeM3: number;
  maxWeightKg: number;
  tareWeightKg: number;
  boxType: string;
  barcodePrefix?: string;
  isActive: boolean;
}

export interface CartonLineItem {
  id: string;
  cartonId: string;
  orderId: string;
  orderLineId?: string;
  skuCode: string;
  packedQty: number;
  lotNumber?: string;
  pickedLpn?: string;
  packedAt?: string;
}

export interface WmsDockStagingMapping {
  id: string;
  dockDoorNumber: string;
  stagingLaneLocation: string;
  carrierCode?: string;
  currentDispatchId?: string;
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED';
  updatedAt?: string;
}

export interface CartonizationResult {
  orderId: string;
  suggestedBoxCode: string;
  totalCalculatedVolumeM3: number;
  totalCalculatedWeightKg: number;
  description: string;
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
  orderId?: string;
  orderLineId?: string;
  allocatedFuaId?: string;
  toLpn?: string;
  toLocation?: string;
  taskType?: string;
  allocatedQty?: number;
  pickedQty?: number;
  pickSlipId?: string;
  clusterSlotId?: string;
  zone?: string;
}

export interface CartonItem {
  id: string;
  cartonId: string;
  orderId: string;
  clientName: string;
  cartonType: string;
  expectedWeightKg: number;
  actualWeightKg: number;
  weightVariancePct: number;
  packedBy: string;
  visionStatus: 'Verified' | 'Mismatch' | 'Pending';
  sealedAt?: string;
  boxMasterCode?: string;
  items?: CartonLineItem[];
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
  code: string;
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
  binLengthM?: number;
  binWidthM?: number;
  binHeightM?: number;
  maxWeightKg?: number;
  dimensionalFitStatus?: string;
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
  id: string; // Region_ID (e.g. RG01)
  regionName: string; // State_Name
  stateName?: string;
  gstStateCode: string; // GST_State_Code
  vehiclePrefix: string; // Vehicle_Prefix (e.g. MH)
  country: string;
  status: 'Active' | 'Inactive';
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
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

export type CargoTypeConfig = CargoTransportTypeConfig;

export interface IntegrationConnection {
  id: string;
  systemName: string;
  category: 'IIOT Product Suite' | 'Enterprise & Regulatory';
  direction: 'Inbound' | 'Outbound' | 'Bi-directional';
  protocol: string;
  status: 'Connected' | 'In Setup' | 'Config' | 'Planned';
  description: string;
}

export interface PoLineItem {
  id: string;
  skuCode: string;
  skuDescription: string;
  uom: string;
  orderedQty: number;
  unitPrice: number;
  expectedDeliveryDate: string;
  totalAmount: number;
}

export interface PoRevisionLog {
  revisionNumber: number;
  requestedAt: string;
  managerComment: string;
  resubmittedAt?: string;
  resubmittedNotes?: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierClientId: string;
  supplierName: string;
  orderDate: string;
  expectedDeliveryDate: string;
  site: SiteName;
  paymentTerms: string;
  notes?: string;
  status: 'Draft' | 'Pending Approval' | 'Revision Requested' | 'Approved' | 'Issued' | 'Rejected' | 'Partially Received' | 'Completed' | 'Cancelled';
  macroStage?: 'New' | 'Open' | 'Closed' | 'Cancelled';
  approvedBy?: string;
  approvedAt?: string;
  approvalRemarks?: string;
  rejectionReason?: string;
  managerRejectionComment?: string;
  revisionCount?: number;
  revisionHistory?: PoRevisionLog[];
  supplierEmail?: string;
  emailSent?: boolean;
  emailSentAt?: string;
  totalItems: number;
  totalQty: number;
  totalAmount: number;
  lineItems: PoLineItem[];
}

export interface AsnLineItem {
  id: string;
  poNumber?: string;
  skuCode: string;
  skuDescription: string;
  uom: string;
  shippedQty: number;
  lotNumber: string;
  expiryDate: string;
  unitPrice?: number;
  totalAmount?: number;
  selected?: boolean;
}

export interface AsnRevisionLog {
  revisionNumber: number;
  requestedAt: string;
  managerComment: string;
  resubmittedAt?: string;
  resubmittedNotes?: string;
}

export interface AsnPalletDetail {
  palletNumber: number;
  palletLpn: string;
  skuCode: string;
  skuDescription: string;
  qty: number;
  uom: string;
  lotNumber: string;
  expiryDate: string;
  targetBin?: string;
  targetZone?: string;
  weightKg?: number;
  palletType?: string;
  stackable?: boolean;
}

export interface AsnNotice {
  id: string;
  asnNumber: string;
  poNumber: string;
  supplierClientId: string;
  supplierName: string;
  carrierName: string;
  truckPlateNumber: string;
  containerNumber?: string;
  sealNumber?: string;
  shippedDate: string;
  expectedArrivalDate: string;
  expectedArrivalTime: string;
  originCity: string;
  destinationSite: SiteName;
  driverName: string;
  driverPhone: string;
  reeferTempTargetC?: number;
  assignedGateNumber?: string;
  gateArrivalTimestamp?: string;
  managerRejectionComment?: string;
  revisionCount?: number;
  revisionHistory?: AsnRevisionLog[];
  status: 'Pending Approval' | 'Revision Requested' | 'In Transit' | 'Arrived at Gate' | 'Received & Docked' | 'Cancelled';
  totalPackagesCount: number;
  totalWeightKg: number;
  palletCount?: number;
  palletType?: 'Euro (1200x800mm)' | 'Industrial (1200x1000mm)' | 'Plastic Hygienic Pallet' | 'Wooden ISPM-15' | 'Custom';
  palletHeightM?: number;
  palletGrossWeightKg?: number;
  stackability?: 'Stackable (Max 2 Tiers)' | 'Non-Stackable (Fragile)' | 'Heavy Bottom Base Only';
  targetTemperatureZone?: 'Deep Freeze (-25°C to -18°C)' | 'Chilled (+2°C to +4°C)' | 'Controlled Ambient (+15°C to +25°C)';
  preAssignedZone?: string;
  putawayStrategyDirective?: 'FEFO (First-Expired-First-Out)' | 'FIFO (First-In-First-Out)' | 'Velocity Fast-Pick';
  pallets?: AsnPalletDetail[];
  notes?: string;
  items: AsnLineItem[];
}

export interface WarehouseGate {
  id: string;
  name: string;
  status: 'Free' | 'Occupied';
  currentTruckPlate?: string;
  currentAsnNumber?: string;
  unloadingTaskInfo?: string;
}

export interface PoApprovalRule extends BaseAuditFields {
  id: string;
  ruleCode: string;
  level: number;
  minAmount: number;
  maxAmount: number;
  approverRole: string;
  site: string;
  autoApprovalAllowed: boolean;
  slaHours: number;
  description?: string;
  status: 'Active' | 'Inactive';
}

export interface ZoneStorageLineRecord extends BaseAuditFields {
  id: string;
  subinventoryId?: string;
  zoneCode: string;
  storageLine: string;
  description?: string;
  status: 'Active' | 'Inactive';
  length_m?: number;
  width_m?: number;
  height_m?: number;
  volume_m3?: number;
  max_weight_capacity_kg?: number;
  total_capacity_units?: number;
}

export interface AisleRackRecord extends BaseAuditFields {
  id: string;
  zoneStorageLineId?: string;
  aisleCode: string;
  rackCode: string;
  maxWeightKg?: string;
  status: 'Active' | 'Inactive';
  length_m?: number;
  width_m?: number;
  height_m?: number;
  volume_m3?: number;
  max_weight_capacity_kg?: number;
  total_capacity_units?: number;
}

export interface RackLayerRecord extends BaseAuditFields {
  id: string;
  aisleRackId?: string;
  layerCode: string;
  type: string;
  heightMeters?: string;
  status: 'Active' | 'Inactive';
  length_m?: number;
  width_m?: number;
  height_m?: number;
  volume_m3?: number;
  max_weight_capacity_kg?: number;
  total_capacity_units?: number;
}

export interface SubinventoryRecord extends BaseAuditFields {
  id: string;
  organizationId?: string;
  code: string;
  type: string;
  description: string;
  defaultCostGroup?: string;
  locatorControlled?: string;
  locatorControlType?: 'NONE' | 'PRESPECIFIED' | 'DYNAMIC' | 'ITEM_LEVEL';
  defaultLocatorId?: string;
  allowNegativeBalance?: boolean;
  pickingOrder?: number;
  enableCartonization?: boolean;
  status: 'Active' | 'Inactive';
}

export interface StockLocatorRecord extends BaseAuditFields {
  id: string;
  rackLayerId?: string;
  code: string;
  subinventory: string;
  capacityUnits?: number;
  capacity_units?: number;
  status: 'Active' | 'Inactive';
  length_m?: number;
  width_m?: number;
  height_m?: number;
  volume_m3?: number;
  max_weight_kg?: number;
  // Oracle WMS 3D Spatial & Task Attributes
  coordX?: number;
  coordY?: number;
  coordZ?: number;
  subinventoryId?: string;
  locatorType?: string;
  pickingOrder?: number;
  droppingOrder?: number;
}

export interface HierarchyValidationIssue {
  level: 'Zone' | 'Rack' | 'Layer' | 'Bin';
  id: string;
  code: string;
  rule: string;
  expected: number;
  actual: number;
  message: string;
}

export interface HierarchyValidationReport {
  success: boolean;
  totalZones: number;
  totalRacks: number;
  totalLayers: number;
  totalBins: number;
  isValid: boolean;
  discrepancyCount: number;
  issues: HierarchyValidationIssue[];
}

export interface InAppNotification extends BaseAuditFields {
  id: string;
  title: string;
  message: string;
  category: 'Inbound' | 'Quality' | 'Inventory' | 'Outbound' | 'System';
  notificationType: 'PO_CREATED' | 'PO_APPROVED' | 'PO_REJECTED' | 'ASN_SUBMITTED' | 'ASN_APPROVED' | 'GRN_VERIFIED' | 'GRN_VARIANCE_ALERT' | string;
  priority: 'Normal' | 'High' | 'Critical' | 'Info';
  entityId?: string;
  entityType?: string;
  actionUrl?: string;
  targetSite?: string;
  targetUserId?: string;
  targetRole?: string;
  isRead: boolean;
  readAt?: string;
  createdDate?: string;
}

export interface SupplierDebitNoteItem {
  skuCode: string;
  skuDescription: string;
  uom: string;
  orderedQty: number;
  receivedQty: number;
  shortageQty: number;
  unitPrice: number;
  shortageAmount: number;
  reason?: string;
  selected?: boolean;
}

export interface SupplierDebitNote {
  id: string;
  debitNoteNumber: string;
  poId: string;
  poNumber: string;
  grnNumber?: string;
  supplierClientId?: string;
  supplierName: string;
  supplierEmail?: string;
  site: SiteName;
  issueDate: string;
  totalShortageQty: number;
  taxableAmount: number;
  gstRatePct: number;
  gstAmount: number;
  totalDebitAmount: number;
  status: 'Draft' | 'Issued' | 'Acknowledged' | 'Settled';
  remarks?: string;
  createdBy?: string;
  createdAt?: string;
  items: SupplierDebitNoteItem[];
}

export interface WmsQaRejectionDetail {
  id?: string;
  grnId: string;
  grnLineItemId: string;
  fuaId?: string;
  skuCode: string;
  skuName?: string;
  batchNumber?: string;
  lotNumber?: string;
  sampleInspectedQty: number;
  rejectedQty: number;
  uom: string;
  defectCode: string;
  defectCategory: string;
  defectSeverity: 'Critical' | 'Major' | 'Minor';
  inspectionMethod?: string;
  photoEvidenceUrlsJson?: string;
  correctiveActionRequired: boolean;
  inspectorUserId: string;
  inspectorName: string;
  inspectionDate?: string;
  status: 'LOGGED' | 'UNDER_REVIEW' | 'DISPOSITIONED' | 'RESOLVED';
  dispositionRecordId?: string;
  remarks?: string;
  createdBy?: string;
  createdAt?: string;
}

export interface WmsRmaLine {
  id?: string;
  rmaHeaderId?: string;
  lineNumber?: number;
  skuCode: string;
  skuName?: string;
  expectedQty: number;
  receivedQty?: number;
  acceptedQty?: number;
  rejectedQty?: number;
  uom: string;
  batchNumber?: string;
  originalUnitPrice?: number;
  restockFee?: number;
  materialStatus?: 'RETURNS_HOLD' | 'QUARANTINE' | 'AVAILABLE' | 'SCRAP';
  dispositionAction?: 'RESTOCK' | 'SCRAP' | 'REWORK' | 'RTV_VENDOR';
  assignedZone?: string;
  assignedBin?: string;
  notes?: string;
}

export interface WmsRmaHeader {
  id?: string;
  rmaNumber?: string;
  clientId: string;
  clientName: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  originalOrderNumber?: string;
  originalInvoiceNumber?: string;
  warehouseId: string;
  warehouseName?: string;
  returnType: 'CUSTOMER_RETURN' | 'COMMERCIAL_REJECT' | 'RECALL';
  returnReason: string;
  status?: 'REQUESTED' | 'APPROVED' | 'IN_TRANSIT' | 'RECEIVED' | 'PARTIALLY_RECEIVED' | 'INSPECTED' | 'CLOSED' | 'CANCELLED';
  totalExpectedQty?: number;
  totalReceivedQty?: number;
  carrierName?: string;
  trackingNumber?: string;
  authorizedBy?: string;
  authorizedAt?: string;
  notes?: string;
  lines: WmsRmaLine[];
  createdBy?: string;
  createdAt?: string;
}

export interface WmsInventoryTransactionHistory {
  id?: string;
  transactionNumber?: string;
  transactionDate?: string;
  transactionType: string;
  warehouseId: string;
  warehouseName?: string;
  skuCode: string;
  skuName?: string;
  batchNumber?: string;
  lpnNumber?: string;
  fromZone?: string;
  fromBin?: string;
  toZone?: string;
  toBin?: string;
  fromStatus?: string;
  toStatus?: string;
  beforeQty: number;
  deltaQty: number;
  afterQty: number;
  uom: string;
  referenceDocType: string;
  referenceDocNumber: string;
  referenceLineId?: string;
  reasonCode: string;
  reasonRemarks?: string;
  transactedByUserId?: string;
  transactedByUserName: string;
  transactedByUserRole: string;
  isReversal?: boolean;
  reversedTransactionId?: string;
  createdAt?: string;
}

export interface DesktopInventoryAdjustmentDto {
  warehouseId: string;
  warehouseName?: string;
  skuCode: string;
  batchNumber?: string;
  lpnNumber?: string;
  zone?: string;
  bin?: string;
  targetEntity: 'Fua' | 'GrnLineItem' | 'Manual';
  entityId?: string;
  newQty: number;
  reasonCode: string;
  reasonRemarks?: string;
  referenceDocNumber?: string;
}

export interface UserAccessLog {
  id?: string;
  userId?: string;
  username: string;
  action: 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGOUT' | 'TOKEN_REFRESH' | 'PASSWORD_CHANGE';
  status: 'SUCCESS' | 'FAILURE';
  failureReason?: string;
  ipAddress?: string;
  userAgent?: string;
  site?: string;
  role?: string;
  timestamp: string;
  createdAt?: string;
}

export interface SystemErrorLog {
  id?: string;
  errorTraceId?: string;
  source: string;
  message: string;
  exceptionType?: string;
  stackTrace?: string;
  path?: string;
  httpMethod?: string;
  statusCode: number;
  userId?: string;
  userName?: string;
  userRole?: string;
  ipAddress?: string;
  timestamp: string;
  createdAt?: string;
}

export interface SecurityAuditLog {
  id?: string;
  action: string;
  targetType: 'User' | 'Role' | 'UserGroup' | 'Permission';
  targetId: string;
  targetName: string;
  oldValueJson?: string;
  newValueJson?: string;
  remarks?: string;
  changedByUserId?: string;
  changedByUserName: string;
  changedByUserRole: string;
  ipAddress?: string;
  timestamp: string;
  createdAt?: string;
}

export interface AuditLogSummaryDto {
  totalLoginsToday: number;
  failedLoginsToday: number;
  securityEventsToday: number;
  systemErrorsToday: number;
}

export interface WmsLpnNestingHistory {
  id?: string;
  parentLpn: string;
  childLpn: string;
  operation: 'NEST_PACK' | 'UNNEST_UNPACK' | 'CONSOLIDATE' | 'DISSOLVE';
  parentContainerType: 'PLT' | 'CNT' | 'TOT' | 'DRM';
  childContainerType: 'TOT' | 'CTN' | 'BAG' | 'DRM';
  nestingLevel: number;
  skuCode?: string;
  qtyContained: number;
  uom: string;
  grossWeightKg?: number;
  tareWeightKg?: number;
  warehouseId: string;
  currentZone?: string;
  currentBin?: string;
  status: 'ACTIVE' | 'DISSOLVED';
  performedByUserId?: string;
  performedByUserName: string;
  performedByUserRole: string;
  remarks?: string;
  timestamp: string;
  createdAt?: string;
}

export interface NestLpnRequestDto {
  parentLpn: string;
  childLpn: string;
  parentContainerType: string;
  childContainerType: string;
  nestingLevel?: number;
  skuCode?: string;
  qtyContained: number;
  uom?: string;
  grossWeightKg?: number;
  warehouseId: string;
  zone?: string;
  bin?: string;
  remarks?: string;
}

export interface UnnestLpnRequestDto {
  parentLpn: string;
  childLpn: string;
  remarks?: string;
}

export interface LpnNestingNodeDto {
  lpn: string;
  containerType: string;
  level: number;
  status: string;
  skuCode?: string;
  qty: number;
  uom: string;
  zone?: string;
  bin?: string;
  children: LpnNestingNodeDto[];
}

export interface WmsLotGenealogy {
  id?: string;
  transactionNumber: string;
  transactionType: 'SPLIT' | 'MERGE' | 'DILUTION' | 'REGRADE';
  parentLotNumber: string;
  childLotNumber: string;
  skuCode: string;
  skuName?: string;
  parentQtyBefore: number;
  parentQtyDeducted: number;
  parentQtyAfter: number;
  childQtyCreated: number;
  yieldLossQty?: number;
  uom: string;
  parentExpiryDate?: string;
  childExpiryDate?: string;
  parentTempReading?: number;
  childTempReading?: number;
  parentQualityStatus?: string;
  childQualityStatus?: string;
  reasonCode: string;
  remarks?: string;
  warehouseId: string;
  performedByUserId?: string;
  performedByUserName: string;
  performedByUserRole: string;
  timestamp: string;
  createdAt?: string;
}

export interface LotSplitItemDto {
  childLotNumber: string;
  qty: number;
  targetLpn?: string;
  targetZone?: string;
  targetBin?: string;
  expiryDate?: string;
  tempReading?: number;
}

export interface LotSplitRequestDto {
  sourceFuaId: string;
  parentLotNumber: string;
  skuCode: string;
  warehouseId: string;
  reasonCode: string;
  remarks?: string;
  splits: LotSplitItemDto[];
}

export interface LotMergeSourceDto {
  fuaId: string;
  lotNumber: string;
  qtyToMerge: number;
}

export interface LotMergeRequestDto {
  resultantLotNumber: string;
  skuCode: string;
  warehouseId: string;
  targetLpn?: string;
  targetZone?: string;
  targetBin?: string;
  reasonCode: string;
  remarks?: string;
  sources: LotMergeSourceDto[];
}

export interface LotGenealogyTraceResultDto {
  targetLotNumber: string;
  skuCode: string;
  upstreamAncestors: WmsLotGenealogy[];
  downstreamDescendants: WmsLotGenealogy[];
  activeInventoryLocations: FuaItem[];
}

// 7. Return to Vendor (RTV) Reverse Logistics
export interface WmsRtvLine {
  id?: string;
  rtvOrderId?: string;
  lineNumber?: number;
  fuaId?: string;
  lpnNumber: string;
  skuCode: string;
  skuName?: string;
  lotNumber?: string;
  expiryDate?: string;
  quantity: number;
  uom: string;
  unitPrice: number;
  totalAmount?: number;
  sourceZone: string;
  sourceBin: string;
  defectCategory: string;
  defectRemarks?: string;
  pickStatus?: 'PENDING' | 'PICKED' | 'DISPATCHED';
  pickedAt?: string;
  pickedBy?: string;
  createdAt?: string;
}

export interface WmsRtvOrder {
  id?: string;
  rtvNumber: string;
  vendorRmaNumber: string;
  supplierClientId: string;
  supplierName: string;
  supplierEmail?: string;
  poNumber?: string;
  grnNumber?: string;
  warehouseId: string;
  site: string;
  debitNoteId?: string;
  debitNoteNumber?: string;
  creditNoteNumber?: string;
  creditNoteAmount?: number;
  creditNoteReceivedAt?: string;
  totalItemsCount?: number;
  totalQuantity: number;
  totalAmount: number;
  status: 'RTV_DRAFT' | 'RTV_AUTHORIZED' | 'RTV_PICKED' | 'RTV_DISPATCHED' | 'RTV_CLOSED' | 'RTV_CANCELLED';
  carrierName?: string;
  vehicleNumber?: string;
  trackingNumber?: string;
  dockDoor?: string;
  dispatchedAt?: string;
  dispatchedBy?: string;
  closedAt?: string;
  closedBy?: string;
  remarks?: string;
  createdAt?: string;
  createdBy?: string;
  lines?: WmsRtvLine[];
}

export interface WmsRtvPickTask {
  id: string;
  taskNumber: string;
  rtvOrderId: string;
  rtvLineId: string;
  lpnNumber: string;
  quarantineBin: string;
  skuCode: string;
  quantity: number;
  targetStagingLocation: string;
  status: 'ASSIGNED' | 'PICKED' | 'DISPATCHED';
  assignedToUserId?: string;
  confirmedAt?: string;
  confirmedBy?: string;
  createdAt: string;
}

export interface QuarantineTransferDto {
  fuaId: string;
  lpnNumber?: string;
  targetQuarantineBin: string;
  defectCategory: string;
  reason: string;
  warehouseId: string;
}

export interface CreateRtvLineDto {
  fuaId?: string;
  lpnNumber: string;
  skuCode: string;
  skuName?: string;
  lotNumber?: string;
  expiryDate?: string;
  quantity: number;
  uom: string;
  unitPrice: number;
  sourceZone?: string;
  sourceBin?: string;
  defectCategory: string;
  defectRemarks?: string;
}

export interface CreateRtvOrderDto {
  vendorRmaNumber: string;
  supplierClientId: string;
  supplierName: string;
  supplierEmail?: string;
  poNumber?: string;
  grnNumber?: string;
  warehouseId: string;
  site: string;
  carrierName?: string;
  remarks?: string;
  lines: CreateRtvLineDto[];
}

export interface RtvPickConfirmDto {
  taskId: string;
  scannedLpn: string;
  targetStagingLocation?: string;
  remarks?: string;
}

export interface RtvShipConfirmDto {
  scannedDockDoor: string;
  carrierName?: string;
  vehicleNumber?: string;
  trackingNumber?: string;
  dispatchRemarks?: string;
}

export interface RtvCreditReconciliationDto {
  creditNoteNumber: string;
  creditNoteAmount: number;
  settlementRemarks?: string;
}




export interface WmsContainerLoadRelationship extends BaseAuditFields {
  id: string;
  skuCode: string;
  skuDescription?: string;
  containerBoxCode: string;
  containerDescription?: string;
  maxUnitsPerContainer: number;
  uom: string;
  site: string;
  isActive: boolean;
  remarks?: string;
}

export interface WmsCartonGroup extends BaseAuditFields {
  id: string;
  groupCode: string;
  groupName: string;
  description?: string;
  site: string;
  allowedBoxCodes?: string;
  isActive: boolean;
}

export interface WmsCartonizationRule extends BaseAuditFields {
  id: string;
  ruleCode: string;
  ruleName: string;
  priority: number;
  customerName?: string;
  customerTier?: string;
  carrier?: string;
  orderType?: string;
  itemCategory?: string;
  cartonGroup?: string;
  targetBoxCode: string;
  maxWeightKg?: number;
  minQty?: number;
  maxQty?: number;
  site: string;
  isActive: boolean;
  remarks?: string;
}

export interface MobilePackRequestDto {
  targetLpn: string;
  skuCode: string;
  qty: number;
  uom?: string;
  orderId?: string;
  boxTypeCode?: string;
  fromLocation?: string;
  operatorName: string;
  site: string;
}

export interface MobileUnpackRequestDto {
  sourceLpn: string;
  skuCode: string;
  qty: number;
  toLocation?: string;
  reason?: string;
  operatorName: string;
  site: string;
}

export interface MobileSplitRequestDto {
  sourceLpn: string;
  targetLpn: string;
  skuCode: string;
  splitQty: number;
  targetBoxTypeCode?: string;
  operatorName: string;
  site: string;
}

export interface MobileBulkPackRequestDto {
  criteriaType: 'SALES_ORDER' | 'DELIVERY' | 'STAGING_LANE' | string;
  criteriaValue: string;
  targetBoxTypeCode?: string;
  autoCartonize?: boolean;
  operatorName: string;
  site: string;
}

export interface MobilePackingResponseDto {
  success: boolean;
  message: string;
  operation: string;
  lpn: string;
  skuCode?: string;
  qty?: number;
  location?: string;
  suggestedBoxCode?: string;
  allocatedCartonCount?: number;
  totalUnitsPacked?: number;
  status?: string;
  cartonId?: string;
  currentWeightKg?: number;
  generatedContainers?: string[];
  parentLpn?: string;
  boxTypeCode?: string;
  timestamp?: string;
}

export interface WmsTransactionReason {
  id?: string;
  reasonCode: string;
  description: string;
  reasonType: 'SHIPPING_EXCEPTION' | 'PICKING_SHORTAGE' | 'RECEIVING_DISCREPANCY' | 'CYCLE_COUNT' | string;
  systemAction: 'NONE' | 'SPLIT_DELIVERY' | 'MOVE_TO_QUARANTINE' | 'TRIGGER_CYCLE_COUNT' | 'LOCK_LPN' | string;
  targetMaterialStatus?: string;
  isMobileEnabled: boolean;
  isActive: boolean;
}

export interface WmsRaInterfaceLine {
  id: string;
  interfaceLineId: string;
  salesOrderNumber: string;
  deliveryId: string;
  deliveryNumber: string;
  lineType: 'LINE' | 'FREIGHT' | string;
  skuCode?: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  lineAmount: number;
  grossWeightKg: number;
  freightCarrier?: string;
  waybillBolNumber?: string;
  status: 'AWAITING_TRANSFER' | 'INTERFACED' | 'VALIDATION_ERROR' | 'BILLED' | string;
  rejectionReason?: string;
  arInvoiceNumber?: string;
  interfacedAt?: string;
  site?: string;
  createdAt?: string;
}

export interface AutoInvoiceSummary {
  totalLines: number;
  awaitingCount: number;
  interfacedCount: number;
  errorCount: number;
  totalInvoicedRevenue: number;
  totalFreightRevenue: number;
  pendingRevenue: number;
}

export interface EzShipRequest {
  deliveryOrTripId: string;
  dockDoor?: string;
  vehicleNumber?: string;
  driverName?: string;
  carrier?: string;
  operatorName?: string;
  site?: string;
}

export interface ShortShipRequest {
  deliveryId: string;
  loadedPalletLpns: string[];
  reasonCode: string;
  remarks?: string;
  leaveStagedInLane: boolean;
  vehicleNumber?: string;
  driverName?: string;
  carrier?: string;
  dockDoor?: string;
  operatorName?: string;
}

export interface ShortShipResult {
  success: boolean;
  message: string;
  shippedDeliveryNumber: string;
  backorderDeliveryNumber: string;
  shippedUnits: number;
  backorderedUnits: number;
  actualShippedWeightKg: number;
  plannedFreightAmount: number;
  recalculatedFreightAmount: number;
  bolNumber: string;
  optionTaken: string;
  returnPutawayTaskId?: string;
}

export interface DockLpnDamageRequest {
  palletLpn: string;
  deliveryId?: string;
  reasonCode: string;
  quarantineLocator?: string;
  remarks?: string;
  operatorName?: string;
  site?: string;
}

export interface LpnDamageResult {
  success: boolean;
  message: string;
  palletLpn: string;
  previousLocation: string;
  quarantineLocation: string;
  materialStatus: string;
  systemActionExecuted: string;
  transactionId: string;
}

export interface AutoInvoiceBatchResult {
  processedCount: number;
  succeededCount: number;
  failedCount: number;
  totalInvoicedAmount: number;
  generatedInvoiceNumbers: string[];
  validationErrors: string[];
  message: string;
}

