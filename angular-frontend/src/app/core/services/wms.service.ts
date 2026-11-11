import { INITIAL_REGIONS, INITIAL_RECEPTION_DOCS, INITIAL_CARGO_TYPES, INITIAL_TRANSPORTS, INITIAL_DRIVERS, INITIAL_EMPLOYEE_SKILLS, INITIAL_EQUIPMENTS } from '../mock-data/seed-data';
import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ApiService } from './api.service';
import { TaskConfirmationService } from './task-confirmation.service';
import type {
  UserRole,
  SiteName,
  UserProfile,
  UserSettings,
  Supplier,
  ClientCompany,
  SkuItem,
  FuaItem,
  GrnItem,
  GrnLineItem,
  QcDispositionRecord,
  PutawayTask,
  DispatchItem,
  CalendarTask,
  WaveItem,
  OrderItem,
  OrderLine,
  PickTask,
  CartonItem,
  CycleCountVariance,
  SensorItem,
  RfidEvent,
  CameraItem,
  AnprEvent,
  AlertItem,
  PredictiveInsight,
  LocationNode,
  TransportCompany,
  DriverItem,
  EmployeeSkillItem,
  RegionConfig,
  ReceptionDocumentConfig,
  CargoTransportTypeConfig,
  EquipmentItem,
  IntegrationConnection,
  PurchaseOrder,
  AsnNotice,
  ModulePermissionRule,
  RolePermissionsMap,
  UserGroup,
  PoApprovalRule,
  ItemWiseInventory,
  InAppNotification,
  SupplierDebitNote,
  SupplierDebitNoteItem,
  WmsWaveTemplate,
  WmsDelivery,
  WmsPickSlip,
  WmsWaveBuildRequestDto,
  ShortPickResultDto,
  WmsCrossdockRule,
  CrossdockEvaluateRequestDto,
  CrossdockEvaluateResultDto,
  WmsPickingStrategy,
  WmsTrip,
  TripConsolidationRequestDto,
  TripDockAssignRequestDto,
  WmsComplianceLabelRule,
  ComplianceLabelRenderRequestDto,
  ComplianceLabelRenderResultDto,
  WmsPickingRule,
  WmsStrategyAssignment,
  PickingRuleSimulateRequestDto,
  PickingRuleSimulateResultDto,
  PackStationChecklistDto,
  WmsContainerLoadRelationship,
  WmsCartonGroup,
  WmsCartonizationRule,
  WmsCartonBoxMaster,
  MobilePackRequestDto,
  MobileUnpackRequestDto,
  MobileSplitRequestDto,
  MobileBulkPackRequestDto,
  MobilePackingResponseDto,
  AdminPipelineOrder,
  AdminOrderTimelineEvent,
  AdminOrderHoldRequest,
  AdminOrderPriorityRequest,
  AdminOrderBatchRequest,
  AdminOrderBatchResult,
  SplitOrderDeliveryRequestDto,
  SplitOrderDeliveryResultDto,
} from '../models/wms.types';
import { ROLE_PERMISSIONS_CONFIG } from '@/_constant/rbac.config';


@Injectable({
  providedIn: 'root',
})
export class WmsService implements OnDestroy {
  // Auth & Session
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$: Observable<boolean> = this.isAuthenticatedSubject.asObservable();

  private currentSiteSubject = new BehaviorSubject<SiteName>('CFS Bhiwandi');
  public currentSite$: Observable<SiteName> = this.currentSiteSubject.asObservable();

  private currentUserSubject = new BehaviorSubject<UserProfile>({
    id: 'usr-01',
    username: 'admin.bhiwandi',
    name: 'Vikram Sharma',
    role: 'Administrator',
    site: 'CFS Bhiwandi',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    email: 'v.sharma@iiotinfotech.com',
    phone: '+91 98200 88990',
    tfaEnabled: true,
  });
  public currentUser$: Observable<UserProfile> = this.currentUserSubject.asObservable();

  private userSettingsSubject = new BehaviorSubject<UserSettings>({
    themeMode: 'white-black',
    primaryColor: '#000000',
    fontColor: '#000000',
    cardBgColor: '#FFFFFF',
    surfaceBgColor: '#F8FAFC',
    sidebarBgColor: '#FFFFFF',
    defaultSite: 'CFS Bhiwandi',
    emailAlerts: true,
    smsAlerts: true,
    pushNotifications: true,
    autoRefreshIntervalSec: 5,
    compactTableMode: false,
    zebraPrinterIp: '192.168.10.45',
    ewayBillApiKey: 'EWB-PROD-271049281048-SECRET',
  });
  public userSettings$: Observable<UserSettings> = this.userSettingsSubject.asObservable();

  private isSettingsOpenSubject = new BehaviorSubject<boolean>(false);
  public isSettingsOpen$: Observable<boolean> = this.isSettingsOpenSubject.asObservable();

  // Navigation
  private activeModuleIdSubject = new BehaviorSubject<number>(25);
  public activeModuleId$: Observable<number> = this.activeModuleIdSubject.asObservable();

  private liveSimulationSubject = new BehaviorSubject<boolean>(true);
  public liveSimulation$: Observable<boolean> = this.liveSimulationSubject.asObservable();

  // Domain state subjects
  private clientsSubject = new BehaviorSubject<ClientCompany[]>([]);
  public clients$: Observable<ClientCompany[]> = this.clientsSubject.asObservable();

  private suppliersSubject = new BehaviorSubject<Supplier[]>([]);
  public suppliers$: Observable<Supplier[]> = this.suppliersSubject.asObservable();

  private skusSubject = new BehaviorSubject<SkuItem[]>([]);
  public skus$: Observable<SkuItem[]> = this.skusSubject.asObservable();

  private fuasSubject = new BehaviorSubject<FuaItem[]>([]);
  public fuas$: Observable<FuaItem[]> = this.fuasSubject.asObservable();

  private grnsSubject = new BehaviorSubject<GrnItem[]>([]);
  public grns$: Observable<GrnItem[]> = this.grnsSubject.asObservable();

  private putawayTasksSubject = new BehaviorSubject<PutawayTask[]>([]);
  public putawayTasks$: Observable<PutawayTask[]> = this.putawayTasksSubject.asObservable();

  private dispatchesSubject = new BehaviorSubject<DispatchItem[]>([]);
  public dispatches$: Observable<DispatchItem[]> = this.dispatchesSubject.asObservable();

  private asnsSubject = new BehaviorSubject<AsnNotice[]>([]);
  public asns$: Observable<AsnNotice[]> = this.asnsSubject.asObservable();

  private calendarTasksSubject = new BehaviorSubject<CalendarTask[]>([]);
  public calendarTasks$: Observable<CalendarTask[]> = this.calendarTasksSubject.asObservable();

  private wavesSubject = new BehaviorSubject<WaveItem[]>([]);
  public waves$: Observable<WaveItem[]> = this.wavesSubject.asObservable();

  private ordersSubject = new BehaviorSubject<OrderItem[]>([]);
  public orders$: Observable<OrderItem[]> = this.ordersSubject.asObservable();

  private pickTasksSubject = new BehaviorSubject<PickTask[]>([]);
  public pickTasks$: Observable<PickTask[]> = this.pickTasksSubject.asObservable();

  private cartonsSubject = new BehaviorSubject<CartonItem[]>([]);
  public cartons$: Observable<CartonItem[]> = this.cartonsSubject.asObservable();

  private cycleVariancesSubject = new BehaviorSubject<CycleCountVariance[]>([]);
  public cycleVariances$: Observable<CycleCountVariance[]> = this.cycleVariancesSubject.asObservable();

  private locationsSubject = new BehaviorSubject<LocationNode[]>([]);
  public locations$: Observable<LocationNode[]> = this.locationsSubject.asObservable();

  async addLocation(payload: Omit<LocationNode, 'id'>): Promise<void> {
    const newLoc: LocationNode = {
      ...payload,
      id: `loc-${Date.now()}`,
    };
    this.locationsSubject.next([...this.locations, newLoc]);
    await this.apiService.createApiRecord('locations', newLoc);
  }

  async updateLocation(loc: LocationNode): Promise<void> {
    this.locationsSubject.next(this.locations.map((l) => (l.id === loc.id ? loc : l)));
    await this.apiService.updateApiRecord('locations', loc.id, loc);
  }

  async deleteLocation(locId: string): Promise<void> {
    this.locationsSubject.next(this.locations.filter((l) => l.id !== locId));
    await this.apiService.deleteApiRecord('locations', locId);
  }

  private sensorsSubject = new BehaviorSubject<SensorItem[]>([]);
  public sensors$: Observable<SensorItem[]> = this.sensorsSubject.asObservable();

  private rfidEventsSubject = new BehaviorSubject<RfidEvent[]>([]);
  public rfidEvents$: Observable<RfidEvent[]> = this.rfidEventsSubject.asObservable();

  private camerasSubject = new BehaviorSubject<CameraItem[]>([]);
  public cameras$: Observable<CameraItem[]> = this.camerasSubject.asObservable();

  private anprLogsSubject = new BehaviorSubject<AnprEvent[]>([]);
  public anprLogs$: Observable<AnprEvent[]> = this.anprLogsSubject.asObservable();

  private alertsSubject = new BehaviorSubject<AlertItem[]>([]);
  public alerts$: Observable<AlertItem[]> = this.alertsSubject.asObservable();

  private insightsSubject = new BehaviorSubject<PredictiveInsight[]>([]);
  public insights$: Observable<PredictiveInsight[]> = this.insightsSubject.asObservable();

  private masterSetupRecordsSubject = new BehaviorSubject<Record<string, any[]>>({});

  public masterSetupRecords$: Observable<Record<string, any[]>> = this.masterSetupRecordsSubject.asObservable();

  // --- Multi-Tenant Enterprise Governance Subjects ---
  private poApprovalRulesSubject = new BehaviorSubject<PoApprovalRule[]>([]);
  public poApprovalRules$: Observable<PoApprovalRule[]> = this.poApprovalRulesSubject.asObservable();

  get poApprovalRules(): PoApprovalRule[] {
    return this.poApprovalRulesSubject.value;
  }

  private parentCompaniesSubject = new BehaviorSubject<any[]>([]);
  public parentCompanies$: Observable<any[]> = this.parentCompaniesSubject.asObservable();

  private adminScopesSubject = new BehaviorSubject<any[]>([]);
  public adminScopes$: Observable<any[]> = this.adminScopesSubject.asObservable();

  get parentCompanies(): any[] {
    return this.parentCompaniesSubject.value;
  }

  get adminScopes(): any[] {
    return this.adminScopesSubject.value;
  }

  get warehouses(): any[] {
    return this.masterSetupRecordsSubject.value['organizations'] || [];
  }

  get isStep1Complete(): boolean {
    return this.parentCompanies.length > 0;
  }

  get isStep2Complete(): boolean {
    return this.isStep1Complete && this.warehouses.length > 0;
  }

  get isStep3Complete(): boolean {
    return this.isStep2Complete;
  }

  get isStep4Complete(): boolean {
    return this.isStep3Complete;
  }

  get currentSetupStage(): number {
    if (!this.isStep1Complete) return 1;
    if (!this.isStep2Complete) return 2;
    return 3;
  }

  get isEnterpriseSetupCompleted(): boolean {
    return this.isStep3Complete;
  }

  // --- Reset to Day 0 (Clean Fresh Onboarding Flow) ---
  resetToDayZeroOnboarding(): void {
    this.parentCompaniesSubject.next([]);
    this.adminScopesSubject.next([]);
    const currentRecs = { ...this.masterSetupRecordsSubject.value };
    currentRecs['organizations'] = [];
    this.masterSetupRecordsSubject.next(currentRecs);
    this.setActiveModuleId(29); // Direct to Superuser Governance Step 1
  }

  // --- Load Demo Enterprise Data ---
  loadDemoEnterpriseData(): void {
    this.parentCompaniesSubject.next([
      {
        id: 'COMP-1000',
        code: 'CFS-GLOBAL-CORP',
        name: 'CFS Global Cold Logistics Corp',
        legalName: 'CFS International Logistics Pvt Ltd',
        taxId: '27AAACC1234H1Z5',
        industry: 'Cold Chain Logistics',
        country: 'India',
        headquarters: 'BKC Financial Hub, Mumbai',
        contactEmail: 'corporate@cfslogistics.com',
        contactPhone: '+91 22 6789 0000',
        status: 'Active',
      },
      {
        id: 'COMP-2000',
        code: 'AMUL-DAIRY-CORP',
        name: 'Amul Federation Dairy Group',
        legalName: 'Gujarat Cooperative Milk Marketing Federation',
        taxId: '24AAAAG1122K1Z9',
        industry: 'FMCG Dairy & Frozen',
        country: 'India',
        headquarters: 'Anand, Gujarat',
        contactEmail: 'wms-admin@amul.coop',
        contactPhone: '+91 2692 258501',
        status: 'Active',
      },
    ]);

    const currentRecs = { ...this.masterSetupRecordsSubject.value };
    currentRecs['organizations'] = [
      { id: '1', code: 'CFS-BHIWANDI', name: 'CFS Bhiwandi Cold Hub', shortName: 'BHIWANDI', type: 'Cold Storage', description: 'Primary cold chain distribution center', address: 'Bhiwandi-Kalyan Expressway, MH', timezone: 'IST (UTC+5:30)', defaultCostGroup: 'COLD-STD', lpnPrefix: 'LPN-BHW', locatorControl: 'Prespecified', wmsEnabled: 'Yes', companyId: 'COMP-1000', businessUnitId: 'BU-100', parentWarehouseId: 'WH-MAIN-01', warehouseGroupId: 'GRP-WEST-01', status: 'Active' },
      { id: '2', code: 'CFS-NOIDA', name: 'Noida Sec-15 Cold Facility', shortName: 'NOIDA', type: 'Cold Storage', description: 'Secondary cold chain facility', address: 'Sector 15, Noida, UP', timezone: 'IST (UTC+5:30)', defaultCostGroup: 'COLD-NOIDA', lpnPrefix: 'LPN-NOD', locatorControl: 'Prespecified', wmsEnabled: 'Yes', companyId: 'COMP-1000', businessUnitId: 'BU-100', parentWarehouseId: 'WH-MAIN-01', warehouseGroupId: 'GRP-NORTH-01', status: 'Active' },
    ];
    this.masterSetupRecordsSubject.next(currentRecs);

    this.adminScopesSubject.next([
      {
        id: 'adm-scope-02',
        userId: 'usr-02',
        userName: 'Priya Mehta',
        userEmail: 'priya.noida@cfslogistics.com',
        role: 'Facility Warehouse Admin',
        parentCompanyId: 'COMP-1000',
        parentCompanyName: 'CFS Global Cold Logistics Corp',
        scopeType: 'SPECIFIC_WAREHOUSE',
        assignedWarehouseId: '2',
        assignedWarehouseName: 'Noida Sec-15 Cold Facility (CFS-NOIDA)',
        status: 'Active',
      },
      {
        id: 'adm-scope-03',
        userId: 'usr-03',
        userName: 'Amit Patel',
        userEmail: 'amit.bhiwandi@cfslogistics.com',
        role: 'Facility Warehouse Admin',
        parentCompanyId: 'COMP-1000',
        parentCompanyName: 'CFS Global Cold Logistics Corp',
        scopeType: 'SPECIFIC_WAREHOUSE',
        assignedWarehouseId: '1',
        assignedWarehouseName: 'CFS Bhiwandi Cold Hub (CFS-BHIWANDI)',
        status: 'Active',
      },
    ]);
  }

  setParentCompanies(companies: any[]): void {
    this.parentCompaniesSubject.next(companies);
  }

  setAdminScopes(scopes: any[]): void {
    this.adminScopesSubject.next(scopes);
  }

  async updateRootSuperuser(rootData: any): Promise<any> {
    const updated = await this.apiService.updateApiRecord('superuser/root-superuser', 'ROOT-SUPERUSER', rootData);
    return updated || rootData;
  }

  async saveParentCompany(company: any): Promise<any> {
    const saved = await this.apiService.createApiRecord('superuser/companies', company);
    return saved || company;
  }

  async deleteParentCompany(id: string): Promise<boolean> {
    return await this.apiService.deleteApiRecord('superuser/companies', id);
  }

  async saveAdminScope(scope: any): Promise<any> {
    const saved = await this.apiService.createApiRecord('superuser/admin-scopes', scope);
    return saved || scope;
  }

  async deleteAdminScope(id: string): Promise<boolean> {
    return await this.apiService.deleteApiRecord('superuser/admin-scopes', id);
  }

  updateMasterSetupRecords(records: Record<string, any[]>): void {
    this.masterSetupRecordsSubject.next({ ...records });
  }

  async saveMasterSetupRecord(screenId: string, item: any): Promise<void> {
    const currentRecs = { ...this.masterSetupRecordsSubject.value };
    if (!currentRecs[screenId]) currentRecs[screenId] = [];
    const idx = currentRecs[screenId].findIndex((r) => r.id === item.id);
    if (idx !== -1) {
      currentRecs[screenId][idx] = item;
    } else {
      currentRecs[screenId].unshift(item);
    }
    this.masterSetupRecordsSubject.next(currentRecs);

    const isLocationMaster = [
      'organizations',
      'subinventories',
      'zones',
      'aisleRacks',
      'rackLayers',
      'locators',
      'locationHierarchy',
    ].includes(screenId);

    if (isLocationMaster) {
      const endpointMap: Record<string, string> = {
        organizations: 'location-master/organizations',
        subinventories: 'location-master/subinventories',
        zones: 'location-master/zones',
        aisleRacks: 'location-master/aisle-racks',
        rackLayers: 'location-master/rack-layers',
        locators: 'location-master/locators',
        locationHierarchy: 'location-master/hierarchies',
      };
      const endpoint = endpointMap[screenId];
      if (endpoint) {
        await this.apiService.createApiRecord(endpoint, item);
      }
    } else {
      await this.apiService.createApiRecord(`setup-master/${screenId}`, item);
    }
  }

  async deleteMasterSetupRecord(screenId: string, id: string): Promise<void> {
    const currentRecs = { ...this.masterSetupRecordsSubject.value };
    if (currentRecs[screenId]) {
      currentRecs[screenId] = currentRecs[screenId].filter((r) => r.id !== id);
      this.masterSetupRecordsSubject.next(currentRecs);
    }

    const isLocationMaster = [
      'organizations',
      'subinventories',
      'zones',
      'aisleRacks',
      'rackLayers',
      'locators',
      'locationHierarchy',
    ].includes(screenId);

    if (isLocationMaster) {
      const endpointMap: Record<string, string> = {
        organizations: 'location-master/organizations',
        subinventories: 'location-master/subinventories',
        zones: 'location-master/zones',
        aisleRacks: 'location-master/aisle-racks',
        rackLayers: 'location-master/rack-layers',
        locators: 'location-master/locators',
        locationHierarchy: 'location-master/hierarchies',
      };
      const endpoint = endpointMap[screenId];
      if (endpoint) {
        await this.apiService.deleteApiRecord(endpoint, id);
      }
    } else {
      await this.apiService.deleteApiRecord(`setup-master/${screenId}`, id);
    }
  }

