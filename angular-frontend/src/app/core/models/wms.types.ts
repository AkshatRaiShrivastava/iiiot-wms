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

export interface EmployeeSkillItem extends BaseAuditFields {
  id: string; // Employee_ID (e.g. EMP001)
  name: string;
  employmentType: 'Direct' | 'Agency' | 'Contractor';
  agencyName?: string | null;
  homeSite: string;
  shift: string;
  skillTags: string;
  rfidBadge: string;
  wearableId: string;
  bleTag: string;
  forkliftCertExpiry: string;
  coldChainCertExpiry: string;
  hazmatCertExpiry: string;
  medicalFitnessExpiry: string;
  certificationAlert: string;
  hourlyCostInr: number;
  status: 'Active' | 'Inactive';
}

export interface UserSkillMapping extends BaseAuditFields {
  id: string;
  userId: string;
  skillId: string;
  skillCode?: string;
  skillName?: string;
  certifiedDate: string;
  expiryDate: string;
  mfgDate?: string;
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


export interface Supplier {
  id: string;
  supplierCode: string;
  name: string;
  gstin: string;
  state: string;
  city: string;
  pincode: string;
  clientId: string;
  clientName: string;
  asnChannel: 'EDI 856' | 'Portal' | string;
  vendorRating: 'A' | 'B' | 'C' | string;
  otifPctLast90d: number;
  status: 'Active' | 'Inactive';
  contactEmail?: string;
  phone?: string;
  createdAt?: string;
  updatedAt?: string;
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

export interface SkuItem extends BaseAuditFields {
  id: string;
  code: string;
  description: string;
  clientId: string;
  clientName: string;
  presentation?: string;
  uom: string;
  fefoEnabled?: boolean;
  tempRequirement?: 'Freezer (-18�C)' | 'Cold Room (2-8�C)' | 'Chilled (8-15�C)' | 'Ambient (15-25�C)' | string;
  status: 'Active' | 'Inactive';
  weightKg?: number;
  grossWeightKg?: number;
  tareWeightKg?: number;
  weightTolerancePct?: number;
  unitPrice?: number;
  category?: string;

  // 35 Standard Regulatory SKU Fields & Packaging Hierarchy
  hsnCode?: string;
  gstPct?: number;
  baseUoM?: string;
  unitNetWtKg?: number;
  unitsPerCase?: number;
  casesPerPallet?: number;
  unitsPerPallet?: number;
  caseGrossWtKg?: number;
  caseDimsLxWxHCm?: string;
  tempClass?: 'FROZEN' | 'CHILL' | 'DRY' | 'DEEP_FREEZE' | string;
  storageMinC?: number;
  storageMaxC?: number;
  allowedZones?: string;
  shelfLifeDays?: number;
  minRslAtReceiptPct?: number;
  rotationRule?: 'FEFO' | 'FIFO' | 'FMFO' | 'LEFO' | string;
  lotTracked?: boolean;
  serialTracked?: boolean;
  hazmatClass?: string;
  unNumber?: string | null;
  fragile?: boolean;
  ean13Barcode?: string;
  rfidTagEnabled?: boolean;
  abcClass?: 'A' | 'B' | 'C' | string;
  minQty?: number;
  maxQty?: number;
  reorderQty?: number;
  unitPriceInr?: number;
  stockedAt?: string;

  // Compatibility & Dimensions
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
  palletQty?: number;
  caseQty?: number;
  isContainer?: boolean;
  cartonGroup?: string;
  containerType?: string;
  interiorVolumeM3?: number;
  maxWeightCapacityKg?: number;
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
  allocationRule: 'FEFO' | 'Velocity' | 'Quarantine Isolation' | 'QC Hold' | 'STAGE_TRANSFER';
  status: 'Pending' | 'Assigned' | 'In Progress' | 'Confirmed';
  site: SiteName;
  tempCompatible: boolean;
  taskType?: 'INBOUND_PUTAWAY' | 'OUTBOUND_STAGING' | string;
  sourceLocation?: string;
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

