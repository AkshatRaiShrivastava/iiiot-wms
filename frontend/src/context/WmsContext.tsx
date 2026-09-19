import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchApiData, createApiRecord, updateApiRecord, deleteApiRecord } from '../services/api';
import type {
  UserRole,
  SiteName,
  UserProfile,
  UserSettings,
  ClientCompany,
  SkuItem,
  FuaItem,
  GrnItem,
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
} from '../types';
import {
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
} from '../mockData/seedData';

interface WmsContextType {
  // Auth & Session state
  isAuthenticated: boolean;
  login: (username: string, role: UserRole, site: SiteName) => void;
  logout: () => void;

  // Settings & Profile
  currentSite: SiteName;
  setCurrentSite: (site: SiteName) => void;
  currentUser: UserProfile;
  setCurrentRole: (role: UserRole) => void;
  userSettings: UserSettings;
  updateUserSettings: (newSettings: Partial<UserSettings>) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;

  // Navigation & Controls
  activeModuleId: number;
  setActiveModuleId: (id: number) => void;
  liveSimulation: boolean;
  setLiveSimulation: (sim: boolean) => void;

  // Data collections
  clients: ClientCompany[];
  skus: SkuItem[];
  fuas: FuaItem[];
  grns: GrnItem[];
  putawayTasks: PutawayTask[];
  dispatches: DispatchItem[];
  calendarTasks: CalendarTask[];
  waves: WaveItem[];
  orders: OrderItem[];
  pickTasks: PickTask[];
  cartons: CartonItem[];
  cycleVariances: CycleCountVariance[];
  sensors: SensorItem[];
  rfidEvents: RfidEvent[];
  cameras: CameraItem[];
  anprLogs: AnprEvent[];
  alerts: AlertItem[];
  insights: PredictiveInsight[];
  locations: LocationNode[];
  equipments: EquipmentItem[];
  transports: TransportCompany[];
  drivers: DriverItem[];
  regions: RegionConfig[];
  receptionDocs: ReceptionDocumentConfig[];
  cargoTypes: CargoTransportTypeConfig[];
  integrations: IntegrationConnection[];
  users: UserProfile[];

  addCalendarTask: (task: Omit<CalendarTask, 'id' | 'code' | 'status'>) => void;
  updateCalendarTask: (task: CalendarTask) => void;
  deleteCalendarTask: (taskId: string) => void;
  addGrn: (newGrn: Omit<GrnItem, 'id' | 'grnNumber'>) => void;
  confirmGrn: (grnId: string) => void;
  confirmPutawayTask: (taskId: string) => void;
  confirmPutawayTaskWithOverride: (taskId: string, actualBin: string, reasonCode: string, equipmentCode?: string) => void;
  splitLpn: (fuaId: string, passQty: number, rejectQty: number, reasonCode: string) => void;
  splitLot: (fuaId: string, newLotCode: string, splitQty: number) => void;
  mergeLots: (fuaIds: string[], mergedLotCode: string) => void;
  addEquipment: (equipment: Omit<EquipmentItem, 'id'>) => void;
  updateEquipment: (equipment: EquipmentItem) => void;
  deleteEquipment: (equipmentId: string) => void;
  releaseWave: (waveId: string) => void;
  startPickWave: (waveId: string) => void;
  completeWave: (waveId: string) => void;
  confirmPickTask: (taskId: string) => void;
  packCarton: (cartonId: string, actualWeight: number) => void;
  addDispatch: (dispatch: Omit<DispatchItem, 'id' | 'dispatchCode' | 'status' | 'videoVerified' | 'sealConfirmed'>) => void;
  generateEwayBill: (dispatchId: string) => void;
  gateOutDispatch: (dispatchId: string) => void;
  acknowledgeAlert: (alertId: string) => void;
  resolveAlert: (alertId: string) => void;
  addClient: (client: Omit<ClientCompany, 'id'>) => void;
  updateClient: (client: ClientCompany) => void;
  deleteClient: (clientId: string) => void;
  addSku: (sku: Omit<SkuItem, 'id'>) => void;
  updateSku: (sku: SkuItem) => void;
  deleteSku: (skuId: string) => void;
  updateLocation: (location: LocationNode) => void;
  deleteLocation: (locationId: string) => void;
  updateDriver: (driver: DriverItem) => void;
  deleteDriver: (driverId: string) => void;
  updateUser: (user: UserProfile) => void;
  deleteUser: (userId: string) => void;
  toggleFuaQcHold: (fuaId: string) => void;
  updateCycleVariance: (variance: CycleCountVariance) => void;
  sendCountTask: (varianceId: string, assignedTo: string) => void;
}