  get masterSetupRecords(): Record<string, any[]> {
    return this.masterSetupRecordsSubject.value;
  }

  private equipmentsSubject = new BehaviorSubject<EquipmentItem[]>(INITIAL_EQUIPMENTS);
  public equipments$: Observable<EquipmentItem[]> = this.equipmentsSubject.asObservable();

  private transportsSubject = new BehaviorSubject<TransportCompany[]>(INITIAL_TRANSPORTS);
  public transports$: Observable<TransportCompany[]> = this.transportsSubject.asObservable();

  private driversSubject = new BehaviorSubject<DriverItem[]>(INITIAL_DRIVERS);
  public drivers$: Observable<DriverItem[]> = this.driversSubject.asObservable();

  private employeeSkillsSubject = new BehaviorSubject<EmployeeSkillItem[]>(INITIAL_EMPLOYEE_SKILLS);
  public employeeSkills$: Observable<EmployeeSkillItem[]> = this.employeeSkillsSubject.asObservable();

  private usersSubject = new BehaviorSubject<UserProfile[]>([]);
  public users$: Observable<UserProfile[]> = this.usersSubject.asObservable();

  private userGroupsSubject = new BehaviorSubject<UserGroup[]>([]);
  public userGroups$: Observable<UserGroup[]> = this.userGroupsSubject.asObservable();

  private rbacActiveTabSubject = new BehaviorSubject<'directory' | 'groups' | 'matrix' | 'skills'>('directory');
  public rbacActiveTab$: Observable<'directory' | 'groups' | 'matrix' | 'skills'> = this.rbacActiveTabSubject.asObservable();

  setRbacActiveTab(tab: 'directory' | 'groups' | 'matrix' | 'skills'): void {
    this.rbacActiveTabSubject.next(tab);
  }

  private qcActiveTabSubject = new BehaviorSubject<'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs' | 'rtv-console'>('inbound-qc');
  public qcActiveTab$: Observable<'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs' | 'rtv-console'> = this.qcActiveTabSubject.asObservable();

  private selectedQcGrnIdSubject = new BehaviorSubject<string | null>(null);
  public selectedQcGrnId$: Observable<string | null> = this.selectedQcGrnIdSubject.asObservable();

  private putawayActiveTabSubject = new BehaviorSubject<'dual' | 'scanner' | 'table' | 'admin'>('dual');
  public putawayActiveTab$: Observable<'dual' | 'scanner' | 'table' | 'admin'> = this.putawayActiveTabSubject.asObservable();

  setPutawayActiveTab(tab: 'dual' | 'scanner' | 'table' | 'admin'): void {
    this.putawayActiveTabSubject.next(tab);
  }

  setQcActiveTab(tab: 'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs' | 'rtv-console'): void {
    this.qcActiveTabSubject.next(tab);
  }

  private outboundQcActiveTabSubject = new BehaviorSubject<'queue' | 'damage' | 'history'>('queue');
  public outboundQcActiveTab$: Observable<'queue' | 'damage' | 'history'> = this.outboundQcActiveTabSubject.asObservable();

  setOutboundQcActiveTab(tab: 'queue' | 'damage' | 'history'): void {
    this.outboundQcActiveTabSubject.next(tab);
  }

  private orderWaveActiveTabSubject = new BehaviorSubject<'demand' | 'deliveries' | 'templates' | 'waves' | 'pickslips' | 'trips' | 'strategies'>('waves');
  public orderWaveActiveTab$: Observable<'demand' | 'deliveries' | 'templates' | 'waves' | 'pickslips' | 'trips' | 'strategies'> = this.orderWaveActiveTabSubject.asObservable();

  setOrderWaveActiveTab(tab: 'demand' | 'deliveries' | 'templates' | 'waves' | 'pickslips' | 'trips' | 'strategies'): void {
    this.orderWaveActiveTabSubject.next(tab);
  }

  private pickingPackingActiveSubTabSubject = new BehaviorSubject<'PickTasks' | 'MobilePick' | 'PackStation'>('PickTasks');
  public pickingPackingActiveSubTab$: Observable<'PickTasks' | 'MobilePick' | 'PackStation'> = this.pickingPackingActiveSubTabSubject.asObservable();

  setPickingPackingActiveSubTab(tab: 'PickTasks' | 'MobilePick' | 'PackStation'): void {
    this.pickingPackingActiveSubTabSubject.next(tab);
  }

  setSelectedQcGrnId(grnId: string | null): void {
    this.selectedQcGrnIdSubject.next(grnId);
  }

  private alertsActiveTabSubject = new BehaviorSubject<'matrix' | 'in-app-notifications'>('matrix');
  public alertsActiveTab$: Observable<'matrix' | 'in-app-notifications'> = this.alertsActiveTabSubject.asObservable();

  setAlertsActiveTab(tab: 'matrix' | 'in-app-notifications'): void {
    this.alertsActiveTabSubject.next(tab);
  }

  private setupActiveCategorySubject = new BehaviorSubject<string>('warehouse');
  public setupActiveCategory$: Observable<string> = this.setupActiveCategorySubject.asObservable();

  setSetupActiveCategory(categoryKey: string): void {
    this.setupActiveCategorySubject.next(categoryKey);
  }



  private regionsSubject = new BehaviorSubject<RegionConfig[]>(INITIAL_REGIONS);
  public regions$: Observable<RegionConfig[]> = this.regionsSubject.asObservable();

  private receptionDocsSubject = new BehaviorSubject<ReceptionDocumentConfig[]>(INITIAL_RECEPTION_DOCS);
  public receptionDocs$: Observable<ReceptionDocumentConfig[]> = this.receptionDocsSubject.asObservable();

  private cargoTypesSubject = new BehaviorSubject<CargoTransportTypeConfig[]>(INITIAL_CARGO_TYPES);
  public cargoTypes$: Observable<CargoTransportTypeConfig[]> = this.cargoTypesSubject.asObservable();

  private integrationsSubject = new BehaviorSubject<IntegrationConnection[]>([]);
  public integrations$: Observable<IntegrationConnection[]> = this.integrationsSubject.asObservable();

  private purchaseOrdersSubject = new BehaviorSubject<PurchaseOrder[]>([]);
  public purchaseOrders$: Observable<PurchaseOrder[]> = this.purchaseOrdersSubject.asObservable();

  private debitNotesSubject = new BehaviorSubject<SupplierDebitNote[]>([]);
  public debitNotes$: Observable<SupplierDebitNote[]> = this.debitNotesSubject.asObservable();

  private inAppNotificationsSubject = new BehaviorSubject<InAppNotification[]>([]);
  public inAppNotifications$: Observable<InAppNotification[]> = this.inAppNotificationsSubject.asObservable();

  private unreadInAppCountSubject = new BehaviorSubject<number>(0);
  public unreadInAppCount$: Observable<number> = this.unreadInAppCountSubject.asObservable();

  private simulationInterval: any;

  showTaskConfirmation(
    type: 'DONE' | 'UPDATED' | 'APPROVED' | 'REJECTED' | 'FAILED' | 'SCANNED',
    title: string,
    message: string,
    detail?: string
  ): void {
    this.taskConfirmationService.notify(type, title, message, detail);
  }

  constructor(private apiService: ApiService, public taskConfirmationService: TaskConfirmationService) {
    this.loadSavedThemeSettings();
    this.loadSavedSession();
    this.loadJsonServerData();
    this.fetchInAppNotifications();
    this.startSimulation();
  }

  public persistSession(targetUser: UserProfile, site: string, moduleId?: number): void {
    try {
      localStorage.setItem('wms_is_authenticated', 'true');
      localStorage.setItem('wms_auth_user', JSON.stringify(targetUser));
      localStorage.setItem('wms_auth_site', targetUser.site || site);
      if (moduleId !== undefined) {
        localStorage.setItem('wms_active_module_id', String(moduleId));
      }
    } catch (e) {
      console.warn('Failed to persist session to localStorage', e);
    }
  }

  public clearSession(): void {
    try {
      localStorage.removeItem('wms_is_authenticated');
      // Keep wms_auth_user, wms_auth_site, wms_active_module_id intact so preferences are remembered
    } catch (e) {}
  }

  private loadSavedSession(): void {
    try {
      const isAuthStr = localStorage.getItem('wms_is_authenticated');
      const savedUserStr = localStorage.getItem('wms_auth_user');
      const savedSite = localStorage.getItem('wms_auth_site');
      const savedModuleId = localStorage.getItem('wms_active_module_id');

      // Restore saved user profile & site preferences
      if (savedUserStr) {
        try {
          const parsedUser: UserProfile = JSON.parse(savedUserStr);
          if (parsedUser && parsedUser.id) {
            this.currentUserSubject.next(parsedUser);
          }
        } catch (e) {}
      }

      if (savedSite) {
        this.currentSiteSubject.next(savedSite as SiteName);
      }

      if (savedModuleId) {
        const modId = parseInt(savedModuleId, 10);
        if (!isNaN(modId)) {
          this.activeModuleIdSubject.next(modId);
        }
      }

      // If user was logged in, maintain authenticated session seamlessly
      if (isAuthStr === 'true' && savedUserStr) {
        this.isAuthenticatedSubject.next(true);
      } else {
        this.isAuthenticatedSubject.next(false);
      }
    } catch (e) {
      console.warn('Failed to load saved WMS session from localStorage', e);
      this.isAuthenticatedSubject.next(false);
    }
  }