  // --- 30-Column Standard Dispatch Load Specification ---
  dispatchId?: string;
  dispatchDate?: string;
  warehouseCode?: string;
  soNumbers?: string;
  customerIds?: string;
  transporterId?: string;
  transporterName?: string;
  vehicleNo?: string;
  driverId?: string;
  palletsManifest?: number;
  palletsLoaded?: number;
  loadWeightKg?: number;
  vehicleCapacityKg?: number;
  weightUtilisationPct?: number;
  invoiceValueInr?: number;
  consignorState?: string;
  consigneeState?: string;
  supplyType?: string;
  ewbRequired?: string | boolean;
  ewbNo?: string;
  ewbValidUntil?: string;
  distanceKm?: number;
  sealNo?: string;
  loadingVideoUri?: string;
  loadVerification?: string;
  gateOutTime?: string;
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

export interface CartonPackItem {
  skuCode: string;
  skuDescription?: string;
  qty: number;
  weightKg: number;
  volumeM3: number;
}

export interface CartonPackageDetail {
  packageNumber: number;
  boxTypeCode: string;
  description: string;
  lengthM: number;
  widthM: number;
  heightM: number;
  maxVolumeM3: number;
  calculatedVolumeM3: number;
  volumeUtilizationPct: number;
  maxWeightKg: number;
  calculatedWeightKg: number;
  items: CartonPackItem[];
  dimensionFitPass?: boolean;
  containerLoadOverrideApplied?: boolean;
}

export interface CartonizationResult {
  orderId: string;
  suggestedBoxCode: string;
  totalCalculatedVolumeM3: number;
  totalCalculatedWeightKg: number;
  description: string;
  packages?: CartonPackageDetail[];
  totalCartonsRequired?: number;
  appliedRuleCode?: string;
  appliedRuleType?: string;
  reasonRationale?: string;
}

export interface WmsTaskTypeRule {
  id: string;
  ruleCode: string;
  ruleName: string;
  priority: number;
  taskType: 'FORKLIFT' | 'REACH_TRUCK' | 'PALLET_JACK' | 'CART' | string;
  minWeightKg?: number;
  maxWeightKg?: number;
  minRackLevel?: number;
  maxRackLevel?: number;
  packagingLevel?: 'Full_Pallet' | 'Case' | 'Piece' | string;
  zone?: string;
  requiredEquipment: string;
  requiredSkill?: string;
  suggestedBoxCode?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface ShortPickRequestDto {
  actualFoundQty: number;
  exceptionReason: string;
  operatorName?: string;
  toLpn?: string;
}

export interface ShortPickResultDto {
  taskId: string;
  confirmedQty: number;
  shortQty: number;
  cycleCountTaskId?: string;
  replacementTaskId?: string;
  message: string;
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
  status: 'Assigned' | 'In Progress' | 'Complete' | 'Exception' | 'ShortComplete';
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
  confirmedQty?: number;
  shortQty?: number;
  exceptionReason?: string;
  cycleCountTaskId?: string;
  packagingLevel?: 'Full_Pallet' | 'Case' | 'Piece' | string;
  requiredSkill?: string;
  // Pre-Pack Quality & Damage Audit fields
  prePackQcStatus?: 'PENDING' | 'PASSED' | 'DAMAGED_HOLD';
  prePackQcAuditedBy?: string;
  prePackQcAuditedAt?: string;
  prePackQcDamageReason?: string;
  prePackQcDamagedQty?: number;
  prePackQcRemarks?: string;

  // --- 22-Column Specification: 8 Missing Fields ---
  lotNo?: string;
  expiryDate?: string;
  warehouseCode?: string;
  uom?: string;
  serialCapture?: 'Y' | 'N' | string;
  pickMethod?: 'Voice Pick' | 'RF Scanner' | 'Pick-to-Light' | 'Cluster Pick' | string;
  startTime?: string;
  endTime?: string;

