import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SiteName, UserProfile } from '../../core/models/wms.types';

@Component({
  selector: 'app-topbar',
  standalone: false,
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.css',
})
export class TopbarComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  activeModuleId = 1;
  activeModuleName = 'Control Tower Dashboard';
  simulationActive = true;
  openAlertCount = 0;
  currentUser: UserProfile | null = null;
  showUserDropdown = false;

  private moduleNames: Record<number, string> = {
    1: 'Control Tower Operations Dashboard',
    2: 'Dock Calendar & Vehicle Appointment Scheduling',
    3: 'Inbound Gate Receiving & GRN Verification',
    4: 'Receiving Inspection & Directed Putaway Tasks',
    5: 'Storage Units (Functional Units of Allocation)',
    6: 'Outbound Dispatch Gate & Yard Operations',
    7: 'Inventory Search & Bin Location Visibility',
    8: 'Order Processing & Wave Planning Engine',
    9: 'Picking Tasks & Pack Verification Camera',
    10: 'Cycle Counting & Scale Variance Audit',
    11: 'IoT Sensor Telemetry & MQTT Monitor',
    12: 'Video Analytics & ANPR License Plate Watch',
    13: 'Analytics & AI Predictive Insights Engine',
    14: 'Alert Center & SLA Escalation Matrix',
    15: 'Client Companies & Depositor Master',
    16: 'Product Catalog / SKU Master Registry',
    17: 'Locations & Bin Hierarchy Setup',
    18: 'Transport Carriers & Drivers Registry',
    19: 'System Reports & Regulatory FSSAI Export',
    20: 'Users & Role-Based Access Control (RBAC)',
    21: 'System Global Configurations',
    22: 'Integration Hub & REST/EDI Connectors',
    23: 'Master Setup Engine & 24-Screen Suite',
    24: 'Warehouse Control Board & Fleet Monitor',
  };

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => (this.currentSite = s));
    this.wmsService.currentUser$.subscribe((u) => (this.currentUser = u));
    this.wmsService.activeModuleId$.subscribe((id) => {
      this.activeModuleId = id;
      this.activeModuleName = this.moduleNames[id] || 'Control Tower Operations';
    });
    this.wmsService.liveSimulation$.subscribe((sim) => (this.simulationActive = sim));
    this.wmsService.alerts$.subscribe((alerts) => {
      this.openAlertCount = alerts.filter((a) => a.status === 'Open').length;
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-profile-wrapper')) {
      this.showUserDropdown = false;
    }
  }

  toggleUserDropdown(event?: Event): void {
    if (event) event.stopPropagation();
    this.showUserDropdown = !this.showUserDropdown;
  }

  toggleSimulation(): void {
    this.wmsService.setLiveSimulation(!this.simulationActive);
  }

  openAlertsModule(): void {
    this.wmsService.setActiveModuleId(14);
  }

  openSettingsModal(): void {
    this.wmsService.setIsSettingsOpen(true);
    this.showUserDropdown = false;
  }

  navigateToRbac(): void {
    this.wmsService.setActiveModuleId(20);
    this.showUserDropdown = false;
  }

  onLogout(): void {
    this.showUserDropdown = false;
    this.wmsService.logout();
  }
}
