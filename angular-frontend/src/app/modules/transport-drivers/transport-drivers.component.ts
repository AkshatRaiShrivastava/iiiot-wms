import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { TransportCompany, DriverItem, EquipmentItem, SiteName } from '../../core/models/wms.types';
import { isValidPhone, isValidDriverLicense } from '../../core/utils/validation.utils';

@Component({
  selector: 'app-transport-drivers',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
  ],
  templateUrl: './transport-drivers.component.html',
  styleUrl: './transport-drivers.component.css',
})
export class TransportDriversComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  transports: TransportCompany[] = [];
  drivers: DriverItem[] = [];
  equipments: EquipmentItem[] = [];
  siteEquipments: EquipmentItem[] = [];

  // Machinery Search, Filter & Sort State
  equipSearchTerm = '';
  equipStatusFilter: string = 'ALL';
  equipTypeFilter = 'ALL';
  equipWarehouseFilter = 'ALL';
  equipSortColumn: string = 'code';
  equipSortDirection: 'asc' | 'desc' = 'asc';
  showEquipFilterPopover = false;

  // Equipment Modal Form State
  equipMakeModel = '';
  equipWarehouseCode = 'WH-BHW';
  equipEngineHours: number | null = null;
  equipServiceIntervalHrs: number | null = null;
  equipLastServiceDate = '';
  equipHoursToNextService: number | null = null;
  equipVoltageV: number | null = null;
  equipPowerSource = '';
  equipBatteryPct: number | null = null;
  equipTelematicsId = '';
  equipBleTag = '';

  // Carriers Search, Filter & Sort
  transportSearchTerm = '';
  transportStatusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  transportStateFilter = 'ALL';
  transportServiceFilter = 'ALL';
  transportCargoFilter = 'ALL';
  transportApiFilter = 'ALL';
  showTransportFilterPopover = false;
  transportSortColumn: string = 'id';
  transportSortDirection: 'asc' | 'desc' = 'asc';

  // Transporter Modal State
  selectedTransport: TransportCompany | null = null;
  showTransportModal = false;
  transportId = '';
  transportName = '';
  transportGstin = '';
  transportState = '';
  transportServiceType = 'Reefer FTL';
  transportCargoType = 'Third-Party Carrier';
  transportApiIntegration = 'N';
  transportPhone = '';
  transportStatus: 'Active' | 'Inactive' = 'Active';

  // Drivers Search, Filter & Sort
  driverSearchTerm = '';
  driverStatusFilter: string = 'ALL';
  driverCompanyFilter = 'ALL';
  showDriverFilterPopover = false;
  driverSortColumn: string = 'id';
  driverSortDirection: 'asc' | 'desc' = 'asc';

  // Driver Modal State
  selectedDriver: DriverItem | null = null;
  showDriverModal = false;
  driverId = '';
  driverName = '';
  driverLicense = '';
  transportCompanyId = '';
  driverLicenseExpiry = '';
  driverHazmat = 'N';
  driverMobile = '';
  driverAppEnabled = 'Y';
  driverStatus = 'Active';

  // Equipment Modal State
  selectedEquipment: EquipmentItem | null = null;
  showEquipModal = false;
  equipCode = '';
  equipName = '';
  equipType: string = 'Forklift (Electric Counterbalance)';
  capacityKg = 1600;
  equipStatus: string = 'In Service';
  assignedOperator = '';

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.transports$.subscribe((t) => (this.transports = t));
    this.wmsService.drivers$.subscribe((d) => (this.drivers = d));
    this.wmsService.equipments$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteEquipments = this.wmsService.equipments;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.filter-popover-container')) {
      this.showEquipFilterPopover = false;
      this.showTransportFilterPopover = false;
      this.showDriverFilterPopover = false;
    }
  }

  // --- Machinery Filter & Sort Methods ---
  toggleEquipFilterPopover(): void {
    this.showEquipFilterPopover = !this.showEquipFilterPopover;
    if (this.showEquipFilterPopover) {
      this.showTransportFilterPopover = false;
      this.showDriverFilterPopover = false;
    }
  }

  setEquipStatusFilter(status: string): void {
    this.equipStatusFilter = status;
  }

  setEquipTypeFilter(type: string): void {
    this.equipTypeFilter = type;
  }

  setEquipWarehouseFilter(wh: string): void {
    this.equipWarehouseFilter = wh;
  }

  resetEquipFilters(): void {
    this.equipStatusFilter = 'ALL';
    this.equipTypeFilter = 'ALL';
    this.equipWarehouseFilter = 'ALL';
    this.equipSearchTerm = '';
  }

  get inServiceEquipCount(): number {
    return this.siteEquipments.filter((e) => e.status && e.status.includes('In Service')).length;
  }

  get overdueEquipCount(): number {
    return this.siteEquipments.filter((e) => (e.status && e.status.includes('Overdue')) || (e.hoursToNextService !== null && e.hoursToNextService !== undefined && e.hoursToNextService < 0)).length;
  }

  get chargingOrFaultEquipCount(): number {
    return this.siteEquipments.filter((e) => e.status && (e.status.includes('Charging') || e.status.includes('Fault'))).length;
  }

  get uniqueEquipTypes(): string[] {
    return ['ALL', ...Array.from(new Set(this.siteEquipments.map((e) => e.type).filter(Boolean)))];
  }

  get uniqueWarehouseCodes(): string[] {
    return ['ALL', ...Array.from(new Set(this.siteEquipments.map((e) => e.warehouseCode).filter(Boolean) as string[]))];
  }

  get activeEquipFiltersCount(): number {
    let count = 0;
    if (this.equipStatusFilter !== 'ALL') count++;
    if (this.equipTypeFilter !== 'ALL') count++;
    if (this.equipWarehouseFilter !== 'ALL') count++;
    return count;
  }

  get filteredEquipments(): EquipmentItem[] {
    let list = [...this.siteEquipments];

    if (this.equipStatusFilter !== 'ALL') {
      list = list.filter((e) => e.status === this.equipStatusFilter);
    }

    if (this.equipTypeFilter !== 'ALL') {
      list = list.filter((e) => e.type === this.equipTypeFilter);
    }

    if (this.equipWarehouseFilter !== 'ALL') {
      list = list.filter((e) => e.warehouseCode === this.equipWarehouseFilter || e.site?.includes(this.equipWarehouseFilter));
    }

    if (this.equipSearchTerm.trim()) {
      const q = this.equipSearchTerm.toLowerCase();
      list = list.filter(
        (e) =>
          (e.code && e.code.toLowerCase().includes(q)) ||
          (e.name && e.name.toLowerCase().includes(q)) ||
          (e.type && e.type.toLowerCase().includes(q)) ||
          (e.makeModel && e.makeModel.toLowerCase().includes(q)) ||
          (e.warehouseCode && e.warehouseCode.toLowerCase().includes(q)) ||
          (e.powerSource && e.powerSource.toLowerCase().includes(q)) ||
          (e.telematicsId && e.telematicsId.toLowerCase().includes(q)) ||
          (e.bleTag && e.bleTag.toLowerCase().includes(q)) ||
          (e.status && e.status.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => {
      let valA: any = (a as any)[this.equipSortColumn] ?? '';
      let valB: any = (b as any)[this.equipSortColumn] ?? '';

      if (typeof valA === 'number' && typeof valB === 'number') {
        return this.equipSortDirection === 'asc' ? valA - valB : valB - valA;
      }

      valA = (valA || '').toString().toLowerCase();
      valB = (valB || '').toString().toLowerCase();

      if (valA < valB) return this.equipSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.equipSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleEquipSort(column: string): void {
    if (this.equipSortColumn === column) {
      this.equipSortDirection = this.equipSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.equipSortColumn = column;
      this.equipSortDirection = 'asc';
    }
  }

  getEquipSortIcon(column: string): string {
    if (this.equipSortColumn !== column) return '⇅';
    return this.equipSortDirection === 'asc' ? '▲' : '▼';
  }

  // --- Transports Filter & Sort Methods ---
  toggleTransportFilterPopover(): void {
    this.showTransportFilterPopover = !this.showTransportFilterPopover;
    if (this.showTransportFilterPopover) {
      this.showEquipFilterPopover = false;
      this.showDriverFilterPopover = false;
    }
  }

  setTransportStatusFilter(status: 'ALL' | 'Active' | 'Inactive'): void {
    this.transportStatusFilter = status;
  }

  setTransportStateFilter(state: string): void {
    this.transportStateFilter = state;
  }

  setTransportServiceFilter(service: string): void {
    this.transportServiceFilter = service;
  }

  setTransportCargoFilter(cargo: string): void {
    this.transportCargoFilter = cargo;
  }

  setTransportApiFilter(api: string): void {
    this.transportApiFilter = api;
  }

  resetTransportFilters(): void {
    this.transportStatusFilter = 'ALL';
    this.transportStateFilter = 'ALL';
    this.transportServiceFilter = 'ALL';
    this.transportCargoFilter = 'ALL';
    this.transportApiFilter = 'ALL';
    this.transportSearchTerm = '';
  }

  get activeTransportFiltersCount(): number {
    let count = 0;
    if (this.transportStatusFilter !== 'ALL') count++;
    if (this.transportStateFilter !== 'ALL') count++;
    if (this.transportServiceFilter !== 'ALL') count++;
    if (this.transportCargoFilter !== 'ALL') count++;
    if (this.transportApiFilter !== 'ALL') count++;
    return count;
  }

  get activeTransportsCount(): number {
    return this.transports.filter((t) => t.status === 'Active').length;
  }

  get inactiveTransportsCount(): number {
    return this.transports.filter((t) => t.status === 'Inactive').length;
  }

  get uniqueTransportStates(): string[] {
    return ['ALL', ...Array.from(new Set(this.transports.map((t) => t.state).filter(Boolean))) as string[]];
  }

  get uniqueTransportServices(): string[] {
    return ['ALL', ...Array.from(new Set(this.transports.map((t) => t.serviceType).filter(Boolean))) as string[]];
  }

  get uniqueTransportCargoTypes(): string[] {
    return ['ALL', ...Array.from(new Set(this.transports.map((t) => t.cargoTransportType).filter(Boolean))) as string[]];
  }

  get filteredTransports(): TransportCompany[] {
    let list = [...this.transports];

    if (this.transportStatusFilter !== 'ALL') {
      list = list.filter((t) => t.status === this.transportStatusFilter);
    }

    if (this.transportStateFilter !== 'ALL') {
      list = list.filter((t) => t.state === this.transportStateFilter);
    }

    if (this.transportServiceFilter !== 'ALL') {
      list = list.filter((t) => t.serviceType === this.transportServiceFilter);
    }

    if (this.transportCargoFilter !== 'ALL') {
      list = list.filter((t) => t.cargoTransportType === this.transportCargoFilter);
    }

    if (this.transportApiFilter !== 'ALL') {
      if (this.transportApiFilter === 'API_ENABLED') {
        list = list.filter((t) => t.apiIntegration && t.apiIntegration !== 'N');
      } else if (this.transportApiFilter === 'NO_API') {
        list = list.filter((t) => !t.apiIntegration || t.apiIntegration === 'N');
      }
    }

    if (this.transportSearchTerm.trim()) {
      const q = this.transportSearchTerm.toLowerCase();
      list = list.filter(
        (t) =>
          (t.id && t.id.toLowerCase().includes(q)) ||
          (t.name && t.name.toLowerCase().includes(q)) ||
          (t.gstin && t.gstin.toLowerCase().includes(q)) ||
          ((t as any).state && (t as any).state.toLowerCase().includes(q)) ||
          ((t as any).serviceType && (t as any).serviceType.toLowerCase().includes(q)) ||
          ((t as any).cargoTransportType && (t as any).cargoTransportType.toLowerCase().includes(q)) ||
          ((t as any).apiIntegration && (t as any).apiIntegration.toLowerCase().includes(q)) ||
          (t.phone && t.phone.toLowerCase().includes(q)) ||
          (t.status && t.status.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => {
      let valA: any = (a as any)[this.transportSortColumn] ?? '';
      let valB: any = (b as any)[this.transportSortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.transportSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.transportSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // --- Transporter Modal Operations ---
  openAddTransport(): void {
    this.selectedTransport = null;
    const nextNum = this.transports.length + 1;
    this.transportId = `TR${String(nextNum).padStart(3, '0')}`;
    this.transportName = '';
    this.transportGstin = '';
    this.transportState = 'Maharashtra';
    this.transportServiceType = 'Reefer FTL';
    this.transportCargoType = 'Third-Party Carrier';
    this.transportApiIntegration = 'N';
    this.transportPhone = '';
    this.transportStatus = 'Active';
    this.showTransportModal = true;
  }

  openEditTransport(t: TransportCompany): void {
    this.selectedTransport = t;
    this.transportId = t.id;
    this.transportName = t.name;
    this.transportGstin = t.gstin;
    this.transportState = t.state || '';
    this.transportServiceType = t.serviceType || 'Reefer FTL';
    this.transportCargoType = t.cargoTransportType || 'Third-Party Carrier';
    this.transportApiIntegration = t.apiIntegration || 'N';
    this.transportPhone = t.phone || '';
    this.transportStatus = (t.status as 'Active' | 'Inactive') || 'Active';
    this.showTransportModal = true;
  }

  onSaveTransport(): void {
    if (!this.transportName.trim()) {
      alert('Transporter Name is required.');
      return;
    }
    if (this.transportPhone && this.transportPhone.trim() && !isValidPhone(this.transportPhone)) {
      alert("Reject: 'Invalid phone number'");
      return;
    }

    const payload: TransportCompany = {
      id: this.transportId,
      name: this.transportName.trim(),
      gstin: this.transportGstin.trim(),
      state: this.transportState.trim(),
      serviceType: this.transportServiceType,
      cargoTransportType: this.transportCargoType,
      apiIntegration: this.transportApiIntegration.trim(),
      phone: this.transportPhone.trim(),
      status: this.transportStatus,
    };

    if (this.selectedTransport) {
      this.wmsService.updateTransport(payload);
    } else {
      this.wmsService.addTransport(payload);
    }
    this.showTransportModal = false;
  }

  onDeleteTransport(id: string): void {
    if (confirm(`Are you sure you want to delete transporter ${id}?`)) {
      this.wmsService.deleteTransport(id);
    }
  }

  toggleTransportSort(column: string): void {
    if (this.transportSortColumn === column) {
      this.transportSortDirection = this.transportSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.transportSortColumn = column;
      this.transportSortDirection = 'asc';
    }
  }

  getTransportSortIcon(column: string): string {
    if (this.transportSortColumn !== column) return '⇅';
    return this.transportSortDirection === 'asc' ? '▲' : '▼';
  }

  // --- Drivers Filter & Sort Methods ---
  toggleDriverFilterPopover(): void {
    this.showDriverFilterPopover = !this.showDriverFilterPopover;
    if (this.showDriverFilterPopover) {
      this.showEquipFilterPopover = false;
      this.showTransportFilterPopover = false;
    }
  }

  setDriverStatusFilter(status: 'ALL' | 'Active' | 'Inactive'): void {
    this.driverStatusFilter = status;
  }

  setDriverCompanyFilter(company: string): void {
    this.driverCompanyFilter = company;
  }

  resetDriverFilters(): void {
    this.driverStatusFilter = 'ALL';
    this.driverCompanyFilter = 'ALL';
    this.driverSearchTerm = '';
  }

  get activeDriverFiltersCount(): number {
    let count = 0;
    if (this.driverStatusFilter !== 'ALL') count++;
    if (this.driverCompanyFilter !== 'ALL') count++;
    return count;
  }

  get activeDriversCount(): number {
    return this.drivers.filter((d) => d.status === 'Active').length;
  }

  get inactiveDriversCount(): number {
    return this.drivers.filter((d) => d.status === 'Inactive').length;
  }

  get uniqueDriverCompanies(): string[] {
    const carrierNames = new Set<string>();
    this.transports.forEach((t) => {
      if (t.name) carrierNames.add(t.name);
    });
    this.drivers.forEach((d) => {
      if (d.transportCompanyName) carrierNames.add(d.transportCompanyName);
    });
    return ['ALL', ...Array.from(carrierNames)];
  }

  get filteredDrivers(): DriverItem[] {
    let list = [...this.drivers];

    if (this.driverStatusFilter !== 'ALL') {
      list = list.filter((d) => d.status === this.driverStatusFilter);
    }

    if (this.driverCompanyFilter !== 'ALL') {
      list = list.filter((d) => d.transportCompanyName === this.driverCompanyFilter);
    }

    if (this.driverSearchTerm.trim()) {
      const q = this.driverSearchTerm.toLowerCase();
      list = list.filter(
        (d) =>
          (d.id && d.id.toLowerCase().includes(q)) ||
          (d.name && d.name.toLowerCase().includes(q)) ||
          (d.license && d.license.toLowerCase().includes(q)) ||
          (d.transportCompanyId && d.transportCompanyId.toLowerCase().includes(q)) ||
          (d.transportCompanyName && d.transportCompanyName.toLowerCase().includes(q)) ||
          (d.licenseExpiry && d.licenseExpiry.toLowerCase().includes(q)) ||
          (d.hazmatEndorsement && d.hazmatEndorsement.toLowerCase().includes(q)) ||
          (d.mobile && d.mobile.toLowerCase().includes(q)) ||
          (d.driverAppEnabled && d.driverAppEnabled.toLowerCase().includes(q)) ||
          (d.status && d.status.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => {
      let valA: any = (a as any)[this.driverSortColumn] ?? '';
      let valB: any = (b as any)[this.driverSortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.driverSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.driverSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleDriverSort(column: string): void {
    if (this.driverSortColumn === column) {
      this.driverSortDirection = this.driverSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.driverSortColumn = column;
      this.driverSortDirection = 'asc';
    }
  }

  getDriverSortIcon(column: string): string {
    if (this.driverSortColumn !== column) return '⇅';
    return this.driverSortDirection === 'asc' ? '▲' : '▼';
  }

  // Driver Handlers
  openAddDriver(): void {
    this.selectedDriver = null;
    const nextNum = this.drivers.length + 1;
    this.driverId = `DRV${String(nextNum).padStart(3, '0')}`;
    this.driverName = '';
    this.driverLicense = '';
    this.transportCompanyId = this.transports.length > 0 ? this.transports[0].id : 'TR001';
    this.driverLicenseExpiry = '31-Dec-2040';
    this.driverHazmat = 'N';
    this.driverMobile = '';
    this.driverAppEnabled = 'Y';
    this.driverStatus = 'Active';
    this.showDriverModal = true;
  }

  openEditDriver(driver: DriverItem): void {
    this.selectedDriver = driver;
    this.driverId = driver.id;
    this.driverName = driver.name;
    this.driverLicense = driver.license;
    this.transportCompanyId = driver.transportCompanyId || (this.transports.find(t => t.name === driver.transportCompanyName)?.id || '');
    this.driverLicenseExpiry = driver.licenseExpiry || '';
    this.driverHazmat = driver.hazmatEndorsement || 'N';
    this.driverMobile = driver.mobile || '';
    this.driverAppEnabled = driver.driverAppEnabled || 'Y';
    this.driverStatus = driver.status || 'Active';
    this.showDriverModal = true;
  }

  onSaveDriver(): void {
    if (!this.driverName.trim()) {
      alert('Driver Name is required.');
      return;
    }
    if (!this.driverLicense.trim()) {
      alert('Driving License Number is required.');
      return;
    }
    if (!isValidDriverLicense(this.driverLicense)) {
      alert("Reject: 'Invalid Driving Licence format (e.g. MH0420240098765)'");
      return;
    }
    if (this.driverMobile && this.driverMobile.trim() && !isValidPhone(this.driverMobile)) {
      alert("Reject: 'Invalid mobile phone number'");
      return;
    }

    const transportObj = this.transports.find((t) => t.id === this.transportCompanyId);
    const transportName = transportObj ? transportObj.name : (this.selectedDriver?.transportCompanyName || 'Bharat Cold Chain Logistics Pvt. Ltd.');

    const payload: DriverItem = {
      id: this.driverId,
      name: this.driverName.trim(),
      transportCompanyId: this.transportCompanyId,
      transportCompanyName: transportName,
      license: this.driverLicense.trim(),
      licenseExpiry: this.driverLicenseExpiry.trim(),
      hazmatEndorsement: this.driverHazmat,
      mobile: this.driverMobile.trim(),
      driverAppEnabled: this.driverAppEnabled,
      status: this.driverStatus,
    };

    if (this.selectedDriver) {
      this.wmsService.updateDriver(payload);
    } else {
      this.wmsService.addDriver(payload);
    }
    this.showDriverModal = false;
    this.selectedDriver = null;
  }

  onDeleteDriver(id: string): void {
    if (confirm('Are you sure you want to delete this registered driver?')) {
      this.wmsService.deleteDriver(id);
      this.showDriverModal = false;
      this.selectedDriver = null;
    }
  }

  // Equipment Handlers
  openAddEquipment(): void {
    this.selectedEquipment = null;
    this.equipCode = `FL-${String(this.siteEquipments.length + 1).padStart(3, '0')}`;
    this.equipName = '';
    this.equipType = 'Forklift (Electric Counterbalance)';
    this.equipMakeModel = '';
    this.equipWarehouseCode = 'WH-BHW';
    this.equipEngineHours = 100;
    this.equipServiceIntervalHrs = 350;
    this.equipLastServiceDate = '01-Jan-2027';
    this.equipHoursToNextService = 250;
    this.equipVoltageV = 48;
    this.equipPowerSource = 'Li-ion 48V 560Ah';
    this.equipBatteryPct = 90;
    this.equipTelematicsId = `TLM-FL-${String(this.siteEquipments.length + 1).padStart(3, '0')}`;
    this.equipBleTag = `BLE-M-${String(this.siteEquipments.length + 1).padStart(3, '0')}`;
    this.capacityKg = 1800;
    this.equipStatus = 'In Service';
    this.assignedOperator = '';
    this.showEquipModal = true;
  }

  openEditEquipment(equip: EquipmentItem): void {
    this.selectedEquipment = equip;
    this.equipCode = equip.code || equip.id;
    this.equipName = equip.name;
    this.equipType = equip.type;
    this.equipMakeModel = equip.makeModel || equip.name;
    this.equipWarehouseCode = equip.warehouseCode || 'WH-BHW';
    this.equipEngineHours = equip.engineHours ?? null;
    this.equipServiceIntervalHrs = equip.serviceIntervalHrs ?? null;
    this.equipLastServiceDate = equip.lastServiceDate || '';
    this.equipHoursToNextService = equip.hoursToNextService ?? null;
    this.equipVoltageV = equip.voltageV ?? null;
    this.equipPowerSource = equip.powerSource || '';
    this.equipBatteryPct = equip.batteryPct ?? null;
    this.equipTelematicsId = equip.telematicsId || '';
    this.equipBleTag = equip.bleTag || '';
    this.capacityKg = equip.capacityKg || 0;
    this.equipStatus = equip.status;
    this.assignedOperator = equip.assignedOperator || '';
    this.showEquipModal = true;
  }

  onSaveEquipment(): void {
    if (this.selectedEquipment) {
      this.wmsService.updateEquipment({
        ...this.selectedEquipment,
        code: this.equipCode,
        name: this.equipMakeModel || this.equipName,
        type: this.equipType,
        makeModel: this.equipMakeModel,
        warehouseCode: this.equipWarehouseCode,
        engineHours: this.equipEngineHours,
        serviceIntervalHrs: this.equipServiceIntervalHrs,
        lastServiceDate: this.equipLastServiceDate,
        hoursToNextService: this.equipHoursToNextService,
        voltageV: this.equipVoltageV,
        powerSource: this.equipPowerSource,
        batteryPct: this.equipBatteryPct,
        telematicsId: this.equipTelematicsId,
        bleTag: this.equipBleTag,
        capacityKg: this.capacityKg,
        status: this.equipStatus,
        assignedOperator: this.assignedOperator,
      });
    } else {
      this.wmsService.addEquipment({
        id: this.equipCode,
        code: this.equipCode,
        name: this.equipMakeModel || this.equipName,
        type: this.equipType,
        makeModel: this.equipMakeModel,
        warehouseCode: this.equipWarehouseCode,
        engineHours: this.equipEngineHours,
        serviceIntervalHrs: this.equipServiceIntervalHrs,
        lastServiceDate: this.equipLastServiceDate,
        hoursToNextService: this.equipHoursToNextService,
        voltageV: this.equipVoltageV,
        powerSource: this.equipPowerSource,
        batteryPct: this.equipBatteryPct,
        telematicsId: this.equipTelematicsId,
        bleTag: this.equipBleTag,
        capacityKg: this.capacityKg,
        status: this.equipStatus,
        assignedOperator: this.assignedOperator,
        site: this.equipWarehouseCode === 'WH-NDA' ? 'CFS Noida' : 'CFS Bhiwandi',
      });
    }
    this.showEquipModal = false;
  }

  onDeleteEquipment(id: string): void {
    if (confirm('Are you sure you want to delete this machinery item?')) {
      this.wmsService.deleteEquipment(id);
    }
  }
}