  // --- 22-Column Specification: Aliases & Alternative Property Names ---
  pickTaskId?: string;
  soNo?: string;
  soLine?: string;
  fuaCode?: string;
  fromBin?: string;
  qtyToPick?: number;
  qtyPicked?: number;
  operator?: string;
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

export interface EquipmentItem extends BaseAuditFields {
  id: string; // e.g. FL-001, RT-001, etc.
  code: string;
  name: string;
  type: string;
  makeModel?: string;
  warehouseCode?: string; // WH-BHW, WH-NDA
  engineHours?: number | null;
  serviceIntervalHrs?: number | null;
  lastServiceDate?: string | null;
  hoursToNextService?: number | null;
  voltageV?: number | null;
  powerSource?: string | null;
  batteryPct?: number | null;
  telematicsId?: string | null;
  bleTag?: string | null;
  capacityKg?: number;
  status: string;
  assignedOperator?: string;
  site?: SiteName | string;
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

export interface LocationNode extends BaseAuditFields {
  id: string;
  zoneCode: string;
  zoneName: string;
  warehouseCode: string;
  buildingCode: string;
  zoneType: 'Freezer' | 'Cold Room' | 'Chilled' | 'Ambient';
  tempClass: 'FROZEN' | 'CHILL' | 'DRY' | 'DEEP_FREEZE' | string;
  setpointC: number;
  alarmLowC?: number | null;
  alarmHighC?: number | null;
  rhMaxPct?: number | null;
  binCount: number;
  status: 'Active' | 'Inactive';

