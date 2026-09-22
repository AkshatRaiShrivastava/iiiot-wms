import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ApiService } from './api.service';
import type {
  UserRole,
  SiteName,
  UserProfile,
  UserSettings,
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
} from '../models/wms.types';
import {
  INITIAL_PURCHASE_ORDERS,
  INITIAL_ASNS,
  INITIAL_CLIENTS,
  INITIAL_SKUS,
  INITIAL_FUAS,
  INITIAL_GRNS,
  INITIAL_PUTAWAY_TASKS,
  INITIAL_DISPATCHES,
  INITIAL_CALENDAR_TASKS,
  INITIAL_WAVES,
  INITIAL_ORDERS,
  INITIAL_PICK_TASKS,
  INITIAL_CARTONS,
  INITIAL_CYCLE_VARIANCES,
  INITIAL_SENSORS,
  INITIAL_RFID_EVENTS,
  INITIAL_CAMERAS,
  INITIAL_ANPR_LOGS,
  INITIAL_ALERTS,
  INITIAL_PREDICTIVE_INSIGHTS,
  INITIAL_LOCATIONS,
  INITIAL_EQUIPMENTS,
  INITIAL_TRANSPORTS,
  INITIAL_DRIVERS,
  INITIAL_REGIONS,
  INITIAL_RECEPTION_DOCS,
  INITIAL_CARGO_TYPES,
  INITIAL_INTEGRATIONS,
  INITIAL_USERS,
  INITIAL_USER_GROUPS,
  ROLE_PERMISSIONS_CONFIG,
} from '../mock-data/seed-data';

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
  private clientsSubject = new BehaviorSubject<ClientCompany[]>(INITIAL_CLIENTS);
  public clients$: Observable<ClientCompany[]> = this.clientsSubject.asObservable();

  private skusSubject = new BehaviorSubject<SkuItem[]>(INITIAL_SKUS);
  public skus$: Observable<SkuItem[]> = this.skusSubject.asObservable();

  private fuasSubject = new BehaviorSubject<FuaItem[]>(INITIAL_FUAS);
  public fuas$: Observable<FuaItem[]> = this.fuasSubject.asObservable();

  private grnsSubject = new BehaviorSubject<GrnItem[]>(INITIAL_GRNS);
  public grns$: Observable<GrnItem[]> = this.grnsSubject.asObservable();

  private putawayTasksSubject = new BehaviorSubject<PutawayTask[]>(INITIAL_PUTAWAY_TASKS);
  public putawayTasks$: Observable<PutawayTask[]> = this.putawayTasksSubject.asObservable();

  private dispatchesSubject = new BehaviorSubject<DispatchItem[]>(INITIAL_DISPATCHES);
  public dispatches$: Observable<DispatchItem[]> = this.dispatchesSubject.asObservable();

  private asnsSubject = new BehaviorSubject<AsnNotice[]>(INITIAL_ASNS);
  public asns$: Observable<AsnNotice[]> = this.asnsSubject.asObservable();

  private calendarTasksSubject = new BehaviorSubject<CalendarTask[]>(INITIAL_CALENDAR_TASKS);
  public calendarTasks$: Observable<CalendarTask[]> = this.calendarTasksSubject.asObservable();

  private wavesSubject = new BehaviorSubject<WaveItem[]>(INITIAL_WAVES);
  public waves$: Observable<WaveItem[]> = this.wavesSubject.asObservable();

  private ordersSubject = new BehaviorSubject<OrderItem[]>(INITIAL_ORDERS);
  public orders$: Observable<OrderItem[]> = this.ordersSubject.asObservable();

  private pickTasksSubject = new BehaviorSubject<PickTask[]>(INITIAL_PICK_TASKS);
  public pickTasks$: Observable<PickTask[]> = this.pickTasksSubject.asObservable();

  private cartonsSubject = new BehaviorSubject<CartonItem[]>(INITIAL_CARTONS);
  public cartons$: Observable<CartonItem[]> = this.cartonsSubject.asObservable();

  private cycleVariancesSubject = new BehaviorSubject<CycleCountVariance[]>(INITIAL_CYCLE_VARIANCES);
  public cycleVariances$: Observable<CycleCountVariance[]> = this.cycleVariancesSubject.asObservable();

  private locationsSubject = new BehaviorSubject<LocationNode[]>(INITIAL_LOCATIONS);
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

  private sensorsSubject = new BehaviorSubject<SensorItem[]>(INITIAL_SENSORS);
  public sensors$: Observable<SensorItem[]> = this.sensorsSubject.asObservable();

  private rfidEventsSubject = new BehaviorSubject<RfidEvent[]>(INITIAL_RFID_EVENTS);
  public rfidEvents$: Observable<RfidEvent[]> = this.rfidEventsSubject.asObservable();

  private camerasSubject = new BehaviorSubject<CameraItem[]>(INITIAL_CAMERAS);
  public cameras$: Observable<CameraItem[]> = this.camerasSubject.asObservable();

  private anprLogsSubject = new BehaviorSubject<AnprEvent[]>(INITIAL_ANPR_LOGS);
  public anprLogs$: Observable<AnprEvent[]> = this.anprLogsSubject.asObservable();

  private alertsSubject = new BehaviorSubject<AlertItem[]>(INITIAL_ALERTS);
  public alerts$: Observable<AlertItem[]> = this.alertsSubject.asObservable();

  private insightsSubject = new BehaviorSubject<PredictiveInsight[]>(INITIAL_PREDICTIVE_INSIGHTS);
  public insights$: Observable<PredictiveInsight[]> = this.insightsSubject.asObservable();

  private masterSetupRecordsSubject = new BehaviorSubject<Record<string, any[]>>({});

  public masterSetupRecords$: Observable<Record<string, any[]>> = this.masterSetupRecordsSubject.asObservable();

  // --- Multi-Tenant Enterprise Governance Subjects ---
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

  private usersSubject = new BehaviorSubject<UserProfile[]>(INITIAL_USERS);
  public users$: Observable<UserProfile[]> = this.usersSubject.asObservable();

  private userGroupsSubject = new BehaviorSubject<UserGroup[]>(INITIAL_USER_GROUPS);
  public userGroups$: Observable<UserGroup[]> = this.userGroupsSubject.asObservable();

  private rbacActiveTabSubject = new BehaviorSubject<'directory' | 'groups' | 'matrix' | 'skills'>('directory');
  public rbacActiveTab$: Observable<'directory' | 'groups' | 'matrix' | 'skills'> = this.rbacActiveTabSubject.asObservable();

  setRbacActiveTab(tab: 'directory' | 'groups' | 'matrix' | 'skills'): void {
    this.rbacActiveTabSubject.next(tab);
  }

  private qcActiveTabSubject = new BehaviorSubject<'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs'>('inbound-qc');
  public qcActiveTab$: Observable<'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs'> = this.qcActiveTabSubject.asObservable();

  private selectedQcGrnIdSubject = new BehaviorSubject<string | null>(null);
  public selectedQcGrnId$: Observable<string | null> = this.selectedQcGrnIdSubject.asObservable();

  setQcActiveTab(tab: 'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs'): void {
    this.qcActiveTabSubject.next(tab);
  }

  setSelectedQcGrnId(grnId: string | null): void {
    this.selectedQcGrnIdSubject.next(grnId);
  }

  private regionsSubject = new BehaviorSubject<RegionConfig[]>(INITIAL_REGIONS);
  public regions$: Observable<RegionConfig[]> = this.regionsSubject.asObservable();

  private receptionDocsSubject = new BehaviorSubject<ReceptionDocumentConfig[]>(INITIAL_RECEPTION_DOCS);
  public receptionDocs$: Observable<ReceptionDocumentConfig[]> = this.receptionDocsSubject.asObservable();

  private cargoTypesSubject = new BehaviorSubject<CargoTransportTypeConfig[]>(INITIAL_CARGO_TYPES);
  public cargoTypes$: Observable<CargoTransportTypeConfig[]> = this.cargoTypesSubject.asObservable();

  private integrationsSubject = new BehaviorSubject<IntegrationConnection[]>(INITIAL_INTEGRATIONS);
  public integrations$: Observable<IntegrationConnection[]> = this.integrationsSubject.asObservable();

  private purchaseOrdersSubject = new BehaviorSubject<PurchaseOrder[]>(INITIAL_PURCHASE_ORDERS);
  public purchaseOrders$: Observable<PurchaseOrder[]> = this.purchaseOrdersSubject.asObservable();

  private simulationInterval: any;

  constructor(private apiService: ApiService) {
    this.loadSavedThemeSettings();
    this.loadJsonServerData();
    this.startSimulation();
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

    const loginPayload = { username: username || 'admin.bhiwandi', role, site };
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
        name: username.includes('admin') ? 'Vikram Sharma' : username.replace('.', ' ').toUpperCase(),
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
  }

  getFirstAccessibleModuleIdForRole(role: UserRole): number {
    for (let id = 1; id <= 27; id++) {
      const perm = this.getModulePermission(id, role);
      if (perm && perm.access !== 'none') {
        return id;
      }
    }
    return 1;
  }

  async changeUserPassword(username: string, newPassword: string): Promise<void> {
    const updatedUsers = this.users.map((u) => {
      if (u.username.toLowerCase() === username.toLowerCase()) {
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

    this.usersSubject.next(updatedUsers);
    const targetUser = updatedUsers.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (targetUser) {
      this.currentUserSubject.next(targetUser);
      this.currentSiteSubject.next(targetUser.site || 'CFS Bhiwandi');
      this.isAuthenticatedSubject.next(true);
      this.activeModuleIdSubject.next(1);
      await this.apiService.updateApiRecord('users', targetUser.id, targetUser);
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
  }

  setCurrentRole(role: UserRole): void {
    this.currentUserSubject.next({ ...this.currentUser, role });
  }

  setCurrentSite(site: SiteName): void {
    this.currentSiteSubject.next(site);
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
  }

  setLiveSimulation(sim: boolean): void {
    this.liveSimulationSubject.next(sim);
  }

  private async loadJsonServerData(): Promise<void> {
    try {
      const usersData = await this.apiService.fetchApiData<any[]>('users', []);
      if (usersData) this.usersSubject.next(usersData);

      const userGroupsData = await this.apiService.fetchApiData<any[]>('userGroups', []);
      if (userGroupsData) this.userGroupsSubject.next(userGroupsData);

      const clientsData = await this.apiService.fetchApiData<any[]>('clients', []);
      if (clientsData) this.clientsSubject.next(clientsData);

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
      if (purchaseOrdersData && purchaseOrdersData.length > 0) this.purchaseOrdersSubject.next(purchaseOrdersData);

      const asnsData = await this.apiService.fetchApiData<any[]>('asnNotices', []);
      if (asnsData && asnsData.length > 0) this.asnsSubject.next(asnsData);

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

      const equipmentData = await this.apiService.fetchApiData<any[]>('equipments', []);
      if (equipmentData) this.equipmentsSubject.next(equipmentData);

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
    } catch (err) {
      console.warn('Using local fallback seed data.', err);
    }
  }

  getApiData<T>(endpoint: string, fallbackData: T): Promise<T> {
    return this.apiService.fetchApiData(endpoint, fallbackData);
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

    // Generate Putaway tasks upon QC Pass (Split into Pallet LPN tasks)
    for (const item of updatedGrn.lineItems) {
      const skuObj = this.skus.find((s) => s.code === item.skuCode);
      const fefo = skuObj ? skuObj.fefoEnabled : true;
      const palletSize = 50; // Standard pallet pack size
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

    // Process Putaway Task generation & Zone Routing per item based on QC decision (Split into Pallet LPNs)
    for (const item of updatedLineItems) {
      const skuObj = this.skus.find((s) => s.code === item.skuCode);
      const fefo = skuObj ? skuObj.fefoEnabled : true;

      let targetZone = '';
      let allocRule: 'FEFO' | 'Velocity' | 'Quarantine Isolation' | 'QC Hold' = 'FEFO';

      if (item.qcStatus === 'Passed') {
        targetZone = fefo ? 'Blast A1' : 'Ambient C';
        allocRule = fefo ? 'FEFO' : 'Velocity';
      } else if (item.qcStatus === 'Hold') {
        targetZone = 'QC Hold Zone';
        allocRule = 'QC Hold';
      } else {
        // Failed
        targetZone = 'Quarantine Zone';
        allocRule = 'Quarantine Isolation';
      }

      const palletSize = 50; // Standard pallet pack size
      const totalPallets = Math.max(1, Math.ceil(item.receivedQty / palletSize));
      const baseFua = `FUA-2026-${Math.floor(100000 + Math.random() * 899999)}`;

      for (let p = 1; p <= totalPallets; p++) {
        const palletQty = p === totalPallets ? item.receivedQty - (p - 1) * palletSize : palletSize;
        const targetBin = item.qcStatus === 'Passed'
          ? (fefo ? `Blast A1 - Bin ${10 + p} (FEFO Auto)` : `Ambient C - Bin 0${p} (Velocity Auto)`)
          : (item.qcStatus === 'Hold' ? `QC Hold Zone - Bin H-0${p}` : `Quarantine QZ-01-A${p}`);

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
          zone: targetZone,
          allocationRule: allocRule,
          status: 'Assigned',
          site: updatedGrn.site,
          tempCompatible: true,
        };
        this.putawayTasksSubject.next([newPutaway, ...this.putawayTasks]);
        await this.apiService.createApiRecord('putawayTasks', newPutaway);

        // Create/Update Storage Unit (FUA) in inventory per pallet
        const clientObj = this.clients.find((c) => c.id === updatedGrn.supplierClientId);
        const newFua: FuaItem = {
          id: `fua-${Date.now()}-${p}`,
          code: newPutaway.fuaCode,
          clientId: updatedGrn.supplierClientId,
          clientName: clientObj ? clientObj.name : updatedGrn.supplierName,
          skuId: skuObj ? skuObj.id : 'sku-01',
          skuCode: item.skuCode,
          skuDescription: item.description,
          lot: item.lot,
          expiry: item.expiry,
          qty: palletQty,
          uom: 'Units',
          binLocation: targetBin,
          zone: targetZone,
          site: updatedGrn.site,
          tempReading: -18.5,
          status: item.qcStatus === 'Passed' ? 'Available' : item.qcStatus === 'Failed' ? 'Quarantined' : 'QC Hold',
          createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        };
        this.fuasSubject.next([newFua, ...this.fuas]);
        await this.apiService.createApiRecord('fuas', newFua);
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
  }

  async releaseFuaItemToStock(fuaId: string, remarks: string, repackType?: string): Promise<void> {
    const targetFua = this.fuas.find((f) => f.id === fuaId);
    if (!targetFua) return;

    const actionText = 'Repacked & Released';
    const fullRemarks = `[${repackType || 'Repacked & Outer Box Restored'}] ${remarks || 'Re-inspected, repacked, and approved for sellable inventory.'}`;

    const updatedFua: FuaItem = {
      ...targetFua,
      status: 'Available',
      zone: 'Blast A1',
      binLocation: 'Blast A1 - Bin 12 (Repacked Release Bin)',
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
  }

  async confirmGrn(grnId: string): Promise<void> {
    await this.passGrnQc(grnId, 'Manual confirmation pass');
  }

  async confirmPutawayTask(taskId: string): Promise<void> {
    const task = this.putawayTasks.find((p) => p.id === taskId);
    if (!task) return;

    let updatedTask: PutawayTask | null = null;
    this.putawayTasksSubject.next(
      this.putawayTasks.map((p) => {
        if (p.id === taskId) {
          updatedTask = { ...p, status: 'Confirmed' };
          return updatedTask;
        }
        return p;
      })
    );

    const newFua: FuaItem = {
      id: `fua-${Date.now()}`,
      code: task.fuaCode,
      clientId: 'cli-01',
      clientName: 'Annapurna Frozen Foods',
      skuId: 'sku-01',
      skuCode: task.skuCode,
      skuDescription: task.skuDescription,
      lot: 'LOT-NEW-PUTAWAY',
      expiry: '2026-12-31',
      qty: task.qty,
      uom: task.uom,
      binLocation: task.directedBin,
      zone: task.zone,
      site: task.site,
      tempReading: task.zone.includes('Blast') ? -21.0 : 4.0,
      status: 'Available',
      createdAt: 'Just now',
    };

    this.fuasSubject.next([newFua, ...this.fuas]);
    if (updatedTask) {
      await this.apiService.updateApiRecord('putawayTasks', taskId, updatedTask);
    }
    await this.apiService.createApiRecord('fuas', newFua);
  }

  async confirmPutawayTaskWithOverride(
    taskId: string,
    actualBin: string,
    reasonCode: string,
    equipmentCode?: string
  ): Promise<void> {
    const task = this.putawayTasks.find((p) => p.id === taskId);
    if (!task) return;

    let updatedTask: PutawayTask | null = null;
    this.putawayTasksSubject.next(
      this.putawayTasks.map((p) => {
        if (p.id === taskId) {
          updatedTask = {
            ...p,
            status: 'Confirmed',
            actualBin,
            overrideReason: reasonCode,
            equipmentCode,
          };
          return updatedTask;
        }
        return p;
      })
    );

    const newFua: FuaItem = {
      id: `fua-${Date.now()}`,
      code: task.fuaCode,
      clientId: 'cli-01',
      clientName: 'Annapurna Frozen Foods',
      skuId: 'sku-01',
      skuCode: task.skuCode,
      skuDescription: task.skuDescription,
      lot: 'LOT-NEW-PUTAWAY',
      expiry: '2026-12-31',
      qty: task.qty,
      uom: task.uom,
      binLocation: actualBin,
      zone: task.zone,
      site: task.site,
      tempReading: task.zone.includes('Blast') ? -21.0 : 4.0,
      status: 'Available',
      createdAt: 'Just now',
    };
    this.fuasSubject.next([newFua, ...this.fuas]);
    if (updatedTask) {
      await this.apiService.updateApiRecord('putawayTasks', taskId, updatedTask);
    }
    await this.apiService.createApiRecord('fuas', newFua);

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

  async addEquipment(equipmentData: Omit<EquipmentItem, 'id'>): Promise<void> {
    const newEquip: EquipmentItem = {
      ...equipmentData,
      id: `eq-${Date.now()}`,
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
    let updatedWave: WaveItem | null = null;
    this.wavesSubject.next(
      this.waves.map((w) => {
        if (w.id === waveId) {
          updatedWave = { ...w, status: 'Released' };
          return updatedWave;
        }
        return w;
      })
    );
    this.ordersSubject.next(
      this.orders.map((o) => (o.waveId === waveId || o.waveId === updatedWave?.waveCode ? { ...o, status: 'Released' } : o))
    );
    if (updatedWave) {
      await this.apiService.updateApiRecord('waves', waveId, updatedWave);
    }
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

  async confirmPickTask(taskId: string): Promise<void> {
    this.pickTasksSubject.next(
      this.pickTasks.map((pt) => {
        if (pt.id === taskId) {
          return { ...pt, status: 'Complete', visionStatus: 'Matched' };
        }
        return pt;
      })
    );

    this.wavesSubject.next(
      this.waves.map((w) => {
        if (w.status === 'In Progress' || w.status === 'Released') {
          return { ...w, picksDone: Math.min(w.picksDone + 1, w.totalPicks) };
        }
        return w;
      })
    );
  }

  async packCarton(cartonId: string, actualWeight: number): Promise<void> {
    this.cartonsSubject.next(
      this.cartons.map((c) => {
        if (c.id === cartonId) {
          const variance = parseFloat(
            (Math.abs((actualWeight - c.expectedWeightKg) / c.expectedWeightKg) * 100).toFixed(2)
          );
          return {
            ...c,
            actualWeightKg: actualWeight,
            weightVariancePct: variance,
            visionStatus: variance < 2.0 ? 'Verified' : 'Mismatch',
            sealedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
          };
        }
        return c;
      })
    );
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

  async updateDriver(driver: DriverItem): Promise<void> {
    this.driversSubject.next(this.drivers.map((d) => (d.id === driver.id ? driver : d)));
  }

  async deleteDriver(driverId: string): Promise<void> {
    this.driversSubject.next(this.drivers.filter((d) => d.id !== driverId));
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

  async approvePurchaseOrder(poId: string, remarks: string, approverName: string = 'Rohit Sharma (Manager)'): Promise<void> {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const target = this.purchaseOrders.find((p) => p.id === poId);
    if (!target) return;
    const client = this.clients.find((c) => c.id === target.supplierClientId || c.name === target.supplierName);
    const email = target.supplierEmail || (client && client.email ? client.email : 'orders@annapurna-foods.com');
    const updated: PurchaseOrder = {
      ...target,
      status: 'Approved',
      approvedBy: approverName,
      approvedAt: now,
      approvalRemarks: remarks || 'Approved for dock receiving',
      supplierEmail: email,
      emailSent: true,
      emailSentAt: now,
    };
    this.purchaseOrdersSubject.next(this.purchaseOrders.map((p) => (p.id === poId ? updated : p)));
    await this.apiService.updateApiRecord('purchaseOrders', poId, updated);
  }

  async rejectPurchaseOrder(poId: string, reason: string, approverName: string = 'Rohit Sharma (Manager)'): Promise<void> {
    const target = this.purchaseOrders.find((p) => p.id === poId);
    if (!target) return;
    const updated: PurchaseOrder = {
      ...target,
      status: 'Rejected',
      approvedBy: approverName,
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
}