const WmsContext = createContext<WmsContextType | undefined>(undefined);

export const WmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Auth state - starts as unauthenticated (false)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  const [currentSite, setCurrentSite] = useState<SiteName>('CFS Bhiwandi');
  const [currentUser, setCurrentUser] = useState<UserProfile>({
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

  const [userSettings, setUserSettings] = useState<UserSettings>({
    defaultSite: 'CFS Bhiwandi',
    emailAlerts: true,
    smsAlerts: true,
    pushNotifications: true,
    autoRefreshIntervalSec: 5,
    compactTableMode: false,
    zebraPrinterIp: '192.168.10.45',
    ewayBillApiKey: 'EWB-PROD-271049281048-SECRET',
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const [activeModuleId, setActiveModuleId] = useState<number>(1);
  const [liveSimulation, setLiveSimulation] = useState<boolean>(true);

  // Core domain state
  const [clients, setClients] = useState<ClientCompany[]>(INITIAL_CLIENTS);
  const [skus, setSkus] = useState<SkuItem[]>(INITIAL_SKUS);
  const [fuas, setFuas] = useState<FuaItem[]>(INITIAL_FUAS);
  const [grns, setGrns] = useState<GrnItem[]>(INITIAL_GRNS);
  const [putawayTasks, setPutawayTasks] = useState<PutawayTask[]>(INITIAL_PUTAWAY_TASKS);
  const [dispatches, setDispatches] = useState<DispatchItem[]>(INITIAL_DISPATCHES);
  const [calendarTasks, setCalendarTasks] = useState<CalendarTask[]>(INITIAL_CALENDAR_TASKS);
  const [waves, setWaves] = useState<WaveItem[]>(INITIAL_WAVES);
  const [orders, setOrders] = useState<OrderItem[]>(INITIAL_ORDERS);
  const [pickTasks, setPickTasks] = useState<PickTask[]>(INITIAL_PICK_TASKS);
  const [cartons, setCartons] = useState<CartonItem[]>(INITIAL_CARTONS);
  const [cycleVariances, setCycleVariances] = useState<CycleCountVariance[]>(INITIAL_CYCLE_VARIANCES);
  const [sensors, setSensors] = useState<SensorItem[]>(INITIAL_SENSORS);
  const [rfidEvents] = useState<RfidEvent[]>(INITIAL_RFID_EVENTS);
  const [cameras] = useState<CameraItem[]>(INITIAL_CAMERAS);
  const [anprLogs] = useState<AnprEvent[]>(INITIAL_ANPR_LOGS);
  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [insights] = useState<PredictiveInsight[]>(INITIAL_PREDICTIVE_INSIGHTS);
  const [locations, setLocations] = useState<LocationNode[]>(INITIAL_LOCATIONS);
  const [equipments, setEquipments] = useState<EquipmentItem[]>(INITIAL_EQUIPMENTS);
  const [transports] = useState<TransportCompany[]>(INITIAL_TRANSPORTS);
  const [drivers, setDrivers] = useState<DriverItem[]>(INITIAL_DRIVERS);
  const [users, setUsers] = useState<UserProfile[]>(INITIAL_USERS);
  const [regions] = useState<RegionConfig[]>(INITIAL_REGIONS);
  const [receptionDocs] = useState<ReceptionDocumentConfig[]>(INITIAL_RECEPTION_DOCS);
  const [cargoTypes] = useState<CargoTransportTypeConfig[]>(INITIAL_CARGO_TYPES);
  const [integrations] = useState<IntegrationConnection[]>(INITIAL_INTEGRATIONS);

  // Load Initial JSON Data from JSON Server (http://localhost:3000)
  useEffect(() => {
    async function loadJsonServerData() {
      try {
        const clientsData = await fetchApiData('clients', INITIAL_CLIENTS);
        if (clientsData && clientsData.length > 0) setClients(clientsData);

        const skusData = await fetchApiData('skus', INITIAL_SKUS);
        if (skusData && skusData.length > 0) setSkus(skusData);

        const fuasData = await fetchApiData('fuas', INITIAL_FUAS);
        if (fuasData && fuasData.length > 0) setFuas(fuasData);

        const grnsData = await fetchApiData('grns', INITIAL_GRNS);
        if (grnsData && grnsData.length > 0) setGrns(grnsData);

        const putawaysData = await fetchApiData('putawayTasks', INITIAL_PUTAWAY_TASKS);
        if (putawaysData && putawaysData.length > 0) setPutawayTasks(putawaysData);

        const dispatchesData = await fetchApiData('dispatches', INITIAL_DISPATCHES);
        if (dispatchesData && dispatchesData.length > 0) setDispatches(dispatchesData);

        const calendarData = await fetchApiData('calendarTasks', INITIAL_CALENDAR_TASKS);
        if (calendarData && calendarData.length > 0) setCalendarTasks(calendarData);

        const wavesData = await fetchApiData('waves', INITIAL_WAVES);
        if (wavesData && wavesData.length > 0) setWaves(wavesData);

        const ordersData = await fetchApiData('orders', INITIAL_ORDERS);
        if (ordersData && ordersData.length > 0) setOrders(ordersData);

        const picksData = await fetchApiData('pickTasks', INITIAL_PICK_TASKS);
        if (picksData && picksData.length > 0) setPickTasks(picksData);

        const cartonsData = await fetchApiData('cartons', INITIAL_CARTONS);
        if (cartonsData && cartonsData.length > 0) setCartons(cartonsData);

        const cycleData = await fetchApiData('cycleVariances', INITIAL_CYCLE_VARIANCES);
        if (cycleData && cycleData.length > 0) setCycleVariances(cycleData);

        const alertsData = await fetchApiData('alerts', INITIAL_ALERTS);
        if (alertsData && alertsData.length > 0) setAlerts(alertsData);

        const equipmentData = await fetchApiData('equipments', INITIAL_EQUIPMENTS);
        if (equipmentData && equipmentData.length > 0) setEquipments(equipmentData);
      } catch (err) {
        console.warn('Using local fallback seed data.', err);
      }
    }
    loadJsonServerData();
  }, []);

  // Login handler
  const login = (username: string, role: UserRole, site: SiteName) => {
    setCurrentUser({
      id: `usr-${Date.now()}`,
      username: username || 'user.wms',
      name: username.includes('admin') ? 'Vikram Sharma' : username.replace('.', ' ').toUpperCase(),
      role,
      site,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      email: `${username}@iiotinfotech.com`,
      phone: '+91 98200 88990',
      tfaEnabled: true,
    });
    setCurrentSite(site);
    setIsAuthenticated(true);
    setActiveModuleId(1);
  };

  // Logout handler
  const logout = () => {
    setIsAuthenticated(false);
    setIsSettingsOpen(false);
  };

  // Role Switcher helper
  const setCurrentRole = (role: UserRole) => {
    setCurrentUser((prev) => ({ ...prev, role }));
  };

  // Update Settings
  const updateUserSettings = (newSettings: Partial<UserSettings>) => {
    setUserSettings((prev) => ({ ...prev, ...newSettings }));
  };

  // Live simulation tick for IoT sensor fluctuate readings
  useEffect(() => {
    if (!liveSimulation) return;

    const interval = setInterval(() => {
      setSensors((prev) =>
        prev.map((s) => {
          if (s.type === 'Temperature') {
            const delta = (Math.random() - 0.5) * 0.4;
            const newTemp = parseFloat((s.currentReading + delta).toFixed(1));
            const isBreach = newTemp < s.minThreshold || newTemp > s.maxThreshold;
            return {
              ...s,
              currentReading: newTemp,
              status: isBreach ? 'Breach' : 'Normal',
              lastUpdated: 'Just now',
            };
          }
          return s;
        })
      );
    }, 5000);

    return () => clearInterval(interval);
  }, [liveSimulation]);

  // Action: Add Calendar Dock Task
  const addCalendarTask = async (taskData: Omit<CalendarTask, 'id' | 'code' | 'status'>) => {
    const newId = `cal-${Date.now()}`;
    const code = `DSK-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTask: CalendarTask = {
      ...taskData,
      id: newId,
      code,
      status: 'Scheduled',
    };
    setCalendarTasks((prev) => [newTask, ...prev]);
    await createApiRecord('calendarTasks', newTask);
  };

  // Action: Update Calendar Dock Task
  const updateCalendarTask = async (updatedTask: CalendarTask) => {
    setCalendarTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
    await updateApiRecord('calendarTasks', updatedTask.id, updatedTask);
  };

  // Action: Delete Calendar Dock Task
  const deleteCalendarTask = async (taskId: string) => {
    setCalendarTasks((prev) => prev.filter((t) => t.id !== taskId));
    await deleteApiRecord('calendarTasks', taskId);
  };

  // Action: Create GRN & auto-generate Putaway Tasks
  const addGrn = async (newGrnData: Omit<GrnItem, 'id' | 'grnNumber'>) => {
    const newId = `grn-${Date.now()}`;
    const grnNumber = `GRN-2026-${Math.floor(8000 + Math.random() * 999)}`;
    const fullGrn: GrnItem = {
      ...newGrnData,
      id: newId,
      grnNumber,
    };
    setGrns((prev) => [fullGrn, ...prev]);
    await createApiRecord('grns', fullGrn);

    // Auto-generate Putaway Tasks for each line item
    fullGrn.lineItems.forEach(async (item) => {
      const skuObj = skus.find((s) => s.code === item.skuCode);
      const fefo = skuObj ? skuObj.fefoEnabled : true;
      const targetBin = fefo ? 'Blast A1 - Bin 12 (FEFO Auto)' : 'Ambient C - Bin 05 (Velocity Auto)';
      
      const newPutaway: PutawayTask = {
        id: `put-${Date.now()}-${Math.random()}`,
        fuaCode: `FUA-2026-${Math.floor(100000 + Math.random() * 899999)}`,
        skuCode: item.skuCode,
        skuDescription: item.description,
        qty: item.receivedQty,
        uom: 'Units',
        directedBin: targetBin,
        zone: fefo ? 'Blast A1' : 'Ambient C',
        allocationRule: fefo ? 'FEFO' : 'Velocity',
        status: 'Assigned',
        site: fullGrn.site,
        tempCompatible: true,
      };

      setPutawayTasks((prev) => [newPutaway, ...prev]);
      await createApiRecord('putawayTasks', newPutaway);
    });
  };

  // Action: Confirm GRN
  const confirmGrn = async (grnId: string) => {
    let updatedGrn: GrnItem | null = null;
    setGrns((prev) =>
      prev.map((g) => {
        if (g.id === grnId) {
          updatedGrn = {
            ...g,
            overallStatus: g.qcStatus === 'Failed' ? 'Quarantined' : 'Putaway Done',
            docStatus: 'Complete',
          };
          return updatedGrn;
        }
        return g;
      })
    );
    if (updatedGrn) {
      await updateApiRecord('grns', grnId, updatedGrn);
    }
  };

  // Action: Confirm Putaway Task -> Creates Available FUA
  const confirmPutawayTask = async (taskId: string) => {
    const task = putawayTasks.find((p) => p.id === taskId);
    if (!task) return;

    let updatedTask: PutawayTask | null = null;
    setPutawayTasks((prev) =>
      prev.map((p) => {
        if (p.id === taskId) {
          updatedTask = { ...p, status: 'Confirmed' };
          return updatedTask;
        }
        return p;
      })
    );

    // Create FUA in Storage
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

    setFuas((prev) => [newFua, ...prev]);
    if (updatedTask) {
      await updateApiRecord('putawayTasks', taskId, updatedTask);
    }
    await createApiRecord('fuas', newFua);
  };

  // Action: Confirm Putaway Task with Location Override -> Generates Cycle Count Variance
  const confirmPutawayTaskWithOverride = async (
    taskId: string,
    actualBin: string,
    reasonCode: string,
    equipmentCode?: string
  ) => {
    const task = putawayTasks.find((p) => p.id === taskId);
    if (!task) return;

    let updatedTask: PutawayTask | null = null;
    setPutawayTasks((prev) =>
      prev.map((p) => {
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

    // Create FUA at actualBin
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
    setFuas((prev) => [newFua, ...prev]);
    if (updatedTask) {
      await updateApiRecord('putawayTasks', taskId, updatedTask);
    }
    await createApiRecord('fuas', newFua);

    // Auto-generate Cycle Count Audit task for location variance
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
    setCycleVariances((prev) => [newVariance, ...prev]);
    await createApiRecord('cycleVariances', newVariance);
  };

  // Action: Split LPN Stock
  const splitLpn = async (fuaId: string, passQty: number, rejectQty: number, _reasonCode: string) => {
    const parentFua = fuas.find((f) => f.id === fuaId);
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

    setFuas((prev) => prev.map((f) => (f.id === fuaId ? updatedParent : f)).concat(rejectedFua));
    await updateApiRecord('fuas', fuaId, updatedParent);
    await createApiRecord('fuas', rejectedFua);
  };

  // Action: Split Lot
  const splitLot = async (fuaId: string, newLotCode: string, splitQty: number) => {
    const parentFua = fuas.find((f) => f.id === fuaId);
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

    setFuas((prev) => prev.map((f) => (f.id === fuaId ? updatedParent : f)).concat(childFua));
    await updateApiRecord('fuas', fuaId, updatedParent);
    await createApiRecord('fuas', childFua);
  };

  // Action: Merge Lots
  const mergeLots = async (fuaIds: string[], mergedLotCode: string) => {
    const mergeTargets = fuas.filter((f) => fuaIds.includes(f.id));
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

    setFuas((prev) => prev.filter((f) => !fuaIds.includes(f.id)).concat(mergedFua));
    await createApiRecord('fuas', mergedFua);
  };

  // Equipment CRUD
  const addEquipment = async (equipmentData: Omit<EquipmentItem, 'id'>) => {
    const newEquip: EquipmentItem = {
      ...equipmentData,
      id: `eq-${Date.now()}`,
    };
    setEquipments((prev) => [...prev, newEquip]);
    await createApiRecord('equipments', newEquip);
  };

  const updateEquipment = async (updated: EquipmentItem) => {
    setEquipments((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    await updateApiRecord('equipments', updated.id, updated);
  };

  const deleteEquipment = async (equipmentId: string) => {
    setEquipments((prev) => prev.filter((e) => e.id !== equipmentId));
    await deleteApiRecord('equipments', equipmentId);
  };
  const addDispatch = async (dispatchData: Omit<DispatchItem, 'id' | 'dispatchCode' | 'status' | 'videoVerified' | 'sealConfirmed'>) => {
    const newDispatch: DispatchItem = {
      ...dispatchData,
      id: `dsp-${Date.now()}`,
      dispatchCode: `DISP-2026-${Math.floor(8000 + Math.random() * 999)}`,
      status: 'Open',
      videoVerified: false,
      sealConfirmed: false,
    };
    setDispatches((prev) => [newDispatch, ...prev]);
    await createApiRecord('dispatches', newDispatch);
  };

  // Action: Generate E-Way Bill
  const generateEwayBill = async (dispatchId: string) => {
    let updatedDispatch: DispatchItem | null = null;
    setDispatches((prev) =>
      prev.map((d) => {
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
      await updateApiRecord('dispatches', dispatchId, updatedDispatch);
    }
  };

  // Action: Gate Out Dispatch
  const gateOutDispatch = async (dispatchId: string) => {
    let updatedDispatch: DispatchItem | null = null;
    setDispatches((prev) =>
      prev.map((d) => {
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
      await updateApiRecord('dispatches', dispatchId, updatedDispatch);
    }
  };

  // Action: Toggle FUA QC Hold
  const toggleFuaQcHold = async (fuaId: string) => {
    let updatedFua: FuaItem | null = null;
    setFuas((prev) =>
      prev.map((f) => {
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
      await updateApiRecord('fuas', fuaId, updatedFua);
    }
  };

  // Action: Release Wave
  const releaseWave = async (waveId: string) => {
    let updatedWave: WaveItem | null = null;
    setWaves((prev) =>
      prev.map((w) => {
        if (w.id === waveId) {
          updatedWave = { ...w, status: 'Released' };
          return updatedWave;
        }
        return w;
      })
    );
    setOrders((prev) =>
      prev.map((o) => (o.waveId === waveId || o.waveId === updatedWave?.waveCode ? { ...o, status: 'Released' } : o))
    );
    if (updatedWave) {
      await updateApiRecord('waves', waveId, updatedWave);
    }
  };

  // Action: Start Pick Wave -> Moves wave and orders to In Progress
  const startPickWave = async (waveId: string) => {
    let updatedWave: WaveItem | null = null;
    setWaves((prev) =>
      prev.map((w) => {
        if (w.id === waveId) {
          updatedWave = { ...w, status: 'In Progress' };
          return updatedWave;
        }
        return w;
      })
    );
    setOrders((prev) =>
      prev.map((o) => (o.waveId === waveId || o.waveId === updatedWave?.waveCode ? { ...o, status: 'In Progress' } : o))
    );
    if (updatedWave) {
      await updateApiRecord('waves', waveId, updatedWave);
    }
  };

  // Action: Complete Wave
  const completeWave = async (waveId: string) => {
    let updatedWave: WaveItem | null = null;
    setWaves((prev) =>
      prev.map((w) => {
        if (w.id === waveId) {
          updatedWave = { ...w, status: 'Complete', picksDone: w.totalPicks };
          return updatedWave;
        }
        return w;
      })
    );
    setOrders((prev) =>
      prev.map((o) => (o.waveId === waveId || o.waveId === updatedWave?.waveCode ? { ...o, status: 'Complete' } : o))
    );
    if (updatedWave) {
      await updateApiRecord('waves', waveId, updatedWave);
    }
  };

  // Action: Confirm Pick Task
  const confirmPickTask = async (taskId: string) => {
    let updatedPick: PickTask | null = null;
    setPickTasks((prev) =>
      prev.map((pt) => {
        if (pt.id === taskId) {
          updatedPick = { ...pt, status: 'Complete', visionStatus: 'Matched' };
          return updatedPick;
        }
        return pt;
      })
    );

    setWaves((prev) =>
      prev.map((w) => {
        if (w.status === 'In Progress' || w.status === 'Released') {
          const newDone = Math.min(w.picksDone + 1, w.totalPicks);
          return {
            ...w,
            picksDone: newDone,
            status: newDone === w.totalPicks ? 'Complete' : 'In Progress',
          };
        }
        return w;
      })
    );

    if (updatedPick) {
      await updateApiRecord('pickTasks', taskId, updatedPick);
    }
  };

  // Action: Pack Carton with Dual IoT Weight + Vision Check
  const packCarton = async (cartonId: string, actualWeight: number) => {
    let updatedCarton: CartonItem | null = null;
    setCartons((prev) =>
      prev.map((c) => {
        if (c.id === cartonId) {
          const variance = Math.abs(actualWeight - c.expectedWeightKg) / c.expectedWeightKg * 100;
          const isMatched = variance <= 1.0;
          updatedCarton = {
            ...c,
            actualWeightKg: actualWeight,
            weightVariancePct: parseFloat(variance.toFixed(2)),
            visionStatus: isMatched ? 'Verified' : 'Mismatch',
            sealedAt: isMatched ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
          };
          return updatedCarton;
        }
        return c;
      })
    );
    if (updatedCarton) {
      await updateApiRecord('cartons', cartonId, updatedCarton);
    }
  };

  // Action: Acknowledge Alert
  const acknowledgeAlert = async (alertId: string) => {
    let updatedAlertItem: AlertItem | null = null;
    setAlerts((prev) =>
      prev.map((a) => {
        if (a.id === alertId) {
          updatedAlertItem = {
            ...a,
            status: 'In Progress',
            acknowledgedAt: 'Just now',
          };
          return updatedAlertItem;
        }
        return a;
      })
    );
    if (updatedAlertItem) {
      await updateApiRecord('alerts', alertId, updatedAlertItem);
    }
  };

  // Action: Resolve Alert
  const resolveAlert = async (alertId: string) => {
    let updatedAlertItem: AlertItem | null = null;
    setAlerts((prev) =>
      prev.map((a) => {
        if (a.id === alertId) {
          updatedAlertItem = {
            ...a,
            status: 'Resolved',
            resolvedAt: 'Just now',
          };
          return updatedAlertItem;
        }
        return a;
      })
    );
    if (updatedAlertItem) {
      await updateApiRecord('alerts', alertId, updatedAlertItem);
    }
  };

  // Action: Add Master Client
  const addClient = async (clientData: Omit<ClientCompany, 'id'>) => {
    const newClient: ClientCompany = {
      ...clientData,
      id: `cli-${Date.now()}`,
    };
    setClients((prev) => [...prev, newClient]);
    await createApiRecord('clients', newClient);
  };

  // Action: Update Master Client
  const updateClient = async (updatedClient: ClientCompany) => {
    setClients((prev) => prev.map((c) => (c.id === updatedClient.id ? updatedClient : c)));
    await updateApiRecord('clients', updatedClient.id, updatedClient);
  };

  // Action: Delete Master Client
  const deleteClient = async (clientId: string) => {
    setClients((prev) => prev.filter((c) => c.id !== clientId));
    await deleteApiRecord('clients', clientId);
  };

  // Action: Add Master SKU
  const addSku = async (skuData: Omit<SkuItem, 'id'>) => {
    const newSku: SkuItem = {
      ...skuData,
      id: `sku-${Date.now()}`,
    };
    setSkus((prev) => [...prev, newSku]);
    await createApiRecord('skus', newSku);
  };

  // Action: Update Master SKU
  const updateSku = async (updatedSku: SkuItem) => {
    setSkus((prev) => prev.map((s) => (s.id === updatedSku.id ? updatedSku : s)));
    await updateApiRecord('skus', updatedSku.id, updatedSku);
  };

  // Action: Delete Master SKU
  const deleteSku = async (skuId: string) => {
    setSkus((prev) => prev.filter((s) => s.id !== skuId));
    await deleteApiRecord('skus', skuId);
  };

  // Action: Update Location Bin
  const updateLocation = async (updatedLoc: LocationNode) => {
    setLocations((prev) => prev.map((l) => (l.id === updatedLoc.id ? updatedLoc : l)));
    await updateApiRecord('locations', updatedLoc.id, updatedLoc);
  };

  // Action: Delete Location Bin
  const deleteLocation = async (locId: string) => {
    setLocations((prev) => prev.filter((l) => l.id !== locId));
    await deleteApiRecord('locations', locId);
  };

  // Action: Update Driver
  const updateDriver = async (updatedDriver: DriverItem) => {
    setDrivers((prev) => prev.map((d) => (d.id === updatedDriver.id ? updatedDriver : d)));
    await updateApiRecord('drivers', updatedDriver.id, updatedDriver);
  };

  // Action: Delete Driver
  const deleteDriver = async (driverId: string) => {
    setDrivers((prev) => prev.filter((d) => d.id !== driverId));
    await deleteApiRecord('drivers', driverId);
  };

  // Action: Update User Profile
  const updateUser = async (updatedUser: UserProfile) => {
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    await updateApiRecord('users', updatedUser.id, updatedUser);
  };

  // Action: Delete User Profile
  const deleteUser = async (userId: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    await deleteApiRecord('users', userId);
  };

  // Action: Send Cycle Count Task
  const sendCountTask = async (varianceId: string, assignedTo: string) => {
    let updatedItem: CycleCountVariance | null = null;
    setCycleVariances((prev) =>
      prev.map((v) => {
        if (v.id === varianceId) {
          updatedItem = {
            ...v,
            assignedTo,
            status: 'Count Task Sent',
          };
          return updatedItem;
        }
        return v;
      })
    );
    if (updatedItem) {
      await updateApiRecord('cycleVariances', varianceId, updatedItem);
    }
  };

  // Action: Update Cycle Variance / Reconcile
  const updateCycleVariance = async (updatedVariance: CycleCountVariance) => {
    setCycleVariances((prev) => prev.map((v) => (v.id === updatedVariance.id ? updatedVariance : v)));
    await updateApiRecord('cycleVariances', updatedVariance.id, updatedVariance);
  };

  return (
    <WmsContext.Provider
      value={{
        isAuthenticated,
        login,
        logout,
        currentSite,
        setCurrentSite,
        currentUser,
        setCurrentRole,
        userSettings,
        updateUserSettings,
        isSettingsOpen,
        setIsSettingsOpen,
        activeModuleId,
        setActiveModuleId,
        liveSimulation,
        setLiveSimulation,
        clients,
        skus,
        fuas,
        grns,
        putawayTasks,
        dispatches,
        calendarTasks,
        waves,
        orders,
        pickTasks,
        cartons,
        cycleVariances,
        sensors,
        rfidEvents,
        cameras,
        anprLogs,
        alerts,
        insights,
        locations,
        equipments,
        transports,
        drivers,
        regions,
        receptionDocs,
        cargoTypes,
        integrations,
        users,
        addCalendarTask,
        updateCalendarTask,
        deleteCalendarTask,
        addGrn,
        confirmGrn,
        confirmPutawayTask,
        confirmPutawayTaskWithOverride,
        splitLpn,
        splitLot,
        mergeLots,
        addEquipment,
        updateEquipment,
        deleteEquipment,
        releaseWave,
        startPickWave,
        completeWave,
        confirmPickTask,
        packCarton,
        generateEwayBill,
        gateOutDispatch,
        acknowledgeAlert,
        resolveAlert,
        addClient,
        updateClient,
        deleteClient,
        addSku,
        updateSku,
        deleteSku,
        updateLocation,
        deleteLocation,
        updateDriver,
        deleteDriver,
        updateUser,
        deleteUser,
        addDispatch,
        toggleFuaQcHold,
        sendCountTask,
        updateCycleVariance,
      }}
    >
      {children}
    </WmsContext.Provider>
  );
};

export const useWms = () => {
  const context = useContext(WmsContext);
  if (!context) throw new Error('useWms must be used within a WmsProvider');
  return context;
};