  // Legacy / physical hierarchy compatibility
  complex?: SiteName;
  building?: string;
  zone?: string;
  tempSetpoint?: number;
  liveUtilizationPct?: number;
  coordX?: number;
  coordY?: number;
  coordZ?: number;
  binLengthM?: number;
  binWidthM?: number;
  binHeightM?: number;
  maxWeightKg?: number;
  dimensionalFitStatus?: string;
  targetTempSetpoint?: number;
}

export interface TransportCompany {
  id: string; // Transporter_ID (e.g. TR001)
  name: string; // Transporter_Name
  gstin: string; // GSTIN
  state?: string; // State
  serviceType?: string; // Service_Type
  cargoTransportType?: string; // Cargo_Transport_Type
  apiIntegration?: string; // API_Integration
  phone: string; // Phone
  status: 'Active' | 'Inactive'; // Status
  carrierCode?: string;
  fleetType?: string;
}

export interface DriverItem {
  id: string; // Driver_ID (e.g. DRV001)
  name: string; // Driver_Name
  transportCompanyId: string; // Transporter_ID
  transportCompanyName: string; // Transporter_Name
  license: string; // Licence_No
  licenseExpiry?: string; // Licence_Expiry
  hazmatEndorsement?: string; // Hazmat_Endorsement ('Y' | 'N')
  mobile?: string; // Mobile
  driverAppEnabled?: string; // Driver_App_Enabled ('Y' | 'N')
  status: string; // Status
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

export interface DeviceSpatialMapping extends BaseAuditFields {
  id: string;
  subinventoryId?: string;
  subinventoryCode?: string;
  locatorId?: string;
  locatorCode?: string;
  deviceType: 'PRINTER' | 'RFID_PORTAL' | 'CCTV_GATE' | 'SCALE';
  deviceId: string;
  deviceName: string;
  ipAddress?: string;
  port?: number;
  protocol?: 'ZPL_SOCKET' | 'MQTT' | 'LLRP' | 'REST_HTTP' | 'RTSP';
  macAddress?: string;
  isDefault: boolean;
  status: 'Active' | 'Inactive' | 'Maintenance';
  site?: SiteName;
}

export interface UserDeviceSession extends BaseAuditFields {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  terminalIdentifier: string;
  assignedEquipmentId?: string;
  assignedEquipmentCode?: string;
  currentSubinventory?: string;
  currentLocator?: string;
  loginTimestamp: string;
  lastHeartbeatTimestamp?: string;
  isActive: boolean;
  site?: SiteName;
}

export interface BusinessFlowLabelAssignment extends BaseAuditFields {
  id: string;
  businessMilestone: 'ON_RECEIPT' | 'PUTAWAY_DROP' | 'QC_REJECT' | 'CARTON_PACK' | 'DISPATCH' | string;
  flowName: string;
  formatCode: string;
  subinventoryFilter?: string;
  targetPrinterType?: string;
  rawZplTemplate?: string;
  isActive: boolean;
  site?: SiteName;
}

export interface ResolvePrinterResult {
  success: boolean;
  printerId?: string;
  printerName?: string;
  ipAddress: string;
  port: number;
  formatCode?: string;
  rawZplTemplate?: string;
  isFallback: boolean;
  message: string;
}

// =========================================================================
// PHASE 2: ENTERPRISE LOGISTICS & ADVANCED PICKING RULES
// =========================================================================

export interface WmsCrossdockRule extends BaseAuditFields {
  id: string;
  ruleCode: string;
  ruleName: string;
  priority: number;
  crossdockType: 'OPPORTUNITY_CROSSDOCK' | 'PLANNED_CROSSDOCK' | string;
  itemCategory?: string;
  customerTier?: string;
  maxTimeFenceHours: number;
  directToStagingLane: string;
  autoAllocate: boolean;
  isActive: boolean;
}

export interface CrossdockEvaluateRequestDto {
  inboundReceiptId: string;
  skuCode: string;
  receivedQty: number;
  lotNumber?: string;
  expiryDate?: string;
  warehouseId?: string;
}

export interface CrossdockEvaluateResultDto {
  isCrossdockMatched: boolean;
  matchedOrderId?: string;
  matchedOrderLineId?: string;
  allocatedQty: number;
  stagingLane?: string;
  crossdockTaskId?: string;
  message: string;
}

export interface WmsPickingStrategy extends BaseAuditFields {
  id: string;
  strategyCode: string;
  strategyName: string;
  priority: number;
  customerTier?: string;
  itemCategory?: string;
  allocationRule: 'FEFO' | 'FIFO' | 'FULL_PALLET_FIRST' | string;
  site?: string;
  description?: string;
  isActive: boolean;
}

export interface WmsTripStop extends BaseAuditFields {
  id: string;
  tripId: string;
  stopSequence: number;
  deliveryId: string;
  deliveryNumber: string;
  customerName: string;
  destinationCity: string;
  shipToAddress: string;
  estimatedArrival?: string;
  stagedDockDoor?: string;
  weightKg: number;
  volumeM3: number;
  status: 'PENDING' | 'LOADED' | 'DISPATCHED' | 'DELIVERED';
}

export interface WmsTrip extends BaseAuditFields {
  id: string;
  tripNumber: string;
  carrierCode: string;
  carrierName: string;
  vehicleType: string;
  licensePlate?: string;
  scheduledDeparture?: string;
  dockDoor?: string;
  status: 'PLANNED' | 'STAGED' | 'LOADING' | 'DISPATCHED' | 'COMPLETED';
  site: string;
  totalDeliveriesCount: number;
  totalStopsCount: number;
  totalWeightKg: number;
  totalVolumeM3: number;
  maxWeightCapacityKg: number;
  maxVolumeCapacityM3: number;
  weightUtilizationPct: number;
  volumeUtilizationPct: number;
  stops?: WmsTripStop[];
}

export interface TripConsolidationRequestDto {
  site: string;
  carrierCode?: string;
  vehicleType?: string;
  scheduledDeparture?: string;
  deliveryIds?: string[];
}

export interface TripDockAssignRequestDto {
  tripId: string;
  dockDoor: string;
}

export interface WmsComplianceLabelRule extends BaseAuditFields {
  id: string;
  ruleCode: string;
  ruleName: string;
  customerId?: string;
  customerName?: string;
  customerTier?: string;
  carrier?: string;
  formatType: 'WALMART_UCC128' | 'AMAZON_SSCC' | 'GS1_128_STANDARD' | string;
  templateCode: string;
  barcodeSymbology: string;
  labelWidthMm: number;
  labelHeightMm: number;
  zplTemplate: string;
  isActive: boolean;
}

export interface ComplianceLabelRenderRequestDto {
  customerId?: string;
  customerTier?: string;
  carrier?: string;
  deliveryId?: string;
  orderId?: string;
  cartonId?: string;
  sscc18?: string;
  destinationZip?: string;
  skuCode?: string;
  lotNumber?: string;
}

export interface ComplianceLabelRenderResultDto {
  ruleCode: string;
  formatType: string;
  templateCode: string;
  barcodeSymbology: string;
  renderedZpl: string;
  message: string;
}

export interface WmsOutboundCallbackLog {
  id: string;
  transmissionId: string;
  dispatchCode: string;
  orderId?: string;
  targetHostErp: string;
  documentType: string;
  protocol?: string;
  trackingNumber?: string;
  carrierCode?: string;
  ewayBillNumber?: string;
  totalUnitsShipped: number;
  status: string;
  shippedAt?: string;
  sentAt?: string;
  createdAt?: string;
  payloadPreview?: string;
  payloadJson?: string;
  httpStatusCode?: number;
  responseMessage?: string;
}

export interface CartonScanItem {
  id: string;
  skuCode: string;
  skuDescription: string;
  targetQty: number;
  scannedQty: number;
  unitWeightKg: number;
  status: 'PENDING' | 'IN_PACKING' | 'PACKED';
  qcStatus?: 'PASSED' | 'DAMAGED_HOLD' | 'PENDING';
  damageReason?: string;
  damagedQty?: number;
}

export interface TrailerLoadingStop {
  stopSequence: number;
  loadingOrder: number; // 1 = First loaded (Nose/Front), 2 = Center, 3 = Last loaded (Tailgate)
  destinationCity: string;
  facilityName: string;
  orderCount: number;
  totalCartons: number;
  totalWeightKg: number;
  status: 'QUEUED' | 'LOADING' | 'VERIFIED';
  palletLpns: string[];
  isLoaded?: boolean;
  trailerSection?: string;
  orderNumbers?: string[];
}




export interface WmsPickingRule {
  ruleId: string;
  ruleCode: string;
  ruleName: string;
  strategyType: string;
  priorityOrder: number;
  zoneType?: string;
  site: string;
  isActive: boolean;
  restrictionsJson?: string;
  sortCriteriaPrimary: 'FEFO' | 'FIFO' | 'LIFO' | 'PICK_VELOCITY' | string;
  sortCriteriaSecondary?: string;
  consistencyConstraint: 'SINGLE_LOT_ONLY' | 'SINGLE_BIN_ONLY' | 'ALLOW_MULTI_LOT' | string;
  zoneRestriction?: string;
  requiredTemperatureMin?: number;
  requiredTemperatureMax?: number;
  createdAt?: string;
  createdBy?: string;
}

export interface WmsStrategyAssignment extends BaseAuditFields {
  id: string;
  assignmentCode: string;
  priority: number;
  customerTier?: string;
  itemCategory?: string;
  orderType?: string;
  strategyId: string;
  strategyCode: string;
  site?: string;
  description?: string;
  isActive: boolean;
}

export interface PickingRuleSimulateRequestDto {
  site?: string;
  skuCode: string;
  requestedQty: number;
  customerTier?: string;
  itemCategory?: string;
  orderType?: string;
  requiredLotNumber?: string;
  zoneRestriction?: string;
  customSortCriteria?: string;
  customConsistency?: string;
}

export interface PickingRuleSimulateResultDto {
  site: string;
  skuCode: string;
  skuDescription: string;
  requestedQty: number;
  matchedStrategyCode: string;
  matchedStrategyName: string;
  appliedRuleCode: string;
  appliedRuleName: string;
  sortCriteriaPrimary: string;
  consistencyConstraint: string;
  zoneRestriction?: string;
  totalAvailableQty: number;
  allocatableQty: number;
  shortageQty: number;
  singleLotSatisfied: boolean;
  status: 'SUCCESS' | 'PARTIAL_SHORTAGE' | 'ERROR';
  message: string;
  simulatedPicks: SimulatedPickDetailDto[];
}

export interface SimulatedPickDetailDto {
  fuaId: string;
  lpnCode: string;
  lotNumber: string;
  binLocation: string;
  zone: string;
  availableQty: number;
  allocatedQty: number;
  expiryDate?: string;
  packagingLevel?: string;
  materialStatus: string;
}

export interface PackStationChecklistDto {
  orderId: string;
  orderNumber: string;
  clientName: string;
  stagingLane: string;
  items: PackStationChecklistItemDto[];
}

export interface PackStationChecklistItemDto {
  id: string;
  skuCode: string;
  skuDescription: string;
  targetQty: number;
  pickedQty: number;
  packedQty: number;
  remainingQty: number;
  uom: string;
  unitWeightKg: number;
  sourceLpn?: string;
  lotNumber?: string;
  status: 'PENDING' | 'IN_PACKING' | 'PACKED';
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

export interface AdminOrderLine {
  id: string;
  orderId: string;
  lineNumber: number;
  skuCode: string;
  skuDescription?: string;
  orderedQty: number;
  allocatedQty: number;
  pickedQty: number;
  packedQty: number;
  shippedQty: number;
  availableWarehouseQty: number;
  shortageQty: number;
  stockAvailabilityStatus: 'IN_STOCK' | 'PARTIAL' | 'OUT_OF_STOCK' | string;
  deliveryId?: string;
  deliverySequence?: number;
  uom: string;
  status: string;
  requiredLotNumber?: string;
  allocatedLocation?: string;
}

export interface AdminDeliverySummary {
  id: string;
  deliveryNumber: string;
  orderId: string;
  deliverySequence: number;
  deliveryType: 'STANDARD' | 'PARTIAL_INITIAL' | 'BACKORDER_REMAINDER' | string;
  status: string;
  totalLinesCount: number;
  totalUnits: number;
  waveId?: string;
  carrier?: string;
  isBackorderDelivery: boolean;
  linkedInboundPoNumber?: string;
  holdReason?: string;
}

export interface AdminPipelineOrder {
  id: string;
  orderId: string;
  clientId: string;
  clientName: string;
  lineCount: number;
  priority: 'Standard' | 'Rush' | 'Emergency' | string;
  cutoffTime: string;
  status: string;
  currentStage: 'Booked' | 'Waved' | 'Picking' | 'Packed' | 'Staged' | 'Shipped' | string;
  stageIndex: number;
  site: string;
  carrier?: string;
  destinationCity?: string;
  shipToAddress?: string;
  customerTier: string;
  scheduledShipDate?: string;
  createdAt?: string;

