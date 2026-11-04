import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { isValidGstStateCode, isValidVehiclePrefix } from '../../core/utils/validation.utils';
import type { RegionConfig, ReceptionDocumentConfig, CargoTypeConfig } from '../../core/models/wms.types';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-system-config',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    ButtonModule,
    DialogModule,
    TagModule,
    InputTextModule,
    TooltipModule,
  ],
  templateUrl: './system-config.component.html',
  styleUrl: './system-config.component.css',
})
export class SystemConfigComponent implements OnInit {
  regions: RegionConfig[] = [];
  receptionDocs: ReceptionDocumentConfig[] = [];
  cargoTypes: CargoTypeConfig[] = [];

  // Search & Filters
  searchQuery: string = '';
  statusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';

  // Modal / Form state
  showModal: boolean = false;
  isEditMode: boolean = false;
  validationError: string = '';
  formModel: Partial<RegionConfig> = {
    country: 'India',
    status: 'Active'
  };

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.regions$.subscribe((r) => (this.regions = r));
    this.wmsService.receptionDocs$.subscribe((d) => (this.receptionDocs = d));
    this.wmsService.cargoTypes$.subscribe((c) => (this.cargoTypes = c));
  }

  get filteredRegions(): RegionConfig[] {
    let list = this.regions;
    if (this.statusFilter !== 'ALL') {
      list = list.filter((r) => r.status === this.statusFilter);
    }
    if (this.searchQuery && this.searchQuery.trim()) {
      const q = this.searchQuery.trim().toLowerCase();
      list = list.filter(
        (r) =>
          (r.id && r.id.toLowerCase().includes(q)) ||
          (r.regionName && r.regionName.toLowerCase().includes(q)) ||
          (r.stateName && r.stateName.toLowerCase().includes(q)) ||
          (r.gstStateCode && r.gstStateCode.toLowerCase().includes(q)) ||
          (r.vehiclePrefix && r.vehiclePrefix.toLowerCase().includes(q)) ||
          (r.country && r.country.toLowerCase().includes(q)) ||
          (r.createdBy && r.createdBy.toLowerCase().includes(q)) ||
          (r.updatedBy && r.updatedBy.toLowerCase().includes(q))
      );
    }
    return list;
  }

  get activeCount(): number {
    return this.regions.filter((r) => r.status === 'Active').length;
  }

  get inactiveCount(): number {
    return this.regions.filter((r) => r.status === 'Inactive').length;
  }

  formatAuditDate(dateStr?: string): string {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  }

  openAddModal(): void {
    this.validationError = '';
    this.isEditMode = false;
    const nextNum = this.regions.length + 1;
    const nextId = `RG${nextNum < 10 ? '0' + nextNum : nextNum}`;
    this.formModel = {
      id: nextId,
      regionName: '',
      stateName: '',
      gstStateCode: '',
      vehiclePrefix: '',
      country: 'India',
      status: 'Active'
    };
    this.showModal = true;
  }

  openEditModal(region: RegionConfig): void {
    this.validationError = '';
    this.isEditMode = true;
    this.formModel = { ...region };
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  async saveRegion(): Promise<void> {
    this.validationError = '';
    if (!this.formModel.id?.trim() || !this.formModel.regionName?.trim() || !this.formModel.gstStateCode?.trim()) {
      this.validationError = 'Please fill in Region ID, State Name, and GST State Code.';
      return;
    }

    const cleanGstCode = this.formModel.gstStateCode.trim().length === 1 ? '0' + this.formModel.gstStateCode.trim() : this.formModel.gstStateCode.trim();
    if (!isValidGstStateCode(cleanGstCode)) {
      this.validationError = 'Invalid GST State Code: Must be a 2-digit official state code between 01 and 38 (e.g. 27 for Maharashtra, 09 for UP, 07 for Delhi).';
      return;
    }

    const cleanVehiclePrefix = (this.formModel.vehiclePrefix || '').trim().toUpperCase();
    if (cleanVehiclePrefix && !isValidVehiclePrefix(cleanVehiclePrefix)) {
      this.validationError = 'Invalid Vehicle Prefix: Must be a valid 2-letter Indian RTO vehicle prefix (e.g. MH, DL, GJ, KA).';
      return;
    }

    const now = new Date().toISOString();
    const currentUser = this.wmsService.currentUser?.username || 'admin.bhiwandi';

    const entity: RegionConfig = {
      id: this.formModel.id.trim().toUpperCase(),
      regionName: this.formModel.regionName.trim(),
      stateName: this.formModel.regionName.trim(),
      gstStateCode: cleanGstCode,
      vehiclePrefix: cleanVehiclePrefix,
      country: this.formModel.country || 'India',
      status: (this.formModel.status as 'Active' | 'Inactive') || 'Active',
      createdBy: this.isEditMode ? (this.formModel.createdBy || currentUser) : currentUser,
      createdAt: this.isEditMode ? (this.formModel.createdAt || now) : now,
      updatedBy: currentUser,
      updatedAt: now
    };

    if (this.isEditMode) {
      await this.wmsService.updateRegion(entity);
    } else {
      await this.wmsService.addRegion(entity);
    }

    this.closeModal();
  }

  async toggleStatus(region: RegionConfig): Promise<void> {
    const updated: RegionConfig = {
      ...region,
      status: region.status === 'Active' ? 'Inactive' : 'Active',
      updatedBy: this.wmsService.currentUser?.username || 'admin.bhiwandi',
      updatedAt: new Date().toISOString()
    };
    await this.wmsService.updateRegion(updated);
  }
}
