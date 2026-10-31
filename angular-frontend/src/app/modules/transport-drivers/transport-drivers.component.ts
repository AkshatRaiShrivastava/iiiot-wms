import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { TransportCompany, DriverItem, EquipmentItem, SiteName } from '../../core/models/wms.types';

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
  equipStatusFilter: 'ALL' | 'Active' | 'Maintenance' | 'Inactive' = 'ALL';
  equipTypeFilter = 'ALL';
  equipSortColumn: string = 'code';
  equipSortDirection: 'asc' | 'desc' = 'asc';
  showEquipFilterPopover = false;

  // Carriers Search, Filter & Sort
  transportSearchTerm = '';
  transportStatusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  showTransportFilterPopover = false;
  transportSortColumn: string = 'name';
  transportSortDirection: 'asc' | 'desc' = 'asc';

  // Drivers Search, Filter & Sort
  driverSearchTerm = '';
  driverStatusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  driverCompanyFilter = 'ALL';
  showDriverFilterPopover = false;
  driverSortColumn: string = 'name';
  driverSortDirection: 'asc' | 'desc' = 'asc';

  // Driver Modal State
  selectedDriver: DriverItem | null = null;
  driverName = '';
  driverLicense = '';
  transportCompanyId = '';

  // Equipment Modal State
  selectedEquipment: EquipmentItem | null = null;
  showEquipModal = false;
  equipCode = '';
  equipName = '';
  equipType: EquipmentItem['type'] = 'Reach Truck';
  capacityKg = 1600;
  equipStatus: 'Active' | 'Maintenance' | 'Inactive' = 'Active';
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
    this.siteEquipments = this.wmsService.equipments.filter((e) => e.site === this.currentSite);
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

  setEquipStatusFilter(status: 'ALL' | 'Active' | 'Maintenance' | 'Inactive'): void {
    this.equipStatusFilter = status;
  }

  setEquipTypeFilter(type: string): void {
    this.equipTypeFilter = type;
  }

  resetEquipFilters(): void {
    this.equipStatusFilter = 'ALL';
    this.equipTypeFilter = 'ALL';
    this.equipSearchTerm = '';
  }

  get activeEquipCount(): number {
    return this.siteEquipments.filter((e) => e.status === 'Active').length;
  }

  get maintenanceEquipCount(): number {
    return this.siteEquipments.filter((e) => e.status === 'Maintenance').length;
  }

  get inactiveEquipCount(): number {
    return this.siteEquipments.filter((e) => e.status === 'Inactive').length;
  }

  get uniqueEquipTypes(): string[] {
    return ['ALL', ...Array.from(new Set(this.siteEquipments.map((e) => e.type).filter(Boolean)))];
  }

  get activeEquipFiltersCount(): number {
    let count = 0;
    if (this.equipStatusFilter !== 'ALL') count++;
    if (this.equipTypeFilter !== 'ALL') count++;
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

    if (this.equipSearchTerm.trim()) {
      const q = this.equipSearchTerm.toLowerCase();
      list = list.filter(
        (e) =>
          (e.code && e.code.toLowerCase().includes(q)) ||
          (e.name && e.name.toLowerCase().includes(q)) ||
          (e.type && e.type.toLowerCase().includes(q)) ||
          (e.assignedOperator && e.assignedOperator.toLowerCase().includes(q)) ||
          (e.status && e.status.toLowerCase().includes(q)) ||
          (e.capacityKg && e.capacityKg.toString().includes(q))
      );
    }

    return list.sort((a, b) => {
      let valA: any = (a as any)[this.equipSortColumn] ?? '';
      let valB: any = (b as any)[this.equipSortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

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

  resetTransportFilters(): void {
    this.transportStatusFilter = 'ALL';
    this.transportSearchTerm = '';
  }

  get activeTransportFiltersCount(): number {
    return this.transportStatusFilter !== 'ALL' ? 1 : 0;
  }

  get activeTransportsCount(): number {
    return this.transports.filter((t) => t.status === 'Active').length;
  }

  get inactiveTransportsCount(): number {
    return this.transports.filter((t) => t.status === 'Inactive').length;
  }

  get filteredTransports(): TransportCompany[] {
    let list = [...this.transports];

    if (this.transportStatusFilter !== 'ALL') {
      list = list.filter((t) => t.status === this.transportStatusFilter);
    }

    if (this.transportSearchTerm.trim()) {
      const q = this.transportSearchTerm.toLowerCase();
      list = list.filter(
        (t) =>
          (t.name && t.name.toLowerCase().includes(q)) ||
          (t.gstin && t.gstin.toLowerCase().includes(q)) ||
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
          (d.name && d.name.toLowerCase().includes(q)) ||
          (d.license && d.license.toLowerCase().includes(q)) ||
          (d.transportCompanyName && d.transportCompanyName.toLowerCase().includes(q)) ||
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
  openEditDriver(driver: DriverItem): void {
    this.selectedDriver = driver;
    this.driverName = driver.name;
    this.driverLicense = driver.license;
    this.transportCompanyId = driver.transportCompanyId;
  }

  onSaveDriver(): void {
    if (!this.selectedDriver) return;
    const transportObj = this.transports.find((t) => t.id === this.transportCompanyId);
    this.wmsService.updateDriver({
      ...this.selectedDriver,
      name: this.driverName,
      license: this.driverLicense,
      transportCompanyId: this.transportCompanyId,
      transportCompanyName: transportObj ? transportObj.name : this.selectedDriver.transportCompanyName,
    });
    this.selectedDriver = null;
  }

  onDeleteDriver(id: string): void {
    if (confirm('Are you sure you want to delete this registered driver?')) {
      this.wmsService.deleteDriver(id);
      this.selectedDriver = null;
    }
  }

  // Equipment Handlers
  openAddEquipment(): void {
    this.selectedEquipment = null;
    this.equipCode = `RT-0${this.siteEquipments.length + 1}`;
    this.equipName = '';
    this.equipType = 'Reach Truck';
    this.capacityKg = 1600;
    this.equipStatus = 'Active';
    this.assignedOperator = '';
    this.showEquipModal = true;
  }

  openEditEquipment(equip: EquipmentItem): void {
    this.selectedEquipment = equip;
    this.equipCode = equip.code;
    this.equipName = equip.name;
    this.equipType = equip.type;
    this.capacityKg = equip.capacityKg;
    this.equipStatus = equip.status;
    this.assignedOperator = equip.assignedOperator || '';
    this.showEquipModal = true;
  }

  onSaveEquipment(): void {
    if (this.selectedEquipment) {
      this.wmsService.updateEquipment({
        ...this.selectedEquipment,
        code: this.equipCode,
        name: this.equipName,
        type: this.equipType,
        capacityKg: this.capacityKg,
        status: this.equipStatus,
        assignedOperator: this.assignedOperator,
      });
    } else {
      this.wmsService.addEquipment({
        code: this.equipCode,
        name: this.equipName,
        type: this.equipType,
        capacityKg: this.capacityKg,
        status: this.equipStatus,
        assignedOperator: this.assignedOperator,
        site: this.currentSite,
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
