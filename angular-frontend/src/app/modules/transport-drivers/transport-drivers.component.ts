import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { TransportCompany, DriverItem, EquipmentItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-transport-drivers',
  standalone: false,
  templateUrl: './transport-drivers.component.html',
  styleUrl: './transport-drivers.component.css',
})
export class TransportDriversComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  transports: TransportCompany[] = [];
  drivers: DriverItem[] = [];
  equipments: EquipmentItem[] = [];
  siteEquipments: EquipmentItem[] = [];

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