  totalOrderedQty: number;
  totalAllocatedQty: number;
  totalPickedQty: number;
  totalPackedQty: number;
  totalShippedQty: number;

  allocatedPct: number;
  pickedPct: number;
  packedPct: number;
  shippedPct: number;

  waveId?: string;
  waveNumber?: string;
  pickTasksCount: number;
  completedPickTasksCount: number;
  cartonsCount: number;
  cartonIds: string[];
  stagingLane?: string;
  dispatchId?: string;
  vehicleNo?: string;

  isOnHold: boolean;
  holdReason?: string;
  isBackordered: boolean;
  hasShortPick: boolean;
  isSlaBreachWarning: boolean;

  allowPartialDelivery: boolean;
  deliverySplitStatus: 'SINGLE' | 'PARTIALLY_DELIVERED' | 'SPLIT_ACTIVE' | string;
  deliveryCount: number;
  deliveries: AdminDeliverySummary[];

  lines: AdminOrderLine[];
}

export interface SplitLineItemDto {
  orderLineId: string;
  skuCode: string;
  shipNowQty: number;
  backorderQty: number;
}

export interface SplitOrderDeliveryRequestDto {
  orderId: string;
  operatorName?: string;
  splitLines: SplitLineItemDto[];
  autoWavePartialDelivery: boolean;
  placeBackorderOnHold: boolean;
  linkedInboundPoNumber?: string;
}

export interface SplitOrderDeliveryResultDto {
  success: boolean;
  message: string;
  delivery1Number: string;
  delivery2Number: string;
  totalShipNowUnits: number;
  totalBackorderUnits: number;
}

export interface AdminOrderTimelineEvent {
  id: string;
  orderId: string;
  stage: string;
  title: string;
  description: string;
  timestamp: string;
  operator: string;
  status: 'Completed' | 'Warning' | 'Failed' | 'Info' | string;
  icon: string;
}

export interface AdminOrderHoldRequest {
  isHold: boolean;
  reason: string;
  changedBy?: string;
}

export interface AdminOrderPriorityRequest {
  priority: string;
  changedBy?: string;
}

export interface AdminOrderBatchRequest {
  orderIds: string[];
  action: 'BATCH_WAVE' | 'BATCH_HOLD' | 'BATCH_RELEASE' | 'BATCH_CANCEL' | 'CHANGE_CARRIER' | 'RUSH_PRIORITY' | string;
  payload?: string;
  operator?: string;
}

export interface AdminOrderBatchResult {
  totalRequested: number;
  succeededCount: number;
  failedCount: number;
  messages: string[];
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