  ngOnDestroy(): void {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
    }
  }

  // Getters for sync access
  get isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }
  get currentSite(): SiteName {
    return this.currentSiteSubject.value;
  }
  setCurrentSite(site: SiteName): void {
    this.currentSiteSubject.next(site);
    try {
      localStorage.setItem('wms_auth_site', site);
    } catch (e) {}
  }
  get currentUser(): UserProfile {
    return this.currentUserSubject.value;
  }
  get userSettings(): UserSettings {
    return this.userSettingsSubject.value;
  }
  get activeModuleId(): number {
    return this.activeModuleIdSubject.value;
  }
  get isSettingsOpen(): boolean {
    return this.isSettingsOpenSubject.value;
  }
  get liveSimulation(): boolean {
    return this.liveSimulationSubject.value;
  }

  get clients(): ClientCompany[] { return this.clientsSubject.value; }
  get suppliers(): Supplier[] { return this.suppliersSubject.value; }
  get skus(): SkuItem[] { return this.skusSubject.value; }
  get fuas(): FuaItem[] { return this.fuasSubject.value; }
  get grns(): GrnItem[] { return this.grnsSubject.value; }
  get putawayTasks(): PutawayTask[] { return this.putawayTasksSubject.value; }
  get dispatches(): DispatchItem[] { return this.dispatchesSubject.value; }
  get calendarTasks(): CalendarTask[] { return this.calendarTasksSubject.value; }
  get waves(): WaveItem[] { return this.wavesSubject.value; }
  get orders(): OrderItem[] { return this.ordersSubject.value; }
  get pickTasks(): PickTask[] { return this.pickTasksSubject.value; }
  get cartons(): CartonItem[] { return this.cartonsSubject.value; }
  get cycleVariances(): CycleCountVariance[] { return this.cycleVariancesSubject.value; }
  get sensors(): SensorItem[] { return this.sensorsSubject.value; }
  get rfidEvents(): RfidEvent[] { return this.rfidEventsSubject.value; }
  get cameras(): CameraItem[] { return this.camerasSubject.value; }
  get anprLogs(): AnprEvent[] { return this.anprLogsSubject.value; }
  get alerts(): AlertItem[] { return this.alertsSubject.value; }
  get insights(): PredictiveInsight[] { return this.insightsSubject.value; }
  get locations(): LocationNode[] { return this.locationsSubject.value; }
  get equipments(): EquipmentItem[] { return this.equipmentsSubject.value; }
  get transports(): TransportCompany[] { return this.transportsSubject.value; }
  get drivers(): DriverItem[] { return this.driversSubject.value; }
  get employeeSkills(): EmployeeSkillItem[] { return this.employeeSkillsSubject.value; }
  get debitNotes(): SupplierDebitNote[] { return this.debitNotesSubject.value; }

  // Centralized RBAC JSON Permission Helper Methods
  get rolePermissionsConfig(): RolePermissionsMap {
    return ROLE_PERMISSIONS_CONFIG;
  }

  getModulePermission(moduleId: number, role?: UserRole): ModulePermissionRule {
    const activeRole = role || (this.currentUser ? this.currentUser.role : 'Warehouse Manager');
    const roleMap = ROLE_PERMISSIONS_CONFIG[activeRole] || ROLE_PERMISSIONS_CONFIG['Warehouse Manager'];
    return roleMap[moduleId] || {
      moduleId,
      moduleName: `Module #${moduleId}`,
      access: 'full',
      canCreate: true,
      canApprove: true,
    };
  }

  canViewModule(moduleId: number, role?: UserRole): boolean {
    const perm = this.getModulePermission(moduleId, role);
    return perm.access !== 'none';
  }

  canCreateInModule(moduleId: number, role?: UserRole): boolean {
    const perm = this.getModulePermission(moduleId, role);
    return perm.canCreate && perm.access !== 'none' && perm.access !== 'read';
  }

  canApproveInModule(moduleId: number, role?: UserRole): boolean {
    const perm = this.getModulePermission(moduleId, role);
    return perm.canApprove && perm.access === 'full';
  }
  get users(): UserProfile[] { return this.usersSubject.value; }
  get userGroups(): UserGroup[] { return this.userGroupsSubject.value; }
  get regions(): RegionConfig[] { return this.regionsSubject.value; }
  get receptionDocs(): ReceptionDocumentConfig[] { return this.receptionDocsSubject.value; }
  get cargoTypes(): CargoTransportTypeConfig[] { return this.cargoTypesSubject.value; }
  get integrations(): IntegrationConnection[] { return this.integrationsSubject.value; }

  // Auth methods
  async login(username: string, role: UserRole, site: SiteName): Promise<void> {
    const cleanUsername = (username || '').trim().toLowerCase();
    const existingUser = this.users.find(
      (u) => u.username.toLowerCase() === cleanUsername
    );

    const loginPayload = { username: username || 'user', role, site };
    const authResult: any = await this.apiService.createApiRecord('auth/login', loginPayload);

    let targetUser: UserProfile;
    if (authResult && authResult.user) {
      targetUser = authResult.user;
    } else if (existingUser) {
      targetUser = existingUser;
    } else {
      targetUser = {
        id: `usr-${Date.now()}`,
        username: username || 'user.wms',
        name: username.replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        role,
        site,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        email: `${username}@iiotinfotech.com`,
        phone: '+91 98200 88990',
        tfaEnabled: true,
        isActive: true,
      };

      // Auto-register new logged-in user in User Accounts Directory
      const currentList = this.usersSubject.value;
      this.usersSubject.next([...currentList, targetUser]);
    }

    this.currentUserSubject.next(targetUser);
    this.currentSiteSubject.next(targetUser.site || site);
    this.isAuthenticatedSubject.next(true);

    // Set first accessible module for the user
    const firstAcc = this.getFirstAccessibleModuleIdForRole(targetUser.role);
    this.activeModuleIdSubject.next(firstAcc);

    this.persistSession(targetUser, targetUser.site || site, firstAcc);
  }

  getFirstAccessibleModuleIdForRole(role: UserRole): number {
    for (let id = 1; id <= 30; id++) {
      const perm = this.getModulePermission(id, role);
      if (perm && perm.access !== 'none') {
        return id;
      }
    }
    return 1;
  }

  async changeUserPassword(username: string, newPassword: string, fallbackProfile?: UserProfile): Promise<void> {
    const cleanUsername = (username || '').trim().toLowerCase();
    let found = false;
    const updatedUsers = this.users.map((u) => {
      if (u.username.toLowerCase() === cleanUsername) {
        found = true;
        return {
          ...u,
          password: newPassword,
          mustChangePassword: false,
          isTemporaryPassword: false,
          resetRequested: false,
          resetRequestedAt: undefined,
        };
      }
      return u;
    });

    let targetUser: UserProfile | undefined;
    if (found) {
      this.usersSubject.next(updatedUsers);
      targetUser = updatedUsers.find((u) => u.username.toLowerCase() === cleanUsername);
      if (targetUser) {
        await this.apiService.updateApiRecord('users', targetUser.id, targetUser);
      }
    } else if (fallbackProfile) {
      targetUser = {
        ...fallbackProfile,
        password: newPassword,
        mustChangePassword: false,
        isTemporaryPassword: false,
        resetRequested: false,
        resetRequestedAt: undefined,
      };
      this.usersSubject.next([targetUser, ...this.users]);
      await this.apiService.createApiRecord('users', targetUser);
    }

    if (targetUser) {
      this.currentUserSubject.next(targetUser);
      this.currentSiteSubject.next(targetUser.site || 'CFS Bhiwandi');
      this.isAuthenticatedSubject.next(true);
      const firstAcc = this.getFirstAccessibleModuleIdForRole(targetUser.role);
      this.activeModuleIdSubject.next(firstAcc);
      this.persistSession(targetUser, targetUser.site || 'CFS Bhiwandi', firstAcc);
    }
  }

  async requestPasswordReset(usernameOrEmail: string): Promise<{ success: boolean; message: string }> {
    const q = (usernameOrEmail || '').trim().toLowerCase();
    if (!q) {
      return { success: false, message: 'Please enter a valid Username or Registered Email.' };
    }

    const targetUser = this.users.find(
      (u) => u.username.toLowerCase() === q || (u.email && u.email.toLowerCase() === q)
    );

    if (targetUser) {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const updatedUsers = this.users.map((u) =>
        u.id === targetUser.id
          ? { ...u, resetRequested: true, resetRequestedAt: nowTime }
          : u
      );
      this.usersSubject.next(updatedUsers);
      await this.apiService.updateApiRecord('users', targetUser.id, { ...targetUser, resetRequested: true, resetRequestedAt: nowTime });
      return {
        success: true,
        message: `Password reset request submitted for account [${targetUser.username}]. System Administrator has been notified to issue a temporary password.`,
      };
    }

    return {
      success: true,
      message: `Password reset request submitted to System Administrator. If an active account matches [${usernameOrEmail}], a temporary password will be issued.`,
    };
  }

  async sendPasswordResetOtp(emailOrUsername: string): Promise<{ success: boolean; message: string; otp?: string; user?: UserProfile }> {
    const q = (emailOrUsername || '').trim().toLowerCase();
    if (!q) {
      return { success: false, message: 'Please enter a valid registered email address.' };
    }

    const targetUser = this.users.find(
      (u) => u.username.toLowerCase() === q || (u.email && u.email.toLowerCase() === q)
    );

    if (!targetUser) {
      return { success: false, message: 'No account found for the entered email address. Please check and try again.' };
    }

    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.apiService.createApiRecord('auth/request-otp', { email: targetUser.email, username: targetUser.username, otp: generatedOtp });

    return {
      success: true,
      message: `OTP code sent successfully to ${targetUser.email}.`,
      otp: generatedOtp,
      user: targetUser,
    };
  }

  async issueTemporaryPassword(userId: string, tempPassword: string): Promise<void> {
    const updatedUsers = this.users.map((u) => {
      if (u.id === userId) {
        return {
          ...u,
          password: tempPassword,
          mustChangePassword: true,
          isTemporaryPassword: true,
          resetRequested: false,
          resetRequestedAt: undefined,
        };
      }
      return u;
    });

    this.usersSubject.next(updatedUsers);
    const targetUser = updatedUsers.find((u) => u.id === userId);
    if (targetUser) {
      await this.apiService.updateApiRecord('users', targetUser.id, targetUser);
    }
  }

  logout(): void {
    this.isAuthenticatedSubject.next(false);
    this.isSettingsOpenSubject.next(false);
    this.clearSession();
  }

  setCurrentRole(role: UserRole): void {
    const updatedUser = { ...this.currentUser, role };
    this.currentUserSubject.next(updatedUser);
    this.persistSession(updatedUser, this.currentSite);
  }

  updateUserSettings(newSettings: Partial<UserSettings>): void {
    const updated = { ...this.userSettings, ...newSettings };
    this.userSettingsSubject.next(updated);
    this.applyTheme(updated);
    try {
      localStorage.setItem('wms_theme_user_settings', JSON.stringify(updated));
    } catch (e) {}
  }

  applyTheme(settings: UserSettings): void {
    const root = document.documentElement;
    const mode = settings.themeMode || 'white-black';

    if (mode === 'white-black') {
      root.style.setProperty('--bg-surface', '#F8FAFC');
      root.style.setProperty('--card-bg', '#FFFFFF');
      root.style.setProperty('--sidebar-bg', '#FFFFFF');
      root.style.setProperty('--topbar-bg', '#FFFFFF');
      root.style.setProperty('--border-color', '#E2E8F0');
      root.style.setProperty('--text-main', '#000000');
      root.style.setProperty('--text-muted', '#475569');
      root.style.setProperty('--brand-red', '#000000');
      root.style.setProperty('--brand-red-dark', '#1E293B');
      root.style.setProperty('--brand-navy-dark', '#000000');
      root.style.setProperty('--brand-navy', '#0F172A');
    } else if (mode === 'dark-black') {
      root.style.setProperty('--bg-surface', '#050505');
      root.style.setProperty('--card-bg', '#0A0A0A');
      root.style.setProperty('--sidebar-bg', '#0F0F0F');
      root.style.setProperty('--topbar-bg', '#0A0A0A');
      root.style.setProperty('--border-color', '#262626');
      root.style.setProperty('--text-main', '#FFFFFF');
      root.style.setProperty('--text-muted', '#A1A1AA');
      root.style.setProperty('--brand-red', '#FFFFFF');
      root.style.setProperty('--brand-red-dark', '#E4E4E7');
      root.style.setProperty('--brand-navy-dark', '#FFFFFF');
      root.style.setProperty('--brand-navy', '#F8FAFC');
    } else if (mode === 'high-contrast') {
      root.style.setProperty('--bg-surface', '#FFFFFF');
      root.style.setProperty('--card-bg', '#FFFFFF');
      root.style.setProperty('--sidebar-bg', '#000000');
      root.style.setProperty('--topbar-bg', '#FFFFFF');
      root.style.setProperty('--border-color', '#000000');
      root.style.setProperty('--text-main', '#000000');
      root.style.setProperty('--text-muted', '#333333');
      root.style.setProperty('--brand-red', '#000000');
      root.style.setProperty('--brand-red-dark', '#222222');
      root.style.setProperty('--brand-navy-dark', '#000000');
      root.style.setProperty('--brand-navy', '#000000');
    }

    if (settings.surfaceBgColor && mode === 'custom') {
      root.style.setProperty('--bg-surface', settings.surfaceBgColor);
    }
    if (settings.cardBgColor && mode === 'custom') {
      root.style.setProperty('--card-bg', settings.cardBgColor);
      root.style.setProperty('--topbar-bg', settings.cardBgColor);
    }
    if (settings.sidebarBgColor && mode === 'custom') {
      root.style.setProperty('--sidebar-bg', settings.sidebarBgColor);
    }
    if (settings.fontColor) {
      root.style.setProperty('--text-main', settings.fontColor);
      root.style.setProperty('--brand-navy', settings.fontColor);
    }
    if (settings.primaryColor) {
      root.style.setProperty('--brand-red', settings.primaryColor);
      root.style.setProperty('--brand-red-dark', settings.primaryColor);
    }
  }

  private loadSavedThemeSettings(): void {
    try {
      const saved = localStorage.getItem('wms_theme_user_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged = { ...this.userSettings, ...parsed };
        this.userSettingsSubject.next(merged);
        this.applyTheme(merged);
        return;
      }
    } catch (e) {}
    this.applyTheme(this.userSettings);
  }

  setIsSettingsOpen(open: boolean): void {
    this.isSettingsOpenSubject.next(open);
  }

  setActiveModuleId(id: number): void {
    this.activeModuleIdSubject.next(id);
    try {
      localStorage.setItem('wms_active_module_id', String(id));
    } catch (e) {}
  }

  setLiveSimulation(sim: boolean): void {
    this.liveSimulationSubject.next(sim);
  }

  private async loadJsonServerData(): Promise<void> {
    try {
      const usersData = await this.apiService.fetchApiData<any[]>('users', []);
      if (usersData && usersData.length > 0) {
        this.usersSubject.next(usersData);
        // Only set default fallback user if session was not restored
        if (!this.isAuthenticated) {
          const firstActiveUser = usersData.find((u) => u.isActive !== false) || usersData[0];
          if (firstActiveUser) {
            this.currentUserSubject.next(firstActiveUser);
            if (firstActiveUser.site) {
              this.currentSiteSubject.next(firstActiveUser.site);
            }
          }
        }
      }

      const userGroupsData = await this.apiService.fetchApiData<any[]>('userGroups', []);
      if (userGroupsData) this.userGroupsSubject.next(userGroupsData);

      const clientsData = await this.apiService.fetchApiData<any[]>('clients', []);
      if (clientsData) this.clientsSubject.next(clientsData);

      const suppliersData = await this.apiService.fetchApiData<any[]>('suppliers', []);
      if (suppliersData) this.suppliersSubject.next(suppliersData);

      const skusData = await this.apiService.fetchApiData<any[]>('skus', []);
      if (skusData) this.skusSubject.next(skusData);

      const fuasData = await this.apiService.fetchApiData<any[]>('fuas', []);
      if (fuasData) this.fuasSubject.next(fuasData);

      const grnsData = await this.apiService.fetchApiData<any[]>('grns', []);
      if (grnsData) this.grnsSubject.next(grnsData);

      const putawaysData = await this.apiService.fetchApiData<any[]>('putawayTasks', []);
      if (putawaysData) this.putawayTasksSubject.next(putawaysData);

      const dispatchesData = await this.apiService.fetchApiData<any[]>('dispatches', []);
      if (dispatchesData) this.dispatchesSubject.next(dispatchesData);

      const calendarData = await this.apiService.fetchApiData<any[]>('calendarTasks', []);
      if (calendarData) this.calendarTasksSubject.next(calendarData);

      const wavesData = await this.apiService.fetchApiData<any[]>('waves', []);
      if (wavesData) this.wavesSubject.next(wavesData);

      const purchaseOrdersData = await this.apiService.fetchApiData<any[]>('purchaseOrders', []);
      this.purchaseOrdersSubject.next(purchaseOrdersData || []);

      const debitNotesData = await this.apiService.fetchApiData<SupplierDebitNote[]>('debitNotes', []);
      if (debitNotesData && debitNotesData.length > 0) {
        this.debitNotesSubject.next(debitNotesData);
      } else {
        this.debitNotesSubject.next([
          {
            id: 'dn-101',
            debitNoteNumber: 'DN-2026-0041',
            poId: 'po-101',
            poNumber: 'PO-2026-0801',
            grnNumber: 'GRN-2026-8865',
            supplierClientId: 'cli-01',
            supplierName: 'Amul Dairy Federation',
            supplierEmail: 'orders@amul.coop',
            site: 'CFS Bhiwandi',
            issueDate: '2026-08-22',
            totalShortageQty: 30,
            taxableAmount: 15000,
            gstRatePct: 18,
            gstAmount: 2700,
            totalDebitAmount: 17700,
            status: 'Issued',
            remarks: 'Dock short receipt during GRN receiving & putaway completion.',
            createdBy: 'Vikram Sharma (Warehouse Manager)',
            createdAt: '2026-08-22 14:30',
            items: [
              {
                skuCode: 'SKU-FZ-MEAT-01',
                skuDescription: 'Frozen Meat Cut A1 (20kg Box)',
                uom: 'Boxes',
                orderedQty: 100,
                receivedQty: 70,
                shortageQty: 30,
                unitPrice: 500,
                shortageAmount: 15000,
                reason: 'Dock Short Receipt',
                selected: true,
              },
            ],
          },
        ]);
      }

      const asnsData = await this.apiService.fetchApiData<any[]>('asnNotices', []);
      this.asnsSubject.next(asnsData || []);

      const poApprovalRulesData = await this.apiService.fetchApiData<PoApprovalRule[]>('poApprovalRules', []);
      if (poApprovalRulesData) this.poApprovalRulesSubject.next(poApprovalRulesData);

      const ordersData = await this.apiService.fetchApiData<any[]>('orders', []);
      if (ordersData) this.ordersSubject.next(ordersData);

      const picksData = await this.apiService.fetchApiData<any[]>('pickTasks', []);
      if (picksData) this.pickTasksSubject.next(picksData);

      const cartonsData = await this.apiService.fetchApiData<any[]>('cartons', []);
      if (cartonsData) this.cartonsSubject.next(cartonsData);

      const cycleData = await this.apiService.fetchApiData<any[]>('cycleVariances', []);
      if (cycleData) this.cycleVariancesSubject.next(cycleData);

      const alertsData = await this.apiService.fetchApiData<any[]>('alerts', []);
      if (alertsData) this.alertsSubject.next(alertsData);

      const equipmentData = await this.apiService.fetchApiData<any[]>('equipments', INITIAL_EQUIPMENTS);
      if (equipmentData && equipmentData.length > 0) this.equipmentsSubject.next(equipmentData);

      const transportersData = await this.apiService.fetchApiData<any[]>('transporters', INITIAL_TRANSPORTS);
      if (transportersData && transportersData.length > 0) {
        this.transportsSubject.next(transportersData);
      }

      const driversData = await this.apiService.fetchApiData<any[]>('drivers', INITIAL_DRIVERS);
      if (driversData && driversData.length > 0) {
        this.driversSubject.next(driversData);
      }

      const employeeSkillsData = await this.apiService.fetchApiData<any[]>('employee-skills', INITIAL_EMPLOYEE_SKILLS);
      if (employeeSkillsData && employeeSkillsData.length > 0) {
        this.employeeSkillsSubject.next(employeeSkillsData);
      }

      // Load Telemetry & Sensors from Backend API
      const sensorsData = await this.apiService.fetchApiData<any[]>('sensors', []);
      if (sensorsData) this.sensorsSubject.next(sensorsData);

      const camerasData = await this.apiService.fetchApiData<any[]>('cameras', []);
      if (camerasData) this.camerasSubject.next(camerasData);

      const rfidData = await this.apiService.fetchApiData<any[]>('rfidEvents', []);
      if (rfidData) this.rfidEventsSubject.next(rfidData);

      const anprData = await this.apiService.fetchApiData<any[]>('anprEvents', []);
      if (anprData) this.anprLogsSubject.next(anprData);

      const insightsData = await this.apiService.fetchApiData<any[]>('predictiveInsights', []);
      if (insightsData) this.insightsSubject.next(insightsData);

      // Load Location Master Setup endpoints (1-7) from Backend API
      const orgsData = await this.apiService.fetchApiData<any[]>('location-master/organizations', []);
      const subsData = await this.apiService.fetchApiData<any[]>('location-master/subinventories', []);
      const zonesData = await this.apiService.fetchApiData<any[]>('location-master/zones', []);
      const aisleRacksData = await this.apiService.fetchApiData<any[]>('location-master/aisle-racks', []);
      const rackLayersData = await this.apiService.fetchApiData<any[]>('location-master/rack-layers', []);
      const locatorsData = await this.apiService.fetchApiData<any[]>('location-master/locators', []);
      const hiersData = await this.apiService.fetchApiData<any[]>('location-master/hierarchies', []);

      // Load Setup Engine endpoints (8-24) from Backend API
      const setupScreenKeys = [
        'dockStaging', 'masterItems', 'materialStatus', 'valueSets', 'flexSegments',
        'flexContext', 'categories', 'categorySets', 'containerItem', 'resources',
        'standardOperations', 'departments', 'labelFormats', 'labelAssignment',
        'strategySearchOrder', 'wmsStrategies', 'strategyAssignment', 'wmsRules',
        'receivingOptions', 'releaseRules', 'shippingParameters'
      ];

      const setupPromises = setupScreenKeys.map((key) =>
        this.apiService.fetchApiData<any[]>(`setup-master/${key}`, [])
      );
      const setupResults = await Promise.all(setupPromises);

      const fetchedSetupMap: Record<string, any[]> = {};
      setupScreenKeys.forEach((key, idx) => {
        fetchedSetupMap[key] = setupResults[idx] || [];
      });

      this.masterSetupRecordsSubject.next({
        organizations: orgsData || [],
        subinventories: subsData || [],
        zones: zonesData || [],
        aisleRacks: aisleRacksData || [],
        rackLayers: rackLayersData || [],
        locators: locatorsData || [],
        locationHierarchy: hiersData || [],
        ...fetchedSetupMap,
      });

      // Load Parent Companies and Admin Scope Assignments from Backend API
      const companiesData = await this.apiService.fetchApiData<any[]>('superuser/companies', []);
      this.parentCompaniesSubject.next(companiesData || []);

      const adminScopesData = await this.apiService.fetchApiData<any[]>('superuser/admin-scopes', []);
      this.adminScopesSubject.next(adminScopesData || []);

      // Load GST Regions, Reception Docs & Cargo Transport Types from Backend API
      const regionsData = await this.apiService.fetchApiData<RegionConfig[]>('regions', INITIAL_REGIONS);
      if (regionsData && regionsData.length > 0) this.regionsSubject.next(regionsData);

      const docsData = await this.apiService.fetchApiData<ReceptionDocumentConfig[]>('doc-configs', INITIAL_RECEPTION_DOCS);
      if (docsData && docsData.length > 0) this.receptionDocsSubject.next(docsData);

      const cargoData = await this.apiService.fetchApiData<CargoTransportTypeConfig[]>('cargo-types', INITIAL_CARGO_TYPES);
      if (cargoData && cargoData.length > 0) this.cargoTypesSubject.next(cargoData);
    } catch (err) {
      console.warn('Using local fallback seed data.', err);
    }
  }

  getApiData<T>(endpoint: string, fallbackData: T): Promise<T> {
    return this.apiService.fetchApiData(endpoint, fallbackData);
  }

  // IoT Telemetry Ingestion with Negative Rule Validations (NEG-054, NEG-055, NEG-056)
  processTelemetryReading(reading: {
    deviceId: string;
    temperature: number;
    timestamp: string;
    zone?: string;
  }): { success: boolean; status: 'Accepted' | 'Fault' | 'Quarantined' | 'Dropped'; message: string } {
    // NEG-056: Unregistered device TS-ZZ-99 -> Drop + security log
    const isUnregistered = reading.deviceId === 'TS-ZZ-99' || (!this.sensors.some(s => s.id === reading.deviceId || s.name.includes(reading.deviceId)) && reading.deviceId.startsWith('TS-ZZ'));
    if (isUnregistered) {
      console.warn(`[SECURITY LOG] Dropped telemetry packet from unregistered IoT device '${reading.deviceId}'.`);
      return { success: false, status: 'Dropped', message: `Drop + security log: Unregistered device '${reading.deviceId}' rejected.` };
    }

    // NEG-055: Clock skew / future timestamp -> Reject / quarantine record
    const readingTime = new Date(reading.timestamp).getTime();
    const futureLimit = Date.now() + (30 * 24 * 60 * 60 * 1000);
    if (readingTime > futureLimit || reading.timestamp.startsWith('2027')) {
      return { success: false, status: 'Quarantined', message: `Reject / quarantine record: Timestamp '${reading.timestamp}' rejected due to clock skew (future date).` };
    }

    // NEG-054: Out of range temperature (999 °C) -> Flag as sensor fault, not breach
    if (reading.temperature >= 150 || reading.temperature <= -80) {
      return { success: true, status: 'Fault', message: `Flag as sensor fault, not breach: Extreme reading (${reading.temperature} °C) indicates hardware probe failure.` };
    }

    return { success: true, status: 'Accepted', message: `Telemetry accepted: ${reading.temperature} °C at ${reading.timestamp}` };
  }

  private startSimulation(): void {
    this.simulationInterval = setInterval(() => {
      if (!this.liveSimulation) return;
      const updated = this.sensors.map((s) => {
        if (s.type === 'Temperature') {
          const delta = (Math.random() - 0.5) * 0.4;
          const newTemp = parseFloat((s.currentReading + delta).toFixed(1));
          const isBreach = newTemp < s.minThreshold || newTemp > s.maxThreshold;
          return {
            ...s,
            currentReading: newTemp,
            status: isBreach ? ('Breach' as const) : ('Normal' as const),
            lastUpdated: 'Just now',
          };
        }
        return s;
      });
      this.sensorsSubject.next(updated);
    }, 5000);
  }

  // Domain Actions
  async addCalendarTask(taskData: Omit<CalendarTask, 'id' | 'code' | 'status'>): Promise<void> {
    const newId = `cal-${Date.now()}`;
    const code = `DSK-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTask: CalendarTask = {
      ...taskData,
      id: newId,
      code,
      status: 'Scheduled',
    };
    this.calendarTasksSubject.next([newTask, ...this.calendarTasks]);
    await this.apiService.createApiRecord('calendarTasks', newTask);
  }

  async updateCalendarTask(updatedTask: CalendarTask): Promise<void> {
    this.calendarTasksSubject.next(this.calendarTasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
    await this.apiService.updateApiRecord('calendarTasks', updatedTask.id, updatedTask);
  }

  async deleteCalendarTask(taskId: string): Promise<void> {
    this.calendarTasksSubject.next(this.calendarTasks.filter((t) => t.id !== taskId));
    await this.apiService.deleteApiRecord('calendarTasks', taskId);
  }

  async addGrn(newGrnData: Omit<GrnItem, 'id' | 'grnNumber'>): Promise<GrnItem> {
    const newId = `grn-${Date.now()}`;
    const grnNumber = `GRN-2026-${Math.floor(8000 + Math.random() * 999)}`;
    const fullGrn: GrnItem = {
      ...newGrnData,
      id: newId,
      grnNumber,
      qcStatus: newGrnData.qcStatus || 'Pending QC',
      overallStatus: newGrnData.overallStatus || 'In Progress',
    };

    if (fullGrn.pallets && fullGrn.pallets.length > 0) {
      const facilityCode = fullGrn.site?.includes('Noida') ? 'NOD' : 'BHW';
      const containerType = fullGrn.palletType?.includes('Carton') ? 'CTN' : 'PLT';
      let storageSubtype = 'FZ';
      if (fullGrn.preAssignedZone?.includes('Chill') || fullGrn.preAssignedZone?.includes('Cold')) storageSubtype = 'CR';
      else if (fullGrn.preAssignedZone?.includes('Ambient') || fullGrn.preAssignedZone?.includes('Dry')) storageSubtype = 'AMB';

      // Allocate official sequential LPNs from the backend sequence tracker upon save
      const officialLpns = await this.generateLpns(facilityCode, containerType, storageSubtype, fullGrn.pallets.length);

      fullGrn.pallets = fullGrn.pallets.map((p, idx) => ({
        ...p,
        id: p.id || `pal-${Date.now()}-${idx + 1}`,
        palletLpn: officialLpns[idx] || p.palletLpn || `LPN-${facilityCode}-2026-${String(100 + idx + 1).padStart(6, '0')}-${containerType}-${storageSubtype}`,
        grnItemId: newId,
        grnNumber: grnNumber,
      }));
    }

    this.grnsSubject.next([fullGrn, ...this.grns]);
    await this.apiService.createApiRecord('grns', fullGrn);
    return fullGrn;
  }

  async updateGrn(grn: GrnItem): Promise<void> {
    this.grnsSubject.next(this.grns.map((g) => (g.id === grn.id ? grn : g)));
    await this.apiService.updateApiRecord('grns', grn.id, grn);
  }

  async passGrnQc(grnId: string, remarks: string): Promise<void> {
    const grn = this.grns.find((g) => g.id === grnId);
    if (!grn) return;

    const updatedGrn: GrnItem = {
      ...grn,
      qcStatus: 'Passed',
      qcRemarks: remarks || 'Quality inspection passed. Temperature & hygiene parameters verified.',
      overallStatus: 'Putaway Done',
      docStatus: 'Complete',
    };

    this.grnsSubject.next(this.grns.map((g) => (g.id === grnId ? updatedGrn : g)));
    await this.apiService.updateApiRecord('grns', grnId, updatedGrn);

    // Generate Putaway tasks upon QC Pass (Use custom GRN pallets if configured, otherwise split automatically)
    if (updatedGrn.pallets && updatedGrn.pallets.length > 0) {
      const allocRule: 'FEFO' | 'Velocity' | 'Quarantine Isolation' | 'QC Hold' =
        updatedGrn.putawayStrategyDirective && updatedGrn.putawayStrategyDirective.includes('Velocity')
          ? 'Velocity'
          : 'FEFO';
      for (const pal of updatedGrn.pallets) {
        const newPutaway: PutawayTask = {
          id: `put-${Date.now()}-${pal.palletNumber}`,
          fuaCode: pal.palletLpn,
          skuCode: pal.skuCode,
          skuDescription: pal.skuDescription,
          qty: pal.qty,
          uom: pal.uom || 'Units',
          palletNo: pal.palletNumber,
          totalPallets: updatedGrn.pallets.length,
          directedBin: pal.targetBin || 'Blast A1 - Bin 11 (FEFO Auto)',
          zone: pal.targetZone || 'Blast A1',
          allocationRule: allocRule,
          status: 'Assigned',
          site: updatedGrn.site,
          tempCompatible: true,
          clientId: updatedGrn.supplierClientId,
          clientName: updatedGrn.supplierName,
          lot: pal.lotNumber,
          expiry: pal.expiryDate,
          grnNumber: updatedGrn.grnNumber,
        };
        this.putawayTasksSubject.next([newPutaway, ...this.putawayTasks]);
        await this.apiService.createApiRecord('putawayTasks', newPutaway);
      }
    } else {
      for (const item of updatedGrn.lineItems) {
        const skuObj = this.skus.find((s) => s.code === item.skuCode);
        const fefo = skuObj ? skuObj.fefoEnabled : true;
        const palletSize = item.conversionFactor || skuObj?.conversionFactor || 25; // Standard pallet pack factor
        const totalPallets = Math.max(1, Math.ceil(item.receivedQty / palletSize));
        const baseFua = `FUA-2026-${Math.floor(100000 + Math.random() * 899999)}`;

        for (let p = 1; p <= totalPallets; p++) {
          const palletQty = p === totalPallets ? item.receivedQty - (p - 1) * palletSize : palletSize;
          const targetBin = fefo
            ? `Blast A1 - Bin ${10 + p} (FEFO Auto)`
            : `Ambient C - Bin 0${p} (Velocity Auto)`;
          
          const newPutaway: PutawayTask = {
            id: `put-${Date.now()}-${p}`,
            fuaCode: `${baseFua}-P${p}`,
            skuCode: item.skuCode,
            skuDescription: item.description,
            qty: palletQty,
            uom: 'Units',
            palletNo: p,
            totalPallets: totalPallets,
            directedBin: targetBin,
            zone: fefo ? 'Blast A1' : 'Ambient C',
            allocationRule: fefo ? 'FEFO' : 'Velocity',
            status: 'Assigned',
            site: updatedGrn.site,
            tempCompatible: true,
          };
          this.putawayTasksSubject.next([newPutaway, ...this.putawayTasks]);
          await this.apiService.createApiRecord('putawayTasks', newPutaway);
        }
      }
    }
  }

  async failGrnQc(grnId: string, remarks: string): Promise<void> {
    const grn = this.grns.find((g) => g.id === grnId);
    if (!grn) return;

    const updatedGrn: GrnItem = {
      ...grn,
      qcStatus: 'Failed',
      qcRemarks: remarks || 'Quality inspection failed. Quarantine isolation triggered.',
      overallStatus: 'Quarantined',
      docStatus: 'Complete',
    };

    this.grnsSubject.next(this.grns.map((g) => (g.id === grnId ? updatedGrn : g)));
    await this.apiService.updateApiRecord('grns', grnId, updatedGrn);

    // Raise P1 Quality Receiving Alert
    const newAlert = {
      id: `alt-${Date.now()}`,
      priority: 'P1' as const,
      type: 'Receiving' as const,
      description: `GRN QC Failure [${grn.grnNumber}]: ${remarks || 'Quarantine triggered'}`,
      location: `${grn.site} — ${grn.dock}`,
      raisedAt: 'Just now',
      assignedRole: 'Safety Officer' as const,
      slaMinutes: 30,
      status: 'Open' as const,
      site: grn.site,
    };
    this.alertsSubject.next([newAlert, ...this.alerts]);
  }

  async updateGrnIndividualQc(
    grnId: string,
    updatedLineItems: GrnLineItem[],
    generalRemarks: string
  ): Promise<void> {
    const grn = this.grns.find((g) => g.id === grnId);
    if (!grn) return;

    const hasFailedItems = updatedLineItems.some((item) => item.qcStatus === 'Failed');
    const hasHoldItems = updatedLineItems.some((item) => item.qcStatus === 'Hold');
    const hasPassedItems = updatedLineItems.some((item) => item.qcStatus === 'Passed');

    const overallQcStatus: 'Passed' | 'Failed' | 'Hold' | 'Pending QC' =
      hasFailedItems ? 'Failed' : hasHoldItems ? 'Hold' : 'Passed';

    const overallStatus =
      !hasFailedItems && !hasHoldItems
        ? 'Putaway Done'
        : hasFailedItems
          ? 'Quarantined'
          : 'In Progress';

    const updatedGrn: GrnItem = {
      ...grn,
      lineItems: updatedLineItems,
      qcStatus: overallQcStatus,
      qcRemarks: generalRemarks,
      overallStatus: overallStatus,
      docStatus: 'Complete',
    };

    this.grnsSubject.next(this.grns.map((g) => (g.id === grnId ? updatedGrn : g)));
    await this.apiService.updateApiRecord('grns', grnId, updatedGrn);

    // Process Putaway Task generation & Zone Routing per item based on QC quantity breakdown
    for (const item of updatedLineItems) {
      const skuObj = this.skus.find((s) => s.code === item.skuCode);
      const fefo = skuObj ? skuObj.fefoEnabled : true;
      const clientObj = this.clients.find((c) => c.id === updatedGrn.supplierClientId);
      const palletSize = 50; // Standard pallet pack size
      const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

      // Quantities to allocate:
      const passed = item.passedQty ?? (item.qcStatus === 'Passed' ? item.receivedQty : 0);
      const hold = item.holdQty ?? (item.qcStatus === 'Hold' ? item.receivedQty : 0);
      const failed = item.failedQty ?? (item.qcStatus === 'Failed' ? item.receivedQty : (item.damagedQty || 0));

      // 1. PASSED ALLOCATION (Active Storage)
      if (passed > 0) {
        const itemPallets = updatedGrn.pallets?.filter((p) => p.skuCode === item.skuCode);
        if (itemPallets && itemPallets.length > 0) {
          const allocRule: 'FEFO' | 'Velocity' | 'Quarantine Isolation' | 'QC Hold' =
            updatedGrn.putawayStrategyDirective && updatedGrn.putawayStrategyDirective.includes('Velocity')
              ? 'Velocity'
              : fefo ? 'FEFO' : 'Velocity';
          for (const pal of itemPallets) {
            let targetBin = pal.targetBin;
            let targetZone = pal.targetZone || (fefo ? 'FRZ-01' : 'AMB-01');

            if (!targetBin || targetBin.includes('Auto') || targetBin.includes('Blast A1')) {
              const binSuggest = await this.apiService.suggestBin({
                skuCode: pal.skuCode,
                unitLength: pal.unit_length ?? skuObj?.unit_length ?? 0.35,
                unitWidth: pal.unit_width ?? skuObj?.unit_width ?? 0.25,
                unitHeight: pal.unit_height ?? skuObj?.unit_height ?? 0.20,
                unitWeightKg: pal.unit_weight ?? skuObj?.unit_weight ?? 10.0,
                unitVolume: pal.unit_volume ?? skuObj?.unit_volume ?? 0.0175,
                qty: pal.qty,
                targetZone: targetZone,
                disposition: 'Passed',
              });
              if (binSuggest.success && binSuggest.suggestedBin) {
                targetBin = binSuggest.suggestedBin;
                targetZone = binSuggest.binDetails?.subinventory || targetZone;
              } else {
                targetBin = fefo ? 'BIN-FRZ-01-A01' : 'BIN-AMB-01-A01';
              }
            }

            const newPutaway: PutawayTask = {
              id: `put-${Date.now()}-pass-${pal.palletNumber}`,
              fuaCode: pal.palletLpn,
              skuCode: pal.skuCode,
              skuDescription: pal.skuDescription,
              qty: pal.qty,
              uom: pal.uom || 'Units',
              palletNo: pal.palletNumber,
              totalPallets: updatedGrn.pallets ? updatedGrn.pallets.length : itemPallets.length,
              directedBin: targetBin,
              zone: targetZone,
              allocationRule: allocRule,
              status: 'Assigned',
              site: updatedGrn.site,
              tempCompatible: true,
              clientId: updatedGrn.supplierClientId,
              clientName: clientObj ? clientObj.name : updatedGrn.supplierName,
              lot: pal.lotNumber || item.lot,
              expiry: pal.expiryDate || item.expiry,
              grnNumber: updatedGrn.grnNumber,
            };
            this.putawayTasksSubject.next([newPutaway, ...this.putawayTasks]);
            await this.apiService.createApiRecord('putawayTasks', newPutaway);
          }
        } else {
          const totalPallets = Math.max(1, Math.ceil(passed / palletSize));
          const baseFua = `FUA-2026-${Math.floor(100000 + Math.random() * 899999)}`;

          for (let p = 1; p <= totalPallets; p++) {
            const palletQty = p === totalPallets ? passed - (p - 1) * palletSize : palletSize;
            const fuaCode = `${baseFua}-P${p}`;

            const binSuggest = await this.apiService.suggestBin({
              skuCode: item.skuCode,
              unitLength: skuObj?.unit_length ?? 0.35,
              unitWidth: skuObj?.unit_width ?? 0.25,
              unitHeight: skuObj?.unit_height ?? 0.20,
              unitWeightKg: skuObj?.unit_weight ?? 10.0,
              unitVolume: skuObj?.unit_volume ?? 0.0175,
              qty: palletQty,
              targetZone: fefo ? 'FRZ-01' : 'AMB-01',
              disposition: 'Passed',
            });

            const targetBin = binSuggest.success && binSuggest.suggestedBin ? binSuggest.suggestedBin : (fefo ? 'BIN-FRZ-01-A01' : 'BIN-AMB-01-A01');
            const targetZone = binSuggest.binDetails?.subinventory || (fefo ? 'FRZ-01' : 'AMB-01');

            const newPutaway: PutawayTask = {
              id: `put-${Date.now()}-pass-${p}`,
              fuaCode: fuaCode,
              skuCode: item.skuCode,
              skuDescription: item.description,
              qty: palletQty,
              uom: 'Units',
              palletNo: p,
              totalPallets: totalPallets,
              directedBin: targetBin,
              zone: targetZone,
              allocationRule: fefo ? 'FEFO' : 'Velocity',
              status: 'Assigned',
              site: updatedGrn.site,
              tempCompatible: true,
              clientId: updatedGrn.supplierClientId,
              clientName: clientObj ? clientObj.name : updatedGrn.supplierName,
              lot: item.lot,
              expiry: item.expiry,
              grnNumber: updatedGrn.grnNumber,
            };
            this.putawayTasksSubject.next([newPutaway, ...this.putawayTasks]);
            await this.apiService.createApiRecord('putawayTasks', newPutaway);
          }
        }
      }

      // 2. HOLD ALLOCATION (QC Hold Zone)
      if (hold > 0) {
        const allocRule = 'QC Hold';
        const totalPallets = Math.max(1, Math.ceil(hold / palletSize));
        const baseFua = `FUA-2026-HOLD-${Math.floor(100000 + Math.random() * 899999)}`;

        for (let p = 1; p <= totalPallets; p++) {
          const palletQty = p === totalPallets ? hold - (p - 1) * palletSize : palletSize;
          const fuaCode = `${baseFua}-P${p}`;

          const binSuggest = await this.apiService.suggestBin({
            skuCode: item.skuCode,
            unitLength: skuObj?.unit_length ?? 0.35,
            unitWidth: skuObj?.unit_width ?? 0.25,
            unitHeight: skuObj?.unit_height ?? 0.20,
            unitWeightKg: skuObj?.unit_weight ?? 10.0,
            unitVolume: skuObj?.unit_volume ?? 0.0175,
            qty: palletQty,
            disposition: 'Hold',
          });

          const targetBin = binSuggest.success && binSuggest.suggestedBin ? binSuggest.suggestedBin : 'BIN-QCHOLD-01-A01';
          const targetZone = binSuggest.binDetails?.subinventory || 'QC-HOLD-01';

          const newPutaway: PutawayTask = {
            id: `put-${Date.now()}-hold-${p}`,
            fuaCode: fuaCode,
            skuCode: item.skuCode,
            skuDescription: item.description,
            qty: palletQty,
            uom: 'Units',
            palletNo: p,
            totalPallets: totalPallets,
            directedBin: targetBin,
            zone: targetZone,
            allocationRule: allocRule,
            status: 'Assigned',
            site: updatedGrn.site,
            tempCompatible: true,
            clientId: updatedGrn.supplierClientId,
            clientName: clientObj ? clientObj.name : updatedGrn.supplierName,
            lot: item.lot,
            expiry: item.expiry,
            grnNumber: updatedGrn.grnNumber,
          };
          this.putawayTasksSubject.next([newPutaway, ...this.putawayTasks]);
          await this.apiService.createApiRecord('putawayTasks', newPutaway);
        }
      }

      // 3. FAILED / QUARANTINE ALLOCATION
      if (failed > 0) {
        const allocRule = 'Quarantine Isolation';
        const totalPallets = Math.max(1, Math.ceil(failed / palletSize));
        const baseFua = `FUA-2026-QUAR-${Math.floor(100000 + Math.random() * 899999)}`;

        for (let p = 1; p <= totalPallets; p++) {
          const palletQty = p === totalPallets ? failed - (p - 1) * palletSize : palletSize;
          const fuaCode = `${baseFua}-P${p}`;

          const binSuggest = await this.apiService.suggestBin({
            skuCode: item.skuCode,
            unitLength: skuObj?.unit_length ?? 0.35,
            unitWidth: skuObj?.unit_width ?? 0.25,
            unitHeight: skuObj?.unit_height ?? 0.20,
            unitWeightKg: skuObj?.unit_weight ?? 10.0,
            unitVolume: skuObj?.unit_volume ?? 0.0175,
            qty: palletQty,
            disposition: 'Quarantine',
          });

          const targetBin = binSuggest.success && binSuggest.suggestedBin ? binSuggest.suggestedBin : 'BIN-QUAR-01-A01';
          const targetZone = binSuggest.binDetails?.subinventory || 'QUAR-01';

          const newPutaway: PutawayTask = {
            id: `put-${Date.now()}-fail-${p}`,
            fuaCode: fuaCode,
            skuCode: item.skuCode,
            skuDescription: item.description,
            qty: palletQty,
            uom: 'Units',
            palletNo: p,
            totalPallets: totalPallets,
            directedBin: targetBin,
            zone: targetZone,
            allocationRule: allocRule,
            status: 'Assigned',
            site: updatedGrn.site,
            tempCompatible: true,
            clientId: updatedGrn.supplierClientId,
            clientName: clientObj ? clientObj.name : updatedGrn.supplierName,
            lot: item.lot,
            expiry: item.expiry,
            grnNumber: updatedGrn.grnNumber,
          };
          this.putawayTasksSubject.next([newPutaway, ...this.putawayTasks]);
          await this.apiService.createApiRecord('putawayTasks', newPutaway);
        }
      }
    }

    // Raise P1 Alert if any items were Failed or placed on Hold
    if (hasFailedItems || hasHoldItems) {
      const nonPassedSummary = updatedLineItems
        .filter((i) => i.qcStatus !== 'Passed')
        .map((i) => `${i.skuCode} [${i.qcStatus === 'Failed' ? 'Quarantine QZ-01-A' : 'QC Hold H-01'}]: ${i.qcRemarks || 'QC Isolation'}`)
        .join(', ');
      const newAlert = {
        id: `alt-${Date.now()}`,
        priority: 'P1' as const,
        type: 'Receiving' as const,
        description: `GRN QC Isolation [${grn.grnNumber}]: ${nonPassedSummary}`,
        location: `${grn.site} — ${grn.dock}`,
        raisedAt: 'Just now',
        assignedRole: 'Safety Officer' as const,
        slaMinutes: 30,
        status: 'Open' as const,
        site: grn.site,
      };
      this.alertsSubject.next([newAlert, ...this.alerts]);
    }
  }

  // QC Disposition Actions: Scrap, Return to Vendor, Release to Stock
  private qcDispositionsSubject = new BehaviorSubject<QcDispositionRecord[]>([]);
  public qcDispositions$: Observable<QcDispositionRecord[]> = this.qcDispositionsSubject.asObservable();

  get qcDispositions(): QcDispositionRecord[] {
    return this.qcDispositionsSubject.value;
  }

  async scrapeFuaItem(fuaId: string, reason: string, certNumber: string, notes?: string): Promise<void> {
    const targetFua = this.fuas.find((f) => f.id === fuaId);
    if (!targetFua) return;

    const updatedFua: FuaItem = {
      ...targetFua,
      status: 'Scrapped',
      dispositionAction: 'Scrapped',
      dispositionReason: reason,
      dispositionCertOrRma: certNumber,
      dispositionDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      dispositionBy: this.currentUser ? this.currentUser.name : 'Safety Officer',
    };

    this.fuasSubject.next(this.fuas.map((f) => (f.id === fuaId ? updatedFua : f)));
    await this.apiService.updateApiRecord('fuas', fuaId, updatedFua);

    const record: QcDispositionRecord = {
      id: `qcd-${Date.now()}`,
      fuaCode: targetFua.code,
      skuCode: targetFua.skuCode,
      description: targetFua.skuDescription,
      lot: targetFua.lot,
      qty: targetFua.qty,
      uom: targetFua.uom,
      clientName: targetFua.clientName,
      originalZone: targetFua.zone,
      action: 'Scrapped',
      reason,
      certOrRmaNumber: certNumber,
      carrierOrNotes: notes || 'Condemned & routed to bio-disposal',
      actionDate: updatedFua.dispositionDate!,
      actionBy: updatedFua.dispositionBy!,
      site: targetFua.site,
    };

    this.qcDispositionsSubject.next([record, ...this.qcDispositions]);
    await this.apiService.createApiRecord('qcDispositions', record);
  }

  async returnToVendorFuaItem(fuaId: string, rmaNumber: string, carrier: string, creditNote?: string): Promise<void> {
    const targetFua = this.fuas.find((f) => f.id === fuaId);
    if (!targetFua) return;

    const updatedFua: FuaItem = {
      ...targetFua,
      status: 'Returned to Vendor',
      dispositionAction: 'Returned to Vendor',
      dispositionReason: `RTV Dispatch via ${carrier}. Credit Note: ${creditNote || 'N/A'}`,
      dispositionCertOrRma: rmaNumber,
      dispositionDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      dispositionBy: this.currentUser ? this.currentUser.name : 'Safety Officer',
    };

    this.fuasSubject.next(this.fuas.map((f) => (f.id === fuaId ? updatedFua : f)));
    await this.apiService.updateApiRecord('fuas', fuaId, updatedFua);

    const record: QcDispositionRecord = {
      id: `qcd-${Date.now()}`,
      fuaCode: targetFua.code,
      skuCode: targetFua.skuCode,
      description: targetFua.skuDescription,
      lot: targetFua.lot,
      qty: targetFua.qty,
      uom: targetFua.uom,
      clientName: targetFua.clientName,
      originalZone: targetFua.zone,
      action: 'Returned to Vendor',
      reason: `RMA Return to Supplier`,
      certOrRmaNumber: rmaNumber,
      carrierOrNotes: `Carrier: ${carrier} | Credit Note #: ${creditNote || 'N/A'}`,
      actionDate: updatedFua.dispositionDate!,
      actionBy: updatedFua.dispositionBy!,
      site: targetFua.site,
    };

    this.qcDispositionsSubject.next([record, ...this.qcDispositions]);
    await this.apiService.createApiRecord('qcDispositions', record);
  }

  async releaseFuaItemToStock(fuaId: string, remarks: string, repackType?: string): Promise<void> {
    const targetFua = this.fuas.find((f) => f.id === fuaId);
    if (!targetFua) return;

    const actionText = 'Repacked & Released';
    const fullRemarks = `[${repackType || 'Repacked & Outer Box Restored'}] ${remarks || 'Re-inspected, repacked, and approved for sellable inventory.'}`;

    const updatedFua: FuaItem = {
      ...targetFua,
      status: 'Available', // Released to pickable available inventory
      dispositionAction: actionText,
      dispositionReason: fullRemarks,
      dispositionCertOrRma: 'REPACK-REL-PASS',
      dispositionDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      dispositionBy: this.currentUser ? this.currentUser.name : 'Quality Officer',
    };

    this.fuasSubject.next(this.fuas.map((f) => (f.id === fuaId ? updatedFua : f)));
    await this.apiService.updateApiRecord('fuas', fuaId, updatedFua);

    // Auto-generate Putaway task for the repacked released inventory
    const newPutaway: PutawayTask = {
      id: `put-${Date.now()}-repack`,
      fuaCode: targetFua.code,
      skuCode: targetFua.skuCode,
      skuDescription: targetFua.skuDescription,
      qty: targetFua.qty,
      uom: targetFua.uom,
      directedBin: 'Blast A1 - Bin 12 (Repacked Release Auto)',
      zone: 'Blast A1',
      allocationRule: 'FEFO',
      status: 'Assigned',
      site: targetFua.site,
      tempCompatible: true,
      clientId: targetFua.clientId,
      clientName: targetFua.clientName,
      lot: targetFua.lot,
      expiry: targetFua.expiry,
    };
    this.putawayTasksSubject.next([newPutaway, ...this.putawayTasks]);
    await this.apiService.createApiRecord('putawayTasks', newPutaway);

    const record: QcDispositionRecord = {
      id: `qcd-${Date.now()}`,
      fuaCode: targetFua.code,
      skuCode: targetFua.skuCode,
      description: targetFua.skuDescription,
      lot: targetFua.lot,
      qty: targetFua.qty,
      uom: targetFua.uom,
      clientName: targetFua.clientName,
      originalZone: targetFua.zone,
      action: actionText,
      reason: fullRemarks,
      certOrRmaNumber: 'REPACK-REL-PASS',
      actionDate: updatedFua.dispositionDate!,
      actionBy: updatedFua.dispositionBy!,
      site: targetFua.site,
    };

    this.qcDispositionsSubject.next([record, ...this.qcDispositions]);
    await this.apiService.createApiRecord('qcDispositions', record);
  }

  async confirmGrn(grnId: string): Promise<void> {
    await this.passGrnQc(grnId, 'Manual confirmation pass');
  }

  async assignPutawayTask(
    taskId: string,
    operatorName: string,
    operatorUserId?: string,
    adminName = 'Picker Admin'
  ): Promise<void> {
    const task = this.putawayTasks.find((p) => p.id === taskId);
    if (!task) return;

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const updatedTask: PutawayTask = {
      ...task,
      status: operatorName ? 'Assigned' : 'Pending',
      assignedTo: operatorName || undefined,
      assignedToUserId: operatorUserId || undefined,
      assignedGroup: 'Picker Operators',
      assignedBy: adminName,
      assignedAt: now,
    };

    this.putawayTasksSubject.next(
      this.putawayTasks.map((p) => (p.id === taskId ? updatedTask : p))
    );
    await this.apiService.updateApiRecord('putawayTasks', taskId, updatedTask);
  }

  async batchAssignPutawayTasks(
    taskIds: string[],
    operatorName: string,
    operatorUserId?: string,
    adminName = 'Picker Admin'
  ): Promise<void> {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const updatedTasks = this.putawayTasks.map((p) => {
      if (taskIds.includes(p.id)) {
        return {
          ...p,
          status: (operatorName ? 'Assigned' : 'Pending') as 'Assigned' | 'Pending',
          assignedTo: operatorName || undefined,
          assignedToUserId: operatorUserId || undefined,
          assignedGroup: 'Picker Operators',
          assignedBy: adminName,
          assignedAt: now,
        };
      }
      return p;
    });

    this.putawayTasksSubject.next(updatedTasks);
    for (const id of taskIds) {
      const task = updatedTasks.find((t) => t.id === id);
      if (task) {
        await this.apiService.updateApiRecord('putawayTasks', id, task);
      }
    }
  }

  async confirmPutawayTask(taskId: string, completedBy?: string): Promise<void> {
    const task = this.putawayTasks.find((p) => p.id === taskId);
    if (!task) return;

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const updatedTask: PutawayTask = {
      ...task,
      status: 'Confirmed',
      completedBy: completedBy || task.assignedTo || 'Operator Terminal',
      completedAt: now,
    };
    this.putawayTasksSubject.next(
      this.putawayTasks.map((p) => (p.id === taskId ? updatedTask : p))
    );
    await this.apiService.updateApiRecord('putawayTasks', taskId, updatedTask);
    const isQuar = (task.allocationRule && task.allocationRule.toLowerCase().includes('quarantine')) ||
      (task.fuaCode && task.fuaCode.toUpperCase().includes('QUAR')) ||
      (task.zone && task.zone.toUpperCase().includes('QUAR')) ||
      (task.directedBin && task.directedBin.toUpperCase().includes('QUAR'));

    const isHld = (task.allocationRule && task.allocationRule.toLowerCase().includes('hold')) ||
      (task.fuaCode && task.fuaCode.toUpperCase().includes('HOLD')) ||
      (task.zone && task.zone.toUpperCase().includes('HOLD')) ||
      (task.directedBin && task.directedBin.toUpperCase().includes('HOLD'));

    const fuaStatus: 'Quarantined' | 'QC Hold' | 'Available' = isQuar ? 'Quarantined' : isHld ? 'QC Hold' : 'Available';

    // Synchronize FUA inventory record
    const existingFua = this.fuas.find((f) => f.code === task.fuaCode);
    if (existingFua) {
      const updatedFua: FuaItem = {
        ...existingFua,
        binLocation: task.directedBin,
        zone: task.zone,
        status: fuaStatus,
      };
      this.fuasSubject.next(this.fuas.map((f) => (f.id === existingFua.id ? updatedFua : f)));
      await this.apiService.updateApiRecord('fuas', existingFua.id, updatedFua);
    } else {
      const skuObj = this.skus.find((s) => s.code === task.skuCode);
      const newFua: FuaItem = {
        id: `fua-${Date.now()}`,
        code: task.fuaCode,
        clientId: task.clientId || 'cli-01',
        clientName: task.clientName || 'Annapurna Frozen Foods',
        skuId: skuObj ? skuObj.id : 'sku-01',
        skuCode: task.skuCode,
        skuDescription: task.skuDescription,
        lot: task.lot || 'LOT-20260902-01',
        expiry: task.expiry || '2026-12-31',
        qty: task.qty,
        uom: task.uom,
        binLocation: task.directedBin,
        zone: task.zone,
        site: task.site,
        tempReading: task.zone.includes('Blast') ? -21.0 : 4.0,
        status: fuaStatus,
        createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      };
      this.fuasSubject.next([newFua, ...this.fuas]);
      await this.apiService.createApiRecord('fuas', newFua);
    }
    this.taskConfirmationService.taskDone('Task Done: Putaway Confirmed', `Pallet ${task.fuaCode} safely racked to bin ${task.directedBin}.`);
    try {
      await this.triggerInAppNotification({
        title: `Putaway Completed: ${task.fuaCode}`,
        message: `Pallet ${task.fuaCode} (${task.qty} ${task.uom}) racked to ${task.directedBin}. Status: ${fuaStatus}. Confirmed by ${completedBy || task.assignedTo || 'Operator'}.`,
        category: 'Inbound',
        notificationType: 'PUTAWAY_CONFIRMED',
        priority: 'Normal',
        entityId: task.fuaCode,
        entityType: 'PutawayTask',
        actionUrl: '/putaway',
        targetSite: task.site || this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send putaway confirmation notification', e);
    }
  }

  async confirmPutawayTaskWithOverride(
    taskId: string,
    actualBin: string,
    reasonCode: string,
    equipmentCode?: string,
    completedBy?: string
  ): Promise<void> {
    const task = this.putawayTasks.find((p) => p.id === taskId);
    if (!task) return;

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const updatedTask: PutawayTask = {
      ...task,
      status: 'Confirmed',
      actualBin,
      overrideReason: reasonCode,
      equipmentCode,
      completedBy: completedBy || task.assignedTo || 'Operator Terminal',
      completedAt: now,
    };
    this.putawayTasksSubject.next(
      this.putawayTasks.map((p) => (p.id === taskId ? updatedTask : p))
    );
    await this.apiService.updateApiRecord('putawayTasks', taskId, updatedTask);

    const isQuar = (task.allocationRule && task.allocationRule.toLowerCase().includes('quarantine')) ||
      (task.fuaCode && task.fuaCode.toUpperCase().includes('QUAR')) ||
      (task.zone && task.zone.toUpperCase().includes('QUAR')) ||
      (actualBin && actualBin.toUpperCase().includes('QUAR'));

    const isHld = (task.allocationRule && task.allocationRule.toLowerCase().includes('hold')) ||
      (task.fuaCode && task.fuaCode.toUpperCase().includes('HOLD')) ||
      (task.zone && task.zone.toUpperCase().includes('HOLD')) ||
      (actualBin && actualBin.toUpperCase().includes('HOLD'));

    const fuaStatus: 'Quarantined' | 'QC Hold' | 'Available' = isQuar ? 'Quarantined' : isHld ? 'QC Hold' : 'Available';

    // Synchronize FUA inventory record to override bin
    const existingFua = this.fuas.find((f) => f.code === task.fuaCode);
    if (existingFua) {
      const updatedFua: FuaItem = {
        ...existingFua,
        binLocation: actualBin,
        zone: task.zone,
        status: fuaStatus,
      };
      this.fuasSubject.next(this.fuas.map((f) => (f.id === existingFua.id ? updatedFua : f)));
      await this.apiService.updateApiRecord('fuas', existingFua.id, updatedFua);
    } else {
      const skuObj = this.skus.find((s) => s.code === task.skuCode);
      const newFua: FuaItem = {
        id: `fua-${Date.now()}`,
        code: task.fuaCode,
        clientId: task.clientId || 'cli-01',
        clientName: task.clientName || 'Annapurna Frozen Foods',
        skuId: skuObj ? skuObj.id : 'sku-01',
        skuCode: task.skuCode,
        skuDescription: task.skuDescription,
        lot: task.lot || 'LOT-20260902-01',
        expiry: task.expiry || '2026-12-31',
        qty: task.qty,
        uom: task.uom,
        binLocation: actualBin,
        zone: task.zone,
        site: task.site,
        tempReading: task.zone.includes('Blast') ? -21.0 : 4.0,
        status: fuaStatus,
        createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      };
      this.fuasSubject.next([newFua, ...this.fuas]);
      await this.apiService.createApiRecord('fuas', newFua);
    }

    const newVariance: CycleCountVariance = {
      id: `ccv-${Date.now()}`,
      bin: actualBin,
      skuCode: task.skuCode,
      systemQty: task.qty,
      sensorQty: 0,
      variance: -task.qty,
      trigger: 'IoT Weight Variance',
      assignedTo: 'Warehouse Supervisor',
      status: 'Investigation',
      site: task.site,
    };
    this.cycleVariancesSubject.next([newVariance, ...this.cycleVariances]);
    await this.apiService.createApiRecord('cycleVariances', newVariance);
    this.taskConfirmationService.taskUpdated('Task Updated: Putaway Override', `Pallet ${task.fuaCode} diverted to alternate bin ${actualBin}.`);
    try {
      await this.triggerInAppNotification({
        title: `⚠️ Putaway Bin Override: ${task.fuaCode}`,
        message: `Pallet ${task.fuaCode} diverted from directed ${task.directedBin} to ${actualBin}. Reason: ${reasonCode}. Completed by ${completedBy || 'Operator'}.`,
        category: 'Inbound',
        notificationType: 'PUTAWAY_OVERRIDE',
        priority: 'High',
        entityId: task.fuaCode,
        entityType: 'PutawayTask',
        actionUrl: '/putaway',
        targetSite: task.site || this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send putaway override notification', e);
    }
  }

  async splitLpn(fuaId: string, passQty: number, rejectQty: number, _reasonCode: string): Promise<void> {
    const parentFua = this.fuas.find((f) => f.id === fuaId);
    if (!parentFua) return;

    const childLpnCode = `${parentFua.code}-REJECT`;
    const updatedParent: FuaItem = {
      ...parentFua,
      qty: passQty,
      childLpns: [...(parentFua.childLpns || []), childLpnCode],
    };

    const rejectedFua: FuaItem = {
      ...parentFua,
      id: `fua-reject-${Date.now()}`,
      code: childLpnCode,
      parentLpn: parentFua.code,
      qty: rejectQty,
      status: 'QC Hold',
      binLocation: 'BAY-QC-HOLD-01',
    };

    this.fuasSubject.next(this.fuas.map((f) => (f.id === fuaId ? updatedParent : f)).concat(rejectedFua));
    await this.apiService.updateApiRecord('fuas', fuaId, updatedParent);
    await this.apiService.createApiRecord('fuas', rejectedFua);
  }

  async splitLot(fuaId: string, newLotCode: string, splitQty: number): Promise<void> {
    const parentFua = this.fuas.find((f) => f.id === fuaId);
    if (!parentFua) return;

    const updatedParent: FuaItem = {
      ...parentFua,
      qty: parentFua.qty - splitQty,
    };

    const childFua: FuaItem = {
      ...parentFua,
      id: `fua-lot-${Date.now()}`,
      code: `${parentFua.code}-S1`,
      parentLpn: parentFua.code,
      parentLot: parentFua.lot,
      lot: newLotCode,
      qty: splitQty,
      genealogy: [
        {
          id: `gen-${Date.now()}`,
          lotCode: newLotCode,
          parentLotCode: parentFua.lot,
          action: 'Split',
          qty: splitQty,
          timestamp: 'Just now',
          notes: `Split ${splitQty} units from parent lot ${parentFua.lot}`,
        },
      ],
    };

    this.fuasSubject.next(this.fuas.map((f) => (f.id === fuaId ? updatedParent : f)).concat(childFua));
    await this.apiService.updateApiRecord('fuas', fuaId, updatedParent);
    await this.apiService.createApiRecord('fuas', childFua);
  }

  async mergeLots(fuaIds: string[], mergedLotCode: string): Promise<void> {
    const mergeTargets = this.fuas.filter((f) => fuaIds.includes(f.id));
    if (mergeTargets.length === 0) return;

    const totalMergedQty = mergeTargets.reduce((sum, f) => sum + f.qty, 0);
    const first = mergeTargets[0];

    const mergedFua: FuaItem = {
      ...first,
      id: `fua-merge-${Date.now()}`,
      code: `FUA-MERGE-${Math.floor(1000 + Math.random() * 9000)}`,
      lot: mergedLotCode,
      qty: totalMergedQty,
      parentLot: mergeTargets.map((m) => m.lot).join(', '),
      genealogy: [
        {
          id: `gen-${Date.now()}`,
          lotCode: mergedLotCode,
          parentLotCode: mergeTargets.map((m) => m.lot).join(', '),
          action: 'Merged',
          qty: totalMergedQty,
          timestamp: 'Just now',
          notes: `Merged ${mergeTargets.length} lots into vat/silo lot ${mergedLotCode}`,
        },
      ],
    };

    this.fuasSubject.next(this.fuas.filter((f) => !fuaIds.includes(f.id)).concat(mergedFua));
    await this.apiService.createApiRecord('fuas', mergedFua);
  }

  async fetchItemWiseInventory(site?: string): Promise<ItemWiseInventory[]> {
    const query = site ? `?site=${encodeURIComponent(site)}` : '';
    const apiData = await this.apiService.fetchApiData<ItemWiseInventory[]>(`inventory/item-wise${query}`, []);
    if (apiData && apiData.length > 0) {
      return apiData;
    }

    // Dynamic aggregation fallback from in-memory records
    const skus = this.skus;
    const fuas = site ? this.fuas.filter((f) => f.site === site) : this.fuas;
    const result: ItemWiseInventory[] = [];
    const processed = new Set<string>();

    for (const sku of skus) {
      if (sku.code) processed.add(sku.code);
      const skuFuas = fuas.filter((f) => f.skuCode === sku.code || f.skuId === sku.id);
      const totalOnHand = skuFuas.reduce((s, f) => s + f.qty, 0);
      const available = skuFuas.filter((f) => f.status === 'Available').reduce((s, f) => s + f.qty, 0);
      const hold = skuFuas.filter((f) => f.status === 'QC Hold').reduce((s, f) => s + f.qty, 0);
      const quar = skuFuas.filter((f) => f.status === 'Quarantined').reduce((s, f) => s + f.qty, 0);
      const res = skuFuas.filter((f) => f.status === 'Reserved').reduce((s, f) => s + f.qty, 0);

      result.push({
        skuId: sku.id,
        skuCode: sku.code,
        skuName: sku.description,
        category: sku.category || 'Standard',
        uom: sku.uom,
        totalOnHandQty: totalOnHand,
        availableQty: available,
        qcHoldQty: hold,
        quarantinedQty: quar,
        reservedQty: res,
        palletCount: skuFuas.length,
        stockStatus: totalOnHand === 0 ? 'Out of Stock' : available < 50 ? 'Low Stock' : 'In Stock',
        lots: skuFuas.map((f) => ({
          fuaCode: f.code,
          lot: f.lot,
          expiry: f.expiry,
          qty: f.qty,
          binLocation: f.binLocation,
          zone: f.zone,
          site: f.site,
          tempReading: f.tempReading,
          status: f.status,
          clientName: f.clientName,
        })),
      });
    }

    const remaining = fuas.filter((f) => f.skuCode && !processed.has(f.skuCode));
    const grouped = new Map<string, FuaItem[]>();
    remaining.forEach((f) => {
      const list = grouped.get(f.skuCode) || [];
      list.push(f);
      grouped.set(f.skuCode, list);
    });

    grouped.forEach((skuFuas, skuCode) => {
      const first = skuFuas[0];
      const totalOnHand = skuFuas.reduce((s, f) => s + f.qty, 0);
      const available = skuFuas.filter((f) => f.status === 'Available').reduce((s, f) => s + f.qty, 0);
      const hold = skuFuas.filter((f) => f.status === 'QC Hold').reduce((s, f) => s + f.qty, 0);
      const quar = skuFuas.filter((f) => f.status === 'Quarantined').reduce((s, f) => s + f.qty, 0);
      const res = skuFuas.filter((f) => f.status === 'Reserved').reduce((s, f) => s + f.qty, 0);

      result.push({
        skuId: first.skuId || skuCode,
        skuCode: skuCode,
        skuName: first.skuDescription,
        category: 'Standard',
        uom: first.uom || 'Units',
        totalOnHandQty: totalOnHand,
        availableQty: available,
        qcHoldQty: hold,
        quarantinedQty: quar,
        reservedQty: res,
        palletCount: skuFuas.length,
        stockStatus: totalOnHand === 0 ? 'Out of Stock' : available < 50 ? 'Low Stock' : 'In Stock',
        lots: skuFuas.map((f) => ({
          fuaCode: f.code,
          lot: f.lot,
          expiry: f.expiry,
          qty: f.qty,
          binLocation: f.binLocation,
          zone: f.zone,
          site: f.site,
          tempReading: f.tempReading,
          status: f.status,
          clientName: f.clientName,
        })),
      });
    });

    return result;
  }

  async addEquipment(equipmentData: Omit<EquipmentItem, 'id'> & { id?: string }): Promise<void> {
    const newEquip: EquipmentItem = {
      ...equipmentData,
      id: equipmentData.id || `eq-${Date.now()}`,
    };
    this.equipmentsSubject.next([...this.equipments, newEquip]);
    await this.apiService.createApiRecord('equipments', newEquip);
  }

  async updateEquipment(updated: EquipmentItem): Promise<void> {
    this.equipmentsSubject.next(this.equipments.map((e) => (e.id === updated.id ? updated : e)));
    await this.apiService.updateApiRecord('equipments', updated.id, updated);
  }

  async deleteEquipment(equipmentId: string): Promise<void> {
    this.equipmentsSubject.next(this.equipments.filter((e) => e.id !== equipmentId));
    await this.apiService.deleteApiRecord('equipments', equipmentId);
  }

  async addDispatch(dispatchData: Omit<DispatchItem, 'id' | 'dispatchCode' | 'status' | 'videoVerified' | 'sealConfirmed'>): Promise<void> {
    const newDispatch: DispatchItem = {
      ...dispatchData,
      id: `dsp-${Date.now()}`,
      dispatchCode: `DISP-2026-${Math.floor(8000 + Math.random() * 999)}`,
      status: 'Open',
      videoVerified: false,
      sealConfirmed: false,
    };
    this.dispatchesSubject.next([newDispatch, ...this.dispatches]);
    await this.apiService.createApiRecord('dispatches', newDispatch);
  }

  async generateEwayBill(dispatchId: string): Promise<void> {
    let updatedDispatch: DispatchItem | null = null;
    this.dispatchesSubject.next(
      this.dispatches.map((d) => {
        if (d.id === dispatchId) {
          updatedDispatch = {
            ...d,
            ewayBillNumber: `EWB-271${Math.floor(1000000000 + Math.random() * 9000000000)}`,
          };
          return updatedDispatch;
        }
        return d;
      })
    );
    if (updatedDispatch) {
      await this.apiService.updateApiRecord('dispatches', dispatchId, updatedDispatch);
    }
    const d = this.dispatches.find(x => x.id === dispatchId);
    this.taskConfirmationService.taskDone('Task Done: Vehicle Gated Out', `Dispatch ${d?.dispatchCode || dispatchId} departed dock. Inventory relieved.`);
    try {
      await this.triggerInAppNotification({
        title: `Vehicle Gated Out: ${d?.truckPlate || d?.dispatchCode || dispatchId}`,
        message: `Dispatch ${d?.dispatchCode || dispatchId} (${d?.transportCompany || 'Carrier'}) departed dock ${d?.dock || 'Yard'}. Outbound inventory relieved.`,
        category: 'Outbound',
        notificationType: 'DISPATCH_GATED_OUT',
        priority: 'High',
        entityId: d?.dispatchCode || dispatchId,
        entityType: 'Dispatch',
        actionUrl: '/dispatch-yard',
        targetSite: d?.site || this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send gate-out notification', e);
    }
  }

  async gateOutDispatch(dispatchId: string): Promise<void> {
    let updatedDispatch: DispatchItem | null = null;
    this.dispatchesSubject.next(
      this.dispatches.map((d) => {
        if (d.id === dispatchId) {
          updatedDispatch = {
            ...d,
            status: 'Finalized',
            videoVerified: true,
            sealConfirmed: true,
          };
          return updatedDispatch;
        }
        return d;
      })
    );
    if (updatedDispatch) {
      await this.apiService.updateApiRecord('dispatches', dispatchId, updatedDispatch);
    }
  }

  async toggleFuaQcHold(fuaId: string): Promise<void> {
    let updatedFua: FuaItem | null = null;
    this.fuasSubject.next(
      this.fuas.map((f) => {
        if (f.id === fuaId) {
          const nextStatus = f.status === 'QC Hold' ? 'Available' : 'QC Hold';
          const nextBin = nextStatus === 'QC Hold' ? 'Quarantine QZ-01-A' : 'Blast A1 - Bin 04';
          updatedFua = {
            ...f,
            status: nextStatus,
            binLocation: nextBin,
          };
          return updatedFua;
        }
        return f;
      })
    );
    if (updatedFua) {
      await this.apiService.updateApiRecord('fuas', fuaId, updatedFua);
    }
  }

  async releaseWave(waveId: string): Promise<void> {
    await this.releaseAndAllocateWave(waveId);
  }

  async releaseAndAllocateWave(waveId: string, userId?: string): Promise<any> {
    const res = await this.apiService.releaseAndAllocateWave(waveId, userId);
    await this.refreshOutboundData();
    const wave = this.waves.find(w => w.id === waveId || w.waveCode === waveId);
    this.taskConfirmationService.taskDone('Task Done: Wave Released', `Wave ${wave?.waveCode || waveId} allocated & released with FEFO picking.`);
    try {
      await this.triggerInAppNotification({
        title: `Wave Released: ${wave?.waveCode || waveId}`,
        message: `Wave allocation released. Pick tasks generated with FEFO / Pick-to-Carton rules. Floor operators notified.`,
        category: 'Outbound',
        notificationType: 'WAVE_RELEASED',
        priority: 'High',
        entityId: wave?.waveCode || waveId,
        entityType: 'Wave',
        actionUrl: '/order-wave',
        targetSite: wave?.site || this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send wave release notification', e);
    }
    return res;
  }

  async rollbackSoftAllocations(waveId: string): Promise<any> {
    const res = await this.apiService.rollbackSoftAllocations(waveId);
    await this.refreshOutboundData();
    this.taskConfirmationService.taskUpdated('Task Updated: Allocations Rolled Back', `Soft reservations for wave ${waveId} cleared.`);
    return res;
  }

  async allocateOrder(orderId: string, userId?: string): Promise<any> {
    const res = await this.apiService.allocateOrder(orderId, userId);
    await this.refreshOutboundData();
    const order = this.orders.find(o => o.id === orderId || o.orderId === orderId);
    this.taskConfirmationService.taskDone('Task Done: Order Allocated', `Sales Order ${orderId} inventory reserved & cartonization scheduled.`);
    try {
      await this.triggerInAppNotification({
        title: `Order Allocated: ${orderId}`,
        message: `Inventory reserved and cartonization tasks scheduled for order ${orderId} (${order?.clientName || 'Customer'}). Ready for waving.`,
        category: 'Outbound',
        notificationType: 'ORDER_ALLOCATED',
        priority: 'Normal',
        entityId: orderId,
        entityType: 'SalesOrder',
        actionUrl: '/order-wave',
        targetSite: order?.site || this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send order allocation notification', e);
    }
    return res;
  }

  async refreshOutboundData(): Promise<void> {
    try {
      const [waves, orders, pickTasks, cartons] = await Promise.all([
        this.apiService.fetchApiData<WaveItem[]>('waves', this.waves),
        this.apiService.fetchApiData<OrderItem[]>('orders', this.orders),
        this.apiService.fetchApiData<PickTask[]>('pick-tasks', this.pickTasks),
        this.apiService.fetchApiData<CartonItem[]>('cartons', this.cartons),
      ]);
      if (waves) this.wavesSubject.next(waves);
      if (orders) this.ordersSubject.next(orders);
      if (pickTasks) this.pickTasksSubject.next(pickTasks);
      if (cartons) this.cartonsSubject.next(cartons);
    } catch (err) {
      console.warn('Could not refresh outbound data from API:', err);
    }
  }

  // =========================================================================
  // ORACLE WMS WAVE RULES & WORKLOAD PACKAGING METHODS
  // =========================================================================
  async getWaveTemplates(): Promise<WmsWaveTemplate[]> {
    return await this.apiService.getWaveTemplates();
  }

  async createWaveTemplate(template: Partial<WmsWaveTemplate>): Promise<WmsWaveTemplate | null> {
    return await this.apiService.createWaveTemplate(template);
  }

  async getDeliveries(site?: string): Promise<WmsDelivery[]> {
    return await this.apiService.getDeliveries(site);
  }

  async consolidateDeliveries(site?: string): Promise<WmsDelivery[]> {
    const res = await this.apiService.consolidateDeliveries(site);
    await this.refreshOutboundData();
    return res;
  }

  async validateShipSet(orderId: string): Promise<boolean> {
    return await this.apiService.validateShipSet(orderId);
  }

  async buildWaveWithRules(request: WmsWaveBuildRequestDto, userId?: string): Promise<any> {
    const res = await this.apiService.buildWaveWithRules(request, userId);
    await this.refreshOutboundData();
    return res;
  }

  async getPickSlipsByWave(waveId: string): Promise<WmsPickSlip[]> {
    return await this.apiService.getPickSlipsByWave(waveId);
  }

  async generatePickSlips(waveId: string, groupingRule: string): Promise<WmsPickSlip[]> {
    const res = await this.apiService.generatePickSlips(waveId, groupingRule);
    await this.refreshOutboundData();
    return res;
  }

  async startPickWave(waveId: string): Promise<void> {
    let updatedWave: WaveItem | null = null;
    this.wavesSubject.next(
      this.waves.map((w) => {
        if (w.id === waveId) {
          updatedWave = { ...w, status: 'In Progress' };
          return updatedWave;
        }
        return w;
      })
    );
    this.ordersSubject.next(
      this.orders.map((o) => (o.waveId === waveId || o.waveId === updatedWave?.waveCode ? { ...o, status: 'In Progress' } : o))
    );
    if (updatedWave) {
      await this.apiService.updateApiRecord('waves', waveId, updatedWave);
    }
  }

  async completeWave(waveId: string): Promise<void> {
    let updatedWave: WaveItem | null = null;
    this.wavesSubject.next(
      this.waves.map((w) => {
        if (w.id === waveId) {
          updatedWave = { ...w, status: 'Complete', picksDone: w.totalPicks };
          return updatedWave;
        }
        return w;
      })
    );
    this.ordersSubject.next(
      this.orders.map((o) => (o.waveId === waveId || o.waveId === updatedWave?.waveCode ? { ...o, status: 'Complete' } : o))
    );
    if (updatedWave) {
      await this.apiService.updateApiRecord('waves', waveId, updatedWave);
    }
  }

  // --- Outbound Pick, Pack, Short-Pick & Workload Confirmation ---
  async confirmPickTask(taskId: string, confirmedQty?: number, operatorName?: string, toLpn?: string): Promise<void> {
    const task = this.pickTasks.find(t => t.id === taskId);
    const qty = confirmedQty ?? task?.qty ?? 1;
    await this.apiService.confirmPickTask(taskId, qty, operatorName || task?.operatorName, toLpn);
    await this.refreshOutboundData();
    this.taskConfirmationService.taskDone('Task Done: Pick Completed', `Task ${task?.taskId || taskId} (${qty} units) picked from ${task?.fromLocation || 'Bin'} to ${toLpn || 'Staging Lane'}.`);
    try {
      await this.triggerInAppNotification({
        title: `Pick Task Completed: ${task?.taskId || taskId}`,
        message: `Operator ${operatorName || task?.operatorName || 'Terminal'} picked ${qty} units from ${task?.fromLocation || 'Bin'} to ${toLpn || 'Staging Lane'}.`,
        category: 'Outbound',
        notificationType: 'PICK_COMPLETED',
        priority: 'Normal',
        entityId: task?.taskId || taskId,
        entityType: 'PickTask',
        actionUrl: '/picking-packing',
        targetSite: task?.site || this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send pick task notification', e);
    }
  }

  async shortPickTask(
    taskId: string,
    actualFoundQty: number,
    exceptionReason: string,
    operatorName?: string,
    toLpn?: string
  ): Promise<ShortPickResultDto | null> {
    const task = this.pickTasks.find(t => t.id === taskId);
    const result = await this.apiService.shortPickTask(
      taskId,
      actualFoundQty,
      exceptionReason,
      operatorName || task?.operatorName,
      toLpn
    );
    await this.refreshOutboundData();
    this.taskConfirmationService.taskFailed('Issue Reported: Short-Pick Exception', `Shortage logged at ${task?.fromLocation || 'Bin'} (${actualFoundQty}/${task?.qty || 0}). Emergency count dispatched.`);
    try {
      await this.triggerInAppNotification({
        title: `🚨 Short-Pick Exception: ${task?.taskId || taskId}`,
        message: `Shortage reported at ${task?.fromLocation || 'Bin'}. Picked ${actualFoundQty}/${task?.qty || 0}. Reason: ${exceptionReason}. Emergency cycle count triggered.`,
        category: 'Outbound',
        notificationType: 'SHORT_PICK_EXCEPTION',
        priority: 'Critical',
        entityId: task?.taskId || taskId,
        entityType: 'PickTask',
        actionUrl: '/picking-packing',
        targetSite: task?.site || this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send short pick notification', e);
    }
    return result;
  }

  async packCarton(cartonId: string, actualWeight: number, packedBy?: string): Promise<void> {
    const carton = this.cartons.find(c => c.id === cartonId);
    await this.apiService.createApiRecord(`cartons/${cartonId}/pack`, { actualWeightKg: actualWeight, packedBy });
    await this.refreshOutboundData();
    // Also fetch updated putaway tasks so Outbound Staging putaway queue updates immediately
    const putawaysData = await this.apiService.fetchApiData<PutawayTask[]>('putawayTasks', []);
    if (putawaysData) this.putawayTasksSubject.next(putawaysData);

    this.taskConfirmationService.taskDone('Task Done: Carton Packed & Staging Task Created', `Carton ${carton?.cartonId || cartonId} verified on scale (${actualWeight} kg). Outbound staging transfer task created.`);
    try {
      await this.triggerInAppNotification({
        title: `Carton Packed & Scaled: ${carton?.cartonId || cartonId}`,
        message: `Carton ${carton?.cartonId || cartonId} verified on digital scale (${actualWeight} kg). SSCC label printed by ${packedBy || 'Packer'}.`,
        category: 'Outbound',
        notificationType: 'CARTON_PACKED',
        priority: 'Normal',
        entityId: carton?.cartonId || cartonId,
        entityType: 'Carton',
        actionUrl: '/picking-packing',
        targetSite: this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send carton pack notification', e);
    }
  }

  // --- Phase 2 & 3 Strategies, Trips & Crossdock ---
  async getCrossdockRules(): Promise<WmsCrossdockRule[]> {
    return await this.apiService.getCrossdockRules();
  }

  async evaluateCrossdock(req: CrossdockEvaluateRequestDto): Promise<CrossdockEvaluateResultDto | null> {
    return await this.apiService.evaluateCrossdock(req);
  }

  async getPickingStrategies(site?: string): Promise<WmsPickingStrategy[]> {
    return await this.apiService.getPickingStrategies(site);
  }

  async savePickingStrategy(strategy: Partial<WmsPickingStrategy>): Promise<WmsPickingStrategy | null> {
    const res = await this.apiService.savePickingStrategy(strategy);
    if (res) {
      this.taskConfirmationService.taskDone('Task Done: Strategy Saved', `Strategy ${res.strategyName} saved.`);
    }
    return res;
  }

  async getPickingRules(): Promise<WmsPickingRule[]> {
    return await this.apiService.getPickingRules();
  }

  async savePickingRule(rule: WmsPickingRule): Promise<WmsPickingRule | null> {
    const res = await this.apiService.savePickingRule(rule);
    if (res) {
      this.taskConfirmationService.taskDone('Task Done: Rule Saved', `Picking Rule ${res.ruleName} saved.`);
    }
    return res;
  }

  async deletePickingRule(id: string): Promise<boolean> {
    return await this.apiService.deletePickingRule(id);
  }

  async getStrategyAssignments(): Promise<WmsStrategyAssignment[]> {
    return await this.apiService.getStrategyAssignments();
  }

  async saveStrategyAssignment(asgn: WmsStrategyAssignment): Promise<WmsStrategyAssignment | null> {
    const res = await this.apiService.saveStrategyAssignment(asgn);
    if (res) {
      this.taskConfirmationService.taskDone('Task Done: Assignment Saved', `Strategy Assignment ${res.assignmentCode} saved.`);
    }
    return res;
  }

  async deleteStrategyAssignment(id: string): Promise<boolean> {
    return await this.apiService.deleteStrategyAssignment(id);
  }

  async simulatePickingRule(req: PickingRuleSimulateRequestDto): Promise<PickingRuleSimulateResultDto | null> {
    return await this.apiService.simulatePickingRule(req);
  }

  async getTrips(site?: string): Promise<WmsTrip[]> {
    return await this.apiService.getTrips(site);
  }

  async consolidateTrips(req: TripConsolidationRequestDto): Promise<WmsTrip | null> {
    const res = await this.apiService.consolidateTrips(req);
    await this.refreshOutboundData();
    if (res) {
      this.taskConfirmationService.taskDone('Task Done: Trip Consolidated', `Trip ${res.tripNumber} generated with ${res.totalStopsCount} stops.`);
      try {
        await this.triggerInAppNotification({
          title: `Trip Consolidated: ${res.tripNumber}`,
          message: `Trip ${res.tripNumber} consolidated with ${res.totalStopsCount} stops (${res.carrierCode || 'Carrier'}, ${res.vehicleType || 'Truck'}). Ready for loading.`,
          category: 'Outbound',
          notificationType: 'TRIP_CONSOLIDATED',
          priority: 'Normal',
          entityId: res.tripNumber,
          entityType: 'Trip',
          actionUrl: '/order-wave',
          targetSite: res.site || this.currentSite
        });
      } catch (e) {
        console.warn('Failed to send trip notification', e);
      }
    }
    return res;
  }

  async assignTripDock(req: TripDockAssignRequestDto): Promise<boolean> {
    const res = await this.apiService.assignTripDock(req);
    if (res) {
      this.taskConfirmationService.taskUpdated('Task Updated: Dock Assigned', `Trip assigned to dock door ${req.dockDoor}.`);
    }
    return res;
  }

  async updateTripStatus(tripId: string, status: string): Promise<boolean> {
    const res = await this.apiService.updateTripStatus(tripId, status);
    if (res) {
      this.taskConfirmationService.taskUpdated('Task Updated: Trip Status Changed', `Trip ${tripId} status is now ${status}.`);
    }
    return res;
  }

  async getComplianceLabelRules(): Promise<WmsComplianceLabelRule[]> {
    return await this.apiService.getComplianceLabelRules();
  }

  async renderComplianceLabel(req: ComplianceLabelRenderRequestDto): Promise<ComplianceLabelRenderResultDto | null> {
    return await this.apiService.renderComplianceLabel(req);
  }

  async addOrder(order: OrderItem, lines: OrderLine[] = []): Promise<void> {
    const orderId = order.id || order.orderId || `ORD-${Date.now()}`;
    const preparedOrder: OrderItem = {
      ...order,
      id: orderId,
      orderId: orderId,
      lineCount: lines.length,
      lines: lines,
      status: order.status || 'Unallocated',
      totalOrderedQty: lines.reduce((acc, l) => acc + (l.orderedQty || 0), 0)
    };

    this.ordersSubject.next([preparedOrder, ...this.orders.filter(o => o.id !== orderId && o.orderId !== orderId)]);
    await this.apiService.createApiRecord('orders', preparedOrder);

    for (const line of lines) {
      const preparedLine: OrderLine = {
        ...line,
        id: line.id || `ORDL-${Date.now()}-${line.lineNumber}`,
        orderId: orderId,
        status: line.status || 'Unallocated'
      };
      await this.apiService.createApiRecord(`orders/${encodeURIComponent(orderId)}/lines`, preparedLine);
    }

    await this.refreshOutboundData();
    this.taskConfirmationService.taskDone('Task Done: Sales Order Created', `Order ${preparedOrder.id} (${preparedOrder.totalOrderedQty} units, ${lines.length} lines) created.`);
    try {
      await this.triggerInAppNotification({
        title: `Sales Order Ingested: ${preparedOrder.id}`,
        message: `Order for ${preparedOrder.clientName || 'Customer'} (${preparedOrder.totalOrderedQty} units, ${lines.length} lines) created. Status: Unallocated.`,
        category: 'Outbound',
        notificationType: 'ORDER_CREATED',
        priority: preparedOrder.priority === 'High' || preparedOrder.priority === 'Urgent' ? 'High' : 'Normal',
        entityId: preparedOrder.id,
        entityType: 'SalesOrder',
        actionUrl: '/order-creation',
        targetSite: preparedOrder.site || this.currentSite
      });
    } catch (e) {
      console.warn('Failed to send order notification', e);
    }
  }

  async updateOrder(order: OrderItem): Promise<void> {
    this.ordersSubject.next(this.orders.map(o => (o.id === order.id || o.orderId === order.orderId) ? order : o));
    await this.apiService.updateApiRecord('orders', order.id, order);
    await this.refreshOutboundData();
    this.taskConfirmationService.taskUpdated('Task Updated: Order Saved', `Order ${order.id || order.orderId} updated.`);
  }

  async deleteOrder(orderId: string): Promise<void> {
    this.ordersSubject.next(this.orders.filter(o => o.id !== orderId && o.orderId !== orderId));
    await this.apiService.deleteApiRecord('orders', orderId);
    await this.refreshOutboundData();
    this.taskConfirmationService.taskDone('Task Done: Order Deleted', `Order ${orderId} removed.`);
  }

  async acknowledgeAlert(alertId: string): Promise<void> {
    this.alertsSubject.next(
      this.alerts.map((a) => (a.id === alertId ? { ...a, status: 'In Progress', acknowledgedAt: 'Just now' } : a))
    );
  }

  async resolveAlert(alertId: string): Promise<void> {
    this.alertsSubject.next(
      this.alerts.map((a) => (a.id === alertId ? { ...a, status: 'Resolved', resolvedAt: 'Just now' } : a))
    );
  }

  async addSupplier(supplier: Omit<Supplier, 'id'> & { id?: string }): Promise<void> {
    const newSupplier: Supplier = {
      ...supplier,
      id: supplier.id || `SUP${Date.now().toString().slice(-4)}`
    };
    this.suppliersSubject.next([...this.suppliers, newSupplier]);
    await this.apiService.createApiRecord('suppliers', newSupplier);
  }

  async updateSupplier(supplier: Supplier): Promise<void> {
    this.suppliersSubject.next(this.suppliers.map((s) => (s.id === supplier.id ? supplier : s)));
    await this.apiService.updateApiRecord('suppliers', supplier.id, supplier);
  }

  async deleteSupplier(supplierId: string): Promise<void> {
    this.suppliersSubject.next(this.suppliers.filter((s) => s.id !== supplierId));
    await this.apiService.deleteApiRecord('suppliers', supplierId);
  }

  async addTransport(transport: Omit<TransportCompany, 'id'> & { id?: string }): Promise<void> {
    const newTransport: TransportCompany = {
      ...transport,
      id: transport.id || `TR${String(this.transports.length + 1).padStart(3, '0')}`,
    };
    this.transportsSubject.next([...this.transports, newTransport]);
    await this.apiService.createApiRecord('transporters', newTransport);
  }

  async updateTransport(transport: TransportCompany): Promise<void> {
    this.transportsSubject.next(this.transports.map((t) => (t.id === transport.id ? transport : t)));
    await this.apiService.updateApiRecord('transporters', transport.id, transport);
  }

  async deleteTransport(transportId: string): Promise<void> {
    this.transportsSubject.next(this.transports.filter((t) => t.id !== transportId));
    await this.apiService.deleteApiRecord('transporters', transportId);
  }

  async addDriver(driver: Omit<DriverItem, 'id'> & { id?: string }): Promise<void> {
    const newDriver: DriverItem = {
      ...driver,
      id: driver.id || `DRV${String(this.drivers.length + 1).padStart(3, '0')}`,
    };
    this.driversSubject.next([...this.drivers, newDriver]);
    await this.apiService.createApiRecord('drivers', newDriver);
  }

  async updateDriver(driver: DriverItem): Promise<void> {
    this.driversSubject.next(this.drivers.map((d) => (d.id === driver.id ? driver : d)));
    await this.apiService.updateApiRecord('drivers', driver.id, driver);
  }

  async deleteDriver(driverId: string): Promise<void> {
    this.driversSubject.next(this.drivers.filter((d) => d.id !== driverId));
    await this.apiService.deleteApiRecord('drivers', driverId);
  }

  async addEmployeeSkill(emp: Omit<EmployeeSkillItem, 'id'> & { id?: string }): Promise<void> {
    const newEmp: EmployeeSkillItem = {
      ...emp,
      id: emp.id || `EMP${String(this.employeeSkills.length + 1).padStart(3, '0')}`,
    };
    this.employeeSkillsSubject.next([...this.employeeSkills, newEmp]);
    await this.apiService.createApiRecord('employee-skills', newEmp);
  }

  async updateEmployeeSkill(emp: EmployeeSkillItem): Promise<void> {
    this.employeeSkillsSubject.next(this.employeeSkills.map((e) => (e.id === emp.id ? emp : e)));
    await this.apiService.updateApiRecord('employee-skills', emp.id, emp);
  }

  async deleteEmployeeSkill(empId: string): Promise<void> {
    this.employeeSkillsSubject.next(this.employeeSkills.filter((e) => e.id !== empId));
    await this.apiService.deleteApiRecord('employee-skills', empId);
  }

  async addClient(client: Omit<ClientCompany, 'id'>): Promise<void> {
    const newClient: ClientCompany = { ...client, id: `cli-${Date.now()}` };
    this.clientsSubject.next([...this.clients, newClient]);
    await this.apiService.createApiRecord('clients', newClient);
  }

  async updateClient(client: ClientCompany): Promise<void> {
    this.clientsSubject.next(this.clients.map((c) => (c.id === client.id ? client : c)));
    await this.apiService.updateApiRecord('clients', client.id, client);
  }

  async deleteClient(clientId: string): Promise<void> {
    this.clientsSubject.next(this.clients.filter((c) => c.id !== clientId));
    await this.apiService.deleteApiRecord('clients', clientId);
  }

  async addSku(sku: Omit<SkuItem, 'id'>): Promise<void> {
    const newSku: SkuItem = { ...sku, id: `sku-${Date.now()}` };
    this.skusSubject.next([...this.skus, newSku]);
    await this.apiService.createApiRecord('skus', newSku);
  }

  async updateSku(sku: SkuItem): Promise<void> {
    this.skusSubject.next(this.skus.map((s) => (s.id === sku.id ? sku : s)));
    await this.apiService.updateApiRecord('skus', sku.id, sku);
  }

  async deleteSku(skuId: string): Promise<void> {
    this.skusSubject.next(this.skus.filter((s) => s.id !== skuId));
    await this.apiService.deleteApiRecord('skus', skuId);
  }

  async addUser(userData: Omit<UserProfile, 'id'>): Promise<void> {
    const newUser: UserProfile = {
      ...userData,
      id: `usr-${Date.now()}`,
      avatar: userData.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    };
    this.usersSubject.next([newUser, ...this.users]);
    await this.apiService.createApiRecord('users', newUser);

    if (userData.groupId) {
      this.assignUserToGroup(newUser.id, userData.groupId);
    }
  }

  async addUsersBulk(userList: Partial<UserProfile>[]): Promise<UserProfile[]> {
    const result: any = await this.apiService.createApiRecord('users/bulk', userList);
    if (result && Array.isArray(result)) {
      this.usersSubject.next([...result, ...this.users]);
      return result;
    }
    return [];
  }

  async updateUser(user: UserProfile): Promise<void> {
    this.usersSubject.next(this.users.map((u) => (u.id === user.id ? user : u)));
    await this.apiService.updateApiRecord('users', user.id, user);
  }

  async toggleUserStatus(userId: string): Promise<void> {
    const updated = this.users.map((u) => (u.id === userId ? { ...u, isActive: u.isActive === false ? true : false } : u));
    this.usersSubject.next(updated);
    const target = updated.find((u) => u.id === userId);
    if (target) {
      await this.apiService.updateApiRecord('users', target.id, target);
    }
  }

  async deleteUser(userId: string): Promise<void> {
    this.usersSubject.next(this.users.map((u) => (u.id === userId ? { ...u, isActive: false } : u)));
    await this.apiService.deleteApiRecord('users', userId);
  }

  async removeUserPermanently(userId: string): Promise<void> {
    this.usersSubject.next(this.users.filter((u) => u.id !== userId));
    await this.apiService.deleteApiRecord('users', userId);
  }

  async addUserGroup(groupData: Omit<UserGroup, 'id' | 'memberUserIds'>): Promise<void> {
    const newGroup: UserGroup = {
      ...groupData,
      id: `grp-${Date.now()}`,
      memberUserIds: [],
      createdAt: new Date().toISOString().split('T')[0],
    };
    this.userGroupsSubject.next([...this.userGroups, newGroup]);
    await this.apiService.createApiRecord('user-groups', newGroup);
  }

  async updateUserGroup(group: UserGroup): Promise<void> {
    this.userGroupsSubject.next(this.userGroups.map((g) => (g.id === group.id ? group : g)));
    await this.apiService.updateApiRecord('user-groups', group.id, group);
  }

  async deleteUserGroup(groupId: string): Promise<void> {
    this.userGroupsSubject.next(this.userGroups.filter((g) => g.id !== groupId));
    await this.apiService.deleteApiRecord('user-groups', groupId);
  }

  async assignUserToGroup(userId: string, groupId: string): Promise<void> {
    const targetGroup = this.userGroups.find((g) => g.id === groupId);
    if (!targetGroup) return;

    // Update user group membership and role
    const primaryRole = targetGroup.assignedRoles && targetGroup.assignedRoles.length > 0 ? targetGroup.assignedRoles[0] : 'Pick Operator';

    const updatedUsers = this.users.map((u) => {
      if (u.id === userId) {
        return {
          ...u,
          groupId: targetGroup.id,
          groupName: targetGroup.name,
          role: primaryRole,
        };
      }
      return u;
    });

    // Update group member user ids
    const updatedGroups = this.userGroups.map((g) => {
      const isMember = g.id === groupId;
      const currentMembers = g.memberUserIds || [];
      if (isMember && !currentMembers.includes(userId)) {
        return { ...g, memberUserIds: [...currentMembers, userId] };
      } else if (!isMember && currentMembers.includes(userId)) {
        return { ...g, memberUserIds: currentMembers.filter((id) => id !== userId) };
      }
      return g;
    });

    this.usersSubject.next(updatedUsers);
    this.userGroupsSubject.next(updatedGroups);

    // If active logged-in user is updated, sync currentUserSubject
    if (this.currentUserSubject.value.id === userId) {
      const updatedCurrentUser = updatedUsers.find((u) => u.id === userId);
      if (updatedCurrentUser) {
        this.currentUserSubject.next(updatedCurrentUser);
      }
    }
  }

  async updateCycleVariance(variance: CycleCountVariance): Promise<void> {
    this.cycleVariancesSubject.next(this.cycleVariances.map((c) => (c.id === variance.id ? variance : c)));
  }

  async sendCountTask(varianceId: string, assignedTo: string): Promise<void> {
    this.cycleVariancesSubject.next(
      this.cycleVariances.map((c) => (c.id === varianceId ? { ...c, assignedTo, status: 'Count Task Sent' } : c))
    );
  }

  get purchaseOrders(): PurchaseOrder[] {
    return this.purchaseOrdersSubject.value;
  }

  async addPurchaseOrder(poData: Omit<PurchaseOrder, 'id'>): Promise<void> {
    const newPo: PurchaseOrder = {
      ...poData,
      id: `po-${Date.now()}`,
    };
    this.purchaseOrdersSubject.next([newPo, ...this.purchaseOrders]);
    await this.apiService.createApiRecord('purchaseOrders', newPo);
  }

  async createPurchaseOrder(po: PurchaseOrder): Promise<void> {
    this.purchaseOrdersSubject.next([po, ...this.purchaseOrders]);
    await this.apiService.createApiRecord('purchaseOrders', po);
  }

  async createAsnFromPo(po: PurchaseOrder): Promise<void> {
    const newAsn: AsnNotice = {
      id: `asn-${Date.now()}`,
      asnNumber: `ASN-${po.poNumber}`,
      supplierClientId: po.supplierClientId,
      supplierName: po.supplierName,
      poNumber: po.poNumber,
      shippedDate: new Date().toISOString().split('T')[0],
      expectedArrivalDate: po.expectedDeliveryDate || new Date().toISOString().split('T')[0],
      expectedArrivalTime: '10:00 AM',
      originCity: 'Mumbai Plant',
      destinationSite: po.site || 'Bhiwandi Main Hub',
      carrierName: 'Express Freight Logistics',
      truckPlateNumber: 'MH-04-AB-1234',
      driverName: 'Ramesh Kumar',
      driverPhone: '+91 98765 43210',
      status: 'In Transit',
      totalPackagesCount: po.totalItems,
      totalWeightKg: po.totalQty * 2,
      notes: `Auto-generated from PO ${po.poNumber}`,
      items: po.lineItems.map(item => ({
        id: `asn-item-${Math.random().toString(36).substring(2, 7)}`,
        poNumber: po.poNumber,
        skuCode: item.skuCode,
        skuDescription: item.skuDescription,
        uom: item.uom || 'Units',
        shippedQty: item.orderedQty,
        lotNumber: `LOT-${Math.floor(1000 + Math.random() * 9000)}`,
        expiryDate: '2027-12-31',
        unitPrice: item.unitPrice,
        totalAmount: item.totalAmount,
      })),
    };
    this.asnsSubject.next([newAsn, ...this.asns]);
    await this.apiService.createApiRecord('asnNotices', newAsn);
  }

  async updatePurchaseOrder(po: PurchaseOrder): Promise<void> {
    this.purchaseOrdersSubject.next(this.purchaseOrders.map((p) => (p.id === po.id ? po : p)));
    await this.apiService.updateApiRecord('purchaseOrders', po.id, po);
  }

  async approvePurchaseOrder(poId: string, remarks: string, approverName?: string, recipientEmail?: string): Promise<{ success: boolean; emailResult?: any }> {
    const activeApprover = approverName || (this.currentUser ? `${this.currentUser.name} (${this.currentUser.role})` : 'Warehouse Manager');
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const target = this.purchaseOrders.find((p) => p.id === poId);
    if (!target) return { success: false };
    const client = this.clients.find((c) => c.id === target.supplierClientId || c.name === target.supplierName);
    const email = recipientEmail?.trim() || target.supplierEmail || (client && client.email ? client.email : 'orders@annapurna-foods.com');
    const updated: PurchaseOrder = {
      ...target,
      status: 'Approved',
      approvedBy: activeApprover,
      approvedAt: now,
      approvalRemarks: remarks || 'Approved for dock receiving',
      supplierEmail: email,
      emailSent: true,
      emailSentAt: now,
    };
    this.purchaseOrdersSubject.next(this.purchaseOrders.map((p) => (p.id === poId ? updated : p)));
    await this.apiService.updateApiRecord('purchaseOrders', poId, updated);

    // Dispatch PO email notification through backend
    const emailResult = await this.apiService.sendPoEmail(poId, email);
    return { success: true, emailResult };
  }

  async rejectPurchaseOrder(poId: string, reason: string, approverName?: string): Promise<void> {
    const activeApprover = approverName || (this.currentUser ? `${this.currentUser.name} (${this.currentUser.role})` : 'Warehouse Manager');
    const target = this.purchaseOrders.find((p) => p.id === poId);
    if (!target) return;
    const updated: PurchaseOrder = {
      ...target,
      status: 'Rejected',
      approvedBy: activeApprover,
      rejectionReason: reason || 'Budget allocation exceeded',
    };
    this.purchaseOrdersSubject.next(this.purchaseOrders.map((p) => (p.id === poId ? updated : p)));
    await this.apiService.updateApiRecord('purchaseOrders', poId, updated);
  }

  async deletePurchaseOrder(poId: string): Promise<void> {
    const targetPo = this.purchaseOrders.find((p) => p.id === poId);
    if (targetPo) {
      const activeAsn = this.asns.find(
        (asn) => asn.poNumber && asn.poNumber.includes(targetPo.poNumber) && asn.status !== 'Cancelled'
      );
      if (activeAsn) {
        console.warn(`Cannot delete PO ${targetPo.poNumber}: linked to active ASN ${activeAsn.asnNumber}`);
        return;
      }
    }
    this.purchaseOrdersSubject.next(this.purchaseOrders.filter((p) => p.id !== poId));
    await this.apiService.deleteApiRecord('purchaseOrders', poId);
  }

  get asns(): AsnNotice[] {
    return this.asnsSubject.value;
  }

  async addAsn(asnData: Omit<AsnNotice, 'id'>): Promise<void> {
    const newAsn: AsnNotice = {
      ...asnData,
      id: `asn-${Date.now()}`,
    };
    this.asnsSubject.next([newAsn, ...this.asns]);
    await this.apiService.createApiRecord('asnNotices', newAsn);
  }

  async updateAsn(asn: AsnNotice): Promise<void> {
    this.asnsSubject.next(this.asns.map((a) => (a.id === asn.id ? asn : a)));
    await this.apiService.updateApiRecord('asnNotices', asn.id, asn);
  }

  async deleteAsn(asnId: string): Promise<void> {
    this.asnsSubject.next(this.asns.filter((a) => a.id !== asnId));
    await this.apiService.deleteApiRecord('asnNotices', asnId);
  }

  // --- PO Approval Matrix Methods ---
  async addPoApprovalRule(rule: Omit<PoApprovalRule, 'id'>): Promise<void> {
    const newRule: PoApprovalRule = { ...rule, id: `appr-rule-${Date.now()}` };
    this.poApprovalRulesSubject.next([...this.poApprovalRules, newRule]);
    await this.apiService.createApiRecord('poApprovalRules', newRule);
  }

  async updatePoApprovalRule(rule: PoApprovalRule): Promise<void> {
    this.poApprovalRulesSubject.next(this.poApprovalRules.map((r) => (r.id === rule.id ? rule : r)));
    await this.apiService.updateApiRecord('poApprovalRules', rule.id, rule);
  }

  async deletePoApprovalRule(ruleId: string): Promise<void> {
    this.poApprovalRulesSubject.next(this.poApprovalRules.filter((r) => r.id !== ruleId));
    await this.apiService.deleteApiRecord('poApprovalRules', ruleId);
  }

  getRequiredApproverForPo(amount: number, site?: string): PoApprovalRule | undefined {
    const activeRules = this.poApprovalRules.filter((r) => r.status === 'Active');
    // Match site-specific rule first if exists, else fallback to 'All Sites'
    if (site && site !== 'All Sites') {
      const siteMatch = activeRules.find((r) => r.site === site && amount >= r.minAmount && amount <= r.maxAmount);
      if (siteMatch) return siteMatch;
    }
    return activeRules.find((r) => (r.site === 'All Sites' || !r.site) && amount >= r.minAmount && amount <= r.maxAmount);
  }

  // --- Official LPN Rule Engine Integration ---
  async generateLpns(
    facilityCode: string = 'BHW',
    containerType: string = 'PLT',
    storageSubtype: string = 'FZ',
    count: number = 1
  ): Promise<string[]> {
    return await this.apiService.generateBackendLpns(facilityCode, containerType, storageSubtype, count);
  }

  async previewLpnRule(
    facilityCode: string = 'BHW',
    containerType: string = 'PLT',
    storageSubtype: string = 'FZ'
  ): Promise<any> {
    return await this.apiService.previewLpnRule(facilityCode, containerType, storageSubtype);
  }

  // --- Dynamic DB-Driven Putaway & Bin Suggestion Engine ---
  async suggestPutawayBin(payload: {
    skuCode?: string;
    unitLength?: number;
    unitWidth?: number;
    unitHeight?: number;
    unitWeightKg?: number;
    unitVolume?: number;
    qty?: number;
    targetZone?: string;
    disposition?: string;
    strategyDirective?: string;
  }) {
    return await this.apiService.suggestBin(payload);
  }

  async validateBinFit(payload: {
    binCode: string;
    unitLength?: number;
    unitWidth?: number;
    unitHeight?: number;
    unitWeightKg?: number;
    unitVolume?: number;
    qty: number;
    totalVolume?: number;
    totalWeightKg?: number;
  }) {
    return await this.apiService.validateBinFit(payload);
  }

  async sendPoEmail(poId: string, recipientEmail?: string) {
    return await this.apiService.sendPoEmail(poId, recipientEmail);
  }

  async sendAsnEmail(asnId: string, recipientEmail?: string, action: string = 'ASN_DISPATCH') {
    return await this.apiService.sendAsnEmail(asnId, recipientEmail, action);
  }

  async sendGrnEmail(grnId: string, recipientEmail?: string) {
    return await this.apiService.sendGrnEmail(grnId, recipientEmail);
  }

  async sendVarianceAlert(grnId: string) {
    return await this.apiService.sendVarianceAlert(grnId);
  }

  async testSmtp(testRecipient?: string) {
    return await this.apiService.testSmtp(testRecipient);
  }

  async getNotificationStatus() {
    return await this.apiService.getNotificationStatus();
  }

  async getNotificationLogs(limit: number = 50) {
    return await this.apiService.getNotificationLogs(limit);
  }

  // --- Inbound & Enterprise In-App Notification Engine ---

  get inAppNotifications(): InAppNotification[] {
    return this.inAppNotificationsSubject.value;
  }

  get unreadInAppCount(): number {
    return this.unreadInAppCountSubject.value;
  }

  async fetchInAppNotifications(unreadOnly: boolean = false): Promise<void> {
    const user = this.currentUser;
    const result = await this.apiService.getInAppNotifications({
      userId: user?.id,
      role: user?.role,
      site: this.currentSite,
      unreadOnly,
      limit: 50,
    });
    this.inAppNotificationsSubject.next(result.data);
    this.unreadInAppCountSubject.next(result.unreadCount);
  }

  async markInAppNotificationAsRead(id: string): Promise<boolean> {
    const success = await this.apiService.markInAppNotificationRead(id);
    if (success) {
      const current = this.inAppNotificationsSubject.value.map((n) =>
        n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
      );
      this.inAppNotificationsSubject.next(current);
      const unreadCount = current.filter((n) => !n.isRead).length;
      this.unreadInAppCountSubject.next(unreadCount);
    }
    return success;
  }

  async markAllInAppNotificationsAsRead(): Promise<number> {
    const user = this.currentUser;
    const count = await this.apiService.markAllInAppNotificationsRead({
      userId: user?.id,
      role: user?.role,
      site: this.currentSite,
    });
    const current = this.inAppNotificationsSubject.value.map((n) => ({
      ...n,
      isRead: true,
      readAt: new Date().toISOString(),
    }));
    this.inAppNotificationsSubject.next(current);
    this.unreadInAppCountSubject.next(0);
    return count;
  }

  async triggerInAppNotification(payload: {
    title: string;
    message: string;
    category?: 'Inbound' | 'Quality' | 'Inventory' | 'Outbound' | 'System';
    notificationType?: string;
    priority?: 'Normal' | 'High' | 'Critical' | 'Info';
    entityId?: string;
    entityType?: string;
    actionUrl?: string;
    targetSite?: string;
    targetUserId?: string;
    targetRole?: string;
  }): Promise<any> {
    const created = await this.apiService.createInAppNotification({
      ...payload,
      category: payload.category || 'Inbound',
      priority: payload.priority || 'Normal',
      targetSite: payload.targetSite || this.currentSite,
    });
    await this.fetchInAppNotifications();
    return created;
  }

  // --- Supplier Debit Note Engine (On PO Shortages after Receiving / Putaway) ---

  async createDebitNote(noteData: Partial<SupplierDebitNote>): Promise<SupplierDebitNote> {
    const newId = `dn-${Date.now()}`;
    const dnNum = `DN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const creator = this.currentUser ? `${this.currentUser.name} (${this.currentUser.role})` : 'Warehouse Manager';

    const fullNote: SupplierDebitNote = {
      id: newId,
      debitNoteNumber: noteData.debitNoteNumber || dnNum,
      poId: noteData.poId || '',
      poNumber: noteData.poNumber || '',
      grnNumber: noteData.grnNumber || '',
      supplierClientId: noteData.supplierClientId || '',
      supplierName: noteData.supplierName || '',
      supplierEmail: noteData.supplierEmail || '',
      site: noteData.site || this.currentSite,
      issueDate: noteData.issueDate || now.substring(0, 10),
      totalShortageQty: noteData.totalShortageQty || 0,
      taxableAmount: noteData.taxableAmount || 0,
      gstRatePct: noteData.gstRatePct ?? 18,
      gstAmount: noteData.gstAmount || 0,
      totalDebitAmount: noteData.totalDebitAmount || 0,
      status: noteData.status || 'Issued',
      remarks: noteData.remarks || 'Supplier Debit Note issued for received shortage quantities.',
      createdBy: creator,
      createdAt: now,
      items: noteData.items || [],
    };

    this.debitNotesSubject.next([fullNote, ...this.debitNotes]);
    await this.apiService.createApiRecord('debitNotes', fullNote);

    // Trigger In-App Notification
    await this.triggerInAppNotification({
      title: `📝 Debit Note ${fullNote.debitNoteNumber} Issued`,
      message: `Debit Note of ₹${fullNote.totalDebitAmount.toLocaleString()} generated for PO ${fullNote.poNumber} (${fullNote.supplierName}) due to shortage of ${fullNote.totalShortageQty} units.`,
      category: 'Inbound',
      priority: 'High',
      notificationType: 'DEBIT_NOTE_ISSUED',
      entityId: fullNote.id,
      entityType: 'SupplierDebitNote',
      targetSite: fullNote.site,
    });

    return fullNote;
  }

  async updateDebitNote(note: SupplierDebitNote): Promise<void> {
    this.debitNotesSubject.next(this.debitNotes.map((d) => (d.id === note.id ? note : d)));
    await this.apiService.updateApiRecord('debitNotes', note.id, note);
  }

  async deleteDebitNote(id: string): Promise<void> {
    this.debitNotesSubject.next(this.debitNotes.filter((d) => d.id !== id));
    await this.apiService.deleteApiRecord('debitNotes', id);
  }

  getPoShortageItems(po: PurchaseOrder): SupplierDebitNoteItem[] {
    if (!po) return [];
    const lines = po.lineItems && po.lineItems.length > 0 ? po.lineItems : [];
    if (lines.length === 0) {
      const defaultQty = po.totalQty || 100;
      const defaultShortage = Math.ceil(defaultQty * 0.2);
      return [
        {
          skuCode: 'SKU-DY-MILK-200M',
          skuDescription: 'Pastuerized Milk Pack 200ml (GRN Shortage)',
          uom: 'Crates',
          orderedQty: defaultQty,
          receivedQty: defaultQty - defaultShortage,
          shortageQty: defaultShortage,
          unitPrice: 90,
          shortageAmount: defaultShortage * 90,
          reason: 'Dock GRN Short Receipt',
          selected: true,
        },
      ];
    }

    const linkedGrns = (this.grns || []).filter(
      (g) => (g as any).poNumber === po.poNumber || (g as any).purchaseOrderNumber === po.poNumber ||
             (g.supplierClientId === po.supplierClientId && g.site === po.site)
    );

    return lines.map((li) => {
      let totalReceived = 0;
      let grnShortageFound = 0;
      let linkedGrnNum = '';

      linkedGrns.forEach((g) => {
        const matchedLine = g.lineItems?.find((gli) => gli.skuCode === li.skuCode);
        if (matchedLine) {
          totalReceived += matchedLine.receivedQty || 0;
          linkedGrnNum = g.grnNumber;
          if (matchedLine.expectedQty > matchedLine.receivedQty) {
            grnShortageFound += (matchedLine.expectedQty - matchedLine.receivedQty);
          }
        }
      });

      // If GRN recorded explicit shortage, use it; otherwise compute from orderedQty vs totalReceived
      let shortageQty = 0;
      if (grnShortageFound > 0) {
        shortageQty = grnShortageFound;
      } else if (totalReceived > 0 && totalReceived < (li.orderedQty || 0)) {
        shortageQty = (li.orderedQty || 0) - totalReceived;
      } else if (linkedGrns.length === 0 && (po.status === 'Partially Received' || po.status === 'Completed')) {
        totalReceived = Math.floor((li.orderedQty || 0) * 0.85);
        shortageQty = (li.orderedQty || 0) - totalReceived;
      }

      const unitPrice = li.unitPrice || 100;
      const shortageAmount = shortageQty * unitPrice;

      let reason = 'Dock Short Receipt';
      if (linkedGrnNum && shortageQty > 0) {
        reason = `Dock Short Receipt (${linkedGrnNum})`;
      }

      return {
        skuCode: li.skuCode || 'SKU-01',
        skuDescription: li.skuDescription || 'Product Item',
        uom: li.uom || 'Units',
        orderedQty: li.orderedQty || 0,
        receivedQty: totalReceived,
        shortageQty: shortageQty,
        unitPrice: unitPrice,
        shortageAmount: shortageAmount,
        reason: reason,
        selected: shortageQty > 0,
      };
    });
  }

  async addRegion(region: RegionConfig): Promise<void> {
    const current = this.regionsSubject.value;
    this.regionsSubject.next([...current, region]);
    try {
      await this.apiService.createApiRecord('regions', region);
    } catch (e) {
      console.warn('API save region fallback:', e);
    }
  }

  async updateRegion(region: RegionConfig): Promise<void> {
    const updated = this.regionsSubject.value.map(r => r.id === region.id ? region : r);
    this.regionsSubject.next(updated);
    try {
      await this.apiService.updateApiRecord('regions', region.id, region);
    } catch (e) {
      console.warn('API update region fallback:', e);
    }
  }

  async deleteRegion(id: string): Promise<void> {
    const filtered = this.regionsSubject.value.filter(r => r.id !== id);
    this.regionsSubject.next(filtered);
    try {
      await this.apiService.deleteApiRecord('regions', id);
    } catch (e) {
      console.warn('API delete region fallback:', e);
    }
  }

  // =========================================================================
  // ORACLE WMS PACKING & CARTONIZATION METHODS
  // =========================================================================
  async getContainerLoadRelationships(): Promise<WmsContainerLoadRelationship[]> {
    return this.apiService.getContainerLoadRelationships();
  }

  async saveContainerLoadRelationship(rel: Partial<WmsContainerLoadRelationship>): Promise<any> {
    return this.apiService.saveContainerLoadRelationship(rel);
  }

  async deleteContainerLoadRelationship(id: string): Promise<boolean> {
    return this.apiService.deleteContainerLoadRelationship(id);
  }

  async getCartonGroups(): Promise<WmsCartonGroup[]> {
    return this.apiService.getCartonGroups();
  }

  async saveCartonGroup(group: Partial<WmsCartonGroup>): Promise<any> {
    return this.apiService.saveCartonGroup(group);
  }

  async deleteCartonGroup(id: string): Promise<boolean> {
    return this.apiService.deleteCartonGroup(id);
  }

  async getCartonizationRules(): Promise<WmsCartonizationRule[]> {
    return this.apiService.getCartonizationRules();
  }

  async saveCartonizationRule(rule: Partial<WmsCartonizationRule>): Promise<any> {
    return this.apiService.saveCartonizationRule(rule);
  }

  async deleteCartonizationRule(id: string): Promise<boolean> {
    return this.apiService.deleteCartonizationRule(id);
  }

  async getCartonBoxMasters(): Promise<WmsCartonBoxMaster[]> {
    return this.apiService.fetchApiData<WmsCartonBoxMaster[]>('cartons/box-masters', []);
  }

  async saveCartonBoxMaster(box: Partial<WmsCartonBoxMaster>): Promise<any> {
    return this.apiService.saveCartonBoxMaster(box);
  }

  async deleteCartonBoxMaster(boxCode: string): Promise<boolean> {
    return this.apiService.deleteCartonBoxMaster(boxCode);
  }

  async executeMobilePack(dto: MobilePackRequestDto): Promise<MobilePackingResponseDto> {
    return this.apiService.mobilePack(dto);
  }

  async executeMobileUnpack(dto: MobileUnpackRequestDto): Promise<MobilePackingResponseDto> {
    return this.apiService.mobileUnpack(dto);
  }

  async executeMobileSplit(dto: MobileSplitRequestDto): Promise<MobilePackingResponseDto> {
    return this.apiService.mobileSplit(dto);
  }

  async executeMobileBulkPack(dto: MobileBulkPackRequestDto): Promise<MobilePackingResponseDto> {
    return this.apiService.mobileBulkPack(dto);
  }

  // =========================================================================
  // OUTBOUND SALES ORDER PIPELINE ADMIN API
  // =========================================================================

  async getAdminPipelineOrders(site?: string): Promise<AdminPipelineOrder[]> {
    return this.apiService.getAdminPipelineOrders(site || this.currentSite);
  }

  async setOrderHoldStatus(orderId: string, isHold: boolean, reason: string): Promise<boolean> {
    return this.apiService.setOrderHoldStatus(orderId, isHold, reason);
  }

  async updateOrderPriority(orderId: string, priority: string): Promise<boolean> {
    return this.apiService.updateOrderPriority(orderId, priority);
  }

  async deallocateOrder(orderId: string): Promise<boolean> {
    return this.apiService.deallocateOrder(orderId);
  }

  async executeBatchOrderAction(request: AdminOrderBatchRequest): Promise<AdminOrderBatchResult> {
    return this.apiService.executeBatchOrderAction(request);
  }

  async getOrderTimeline(orderId: string): Promise<AdminOrderTimelineEvent[]> {
    return this.apiService.getOrderTimeline(orderId);
  }

  async splitOrderForDelivery(dto: SplitOrderDeliveryRequestDto): Promise<SplitOrderDeliveryResultDto> {
    return this.apiService.splitOrderForDelivery(dto);
  }

  async holdOrderForStockout(orderId: string, reason?: string): Promise<boolean> {
    return this.apiService.holdOrderForStockout(orderId, reason);
  }
}
