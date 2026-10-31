import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';

export interface RootSuperuserItem {
  id: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  isConfigured: boolean;
  configuredAt?: string;
  lastLoginAt?: string;
  securityTokenId?: string;
  status: string;
}

export interface ParentCompanyItem {
  id: string;
  code: string;
  name: string;
  legalName?: string;
  taxId?: string;
  industry?: string;
  country?: string;
  headquarters?: string;
  contactEmail?: string;
  contactPhone?: string;
  status: string;
}

@Component({
  selector: 'app-superuser-governance',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
  ],
  templateUrl: './superuser-governance.component.html',
  styleUrl: './superuser-governance.component.css',
})
export class SuperuserGovernanceComponent implements OnInit {
  activeTab: 'companies' | 'warehouses' | 'treeMap' = 'companies';
  searchQuery = '';

  // Search, Filter & Sort State
  statusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  industryFilter: string = 'ALL';
  facilityTypeFilter: string = 'ALL';
  sortColumn: string = 'code';
  sortDirection: 'asc' | 'desc' = 'asc';
  showFilterPopover = false;

  // 1. SINGLETON ROOT SUPERUSER (ONE ONLY)
  rootSuperuser: RootSuperuserItem = {
    id: 'ROOT-SUPERUSER',
    username: 'root.superuser',
    fullName: 'Vikram Sharma (Super Root)',
    email: 'superuser@cfslogistics.com',
    phone: '+91 98200 88990',
    role: 'Root Global Superuser (Singleton)',
    isConfigured: true,
    configuredAt: '2026-09-18 00:00:00',
    lastLoginAt: '2026-09-18 10:00:00',
    securityTokenId: 'SEC-ROOT-001',
    status: 'Active',
  };

  showRootSuperuserModal = false;
  rootSuperuserForm: Partial<RootSuperuserItem> = {};

  // 2. PARENT COMPANIES (Synced from WmsService)
  parentCompanies: ParentCompanyItem[] = [];

  // 3. CHILD WAREHOUSES (Synced from WmsService Master Setup Organizations)
  warehouses: any[] = [];

  // Modals
  showCompanyModal = false;
  editingCompany: ParentCompanyItem | null = null;
  companyForm: Partial<ParentCompanyItem> = {};

  showWarehouseModal = false;
  editingWarehouse: any = null;
  warehouseForm: any = {};

  // Step Completion Banner Alerts
  lastCompletedStep: number | null = null;

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.parentCompanies$.subscribe((comps) => {
      this.parentCompanies = comps;
    });

    this.wmsService.masterSetupRecords$.subscribe((recs) => {
      if (recs && recs['organizations']) {
        this.warehouses = recs['organizations'];
      }
    });

    this.loadSuperuserBackendData();
  }

  private async loadSuperuserBackendData(): Promise<void> {
    try {
      const apiRoot = await this.wmsService.getApiData<RootSuperuserItem | null>('superuser/root-superuser', null);
      if (apiRoot && apiRoot.id) {
        this.rootSuperuser = apiRoot;
      }
    } catch (err) {
      console.warn('Superuser backend data fallback.', err);
    }
  }

  // --- DAY 0 ONBOARDING & DEMO STATE CONTROLS ---
  resetToDayZero(): void {
    this.wmsService.resetToDayZeroOnboarding();
    this.activeTab = 'companies';
    this.lastCompletedStep = null;
  }

  loadDemoData(): void {
    this.wmsService.loadDemoEnterpriseData();
    this.lastCompletedStep = null;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.filter-popover-container')) {
      this.showFilterPopover = false;
    }
  }

  // --- Filter & Sort Methods ---
  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  setStatusFilter(status: 'ALL' | 'Active' | 'Inactive'): void {
    this.statusFilter = status;
  }

  setIndustryFilter(ind: string): void {
    this.industryFilter = ind;
  }

  setFacilityTypeFilter(type: string): void {
    this.facilityTypeFilter = type;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.industryFilter = 'ALL';
    this.facilityTypeFilter = 'ALL';
    this.searchQuery = '';
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'ALL') count++;
    if (this.industryFilter !== 'ALL') count++;
    if (this.facilityTypeFilter !== 'ALL') count++;
    return count;
  }

  get uniqueIndustries(): string[] {
    return ['ALL', ...Array.from(new Set(this.parentCompanies.map((c) => c.industry).filter(Boolean) as string[]))];
  }

  get uniqueFacilityTypes(): string[] {
    return ['ALL', ...Array.from(new Set(this.warehouses.map((w) => w.type).filter(Boolean) as string[]))];
  }

  get activeCompaniesCount(): number {
    return this.parentCompanies.filter((c) => c.status === 'Active').length;
  }

  get activeWarehousesCount(): number {
    return this.warehouses.filter((w) => (w.status || 'Active') === 'Active').length;
  }

  get filteredParentCompanies(): ParentCompanyItem[] {
    let list = [...this.parentCompanies];
    if (this.statusFilter !== 'ALL') {
      list = list.filter((c) => c.status === this.statusFilter);
    }
    if (this.industryFilter !== 'ALL') {
      list = list.filter((c) => c.industry === this.industryFilter);
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(
        (c) =>
          (c.code && c.code.toLowerCase().includes(q)) ||
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.legalName && c.legalName.toLowerCase().includes(q)) ||
          (c.taxId && c.taxId.toLowerCase().includes(q)) ||
          (c.industry && c.industry.toLowerCase().includes(q)) ||
          (c.headquarters && c.headquarters.toLowerCase().includes(q)) ||
          (c.country && c.country.toLowerCase().includes(q)) ||
          (c.contactEmail && c.contactEmail.toLowerCase().includes(q)) ||
          (c.contactPhone && c.contactPhone.toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => {
      let valA: any = (a as any)[this.sortColumn] ?? '';
      let valB: any = (b as any)[this.sortColumn] ?? '';
      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }
      if (valA < valB) return this.sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  get filteredWarehouses(): any[] {
    let list = [...this.warehouses];
    if (this.statusFilter !== 'ALL') {
      list = list.filter((w) => (w.status || 'Active') === this.statusFilter);
    }
    if (this.facilityTypeFilter !== 'ALL') {
      list = list.filter((w) => w.type === this.facilityTypeFilter);
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(
        (w) =>
          (w.code && w.code.toLowerCase().includes(q)) ||
          (w.name && w.name.toLowerCase().includes(q)) ||
          (w.shortName && w.shortName.toLowerCase().includes(q)) ||
          (w.type && w.type.toLowerCase().includes(q)) ||
          (w.locatorControl && w.locatorControl.toLowerCase().includes(q)) ||
          (w.lpnPrefix && w.lpnPrefix.toLowerCase().includes(q)) ||
          (this.getCompanyName(w.companyId) && this.getCompanyName(w.companyId).toLowerCase().includes(q))
      );
    }
    return list.sort((a, b) => {
      let valA: any = (a as any)[this.sortColumn] ?? '';
      let valB: any = (b as any)[this.sortColumn] ?? '';
      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }
      if (valA < valB) return this.sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return '⇅';
    return this.sortDirection === 'asc' ? '▲' : '▼';
  }

  // --- PROGRESSIVE ONBOARDING PIPELINE FLOW ---
  get isStep1Complete(): boolean {
    return this.parentCompanies.length > 0;
  }

  get isStep2Complete(): boolean {
    return this.isStep1Complete && this.warehouses.length > 0;
  }

  get isStep3Complete(): boolean {
    return this.isStep2Complete;
  }

  get currentSetupStage(): number {
    if (!this.isStep1Complete) return 1;
    if (!this.isStep2Complete) return 2;
    return 3;
  }

  get isEnterpriseSetupCompleted(): boolean {
    return this.isStep3Complete;
  }

  navigateToMasterSetup(): void {
    this.wmsService.setActiveModuleId(23); // Master Setup Engine
  }

  navigateToUserRbac(): void {
    this.wmsService.setActiveModuleId(20); // Users & RBAC
  }

  // --- ROOT SUPERUSER ACTIONS ---
  openEditRootSuperuserModal(): void {
    this.rootSuperuserForm = { ...this.rootSuperuser };
    this.showRootSuperuserModal = true;
  }

  async saveRootSuperuser(): Promise<void> {
    if (!this.rootSuperuserForm.fullName || !this.rootSuperuserForm.email) return;

    this.rootSuperuser.fullName = this.rootSuperuserForm.fullName;
    this.rootSuperuser.email = this.rootSuperuserForm.email;
    this.rootSuperuser.phone = this.rootSuperuserForm.phone || this.rootSuperuser.phone;

    await this.wmsService.updateRootSuperuser(this.rootSuperuser);
    this.showRootSuperuserModal = false;
  }

  // --- PARENT COMPANY MODAL METHODS ---
  openCreateCompanyModal(): void {
    this.editingCompany = null;
    this.companyForm = {
      code: 'CFS-CORP-NEW',
      name: 'New Enterprise Holding Company',
      legalName: 'Enterprise Logistics Pvt Ltd',
      taxId: '27AAACC1234H1Z5',
      industry: 'Cold Chain Logistics',
      country: 'India',
      headquarters: 'Mumbai Financial Center',
      contactEmail: 'admin@enterprise.com',
      contactPhone: '+91 22 5555 0000',
      status: 'Active',
    };
    this.showCompanyModal = true;
  }

  openEditCompanyModal(comp: ParentCompanyItem): void {
    this.editingCompany = comp;
    this.companyForm = { ...comp };
    this.showCompanyModal = true;
  }

  async saveCompany(): Promise<void> {
    if (!this.companyForm.name || !this.companyForm.code) return;

    let targetComp: ParentCompanyItem;
    if (this.editingCompany) {
      Object.assign(this.editingCompany, this.companyForm);
      targetComp = this.editingCompany;
    } else {
      targetComp = {
        id: `COMP-${Math.floor(1000 + Math.random() * 9000)}`,
        code: this.companyForm.code || 'CORP-NEW',
        name: this.companyForm.name || 'New Company',
        legalName: this.companyForm.legalName || '',
        taxId: this.companyForm.taxId || '',
        industry: this.companyForm.industry || 'Logistics',
        country: this.companyForm.country || 'India',
        headquarters: this.companyForm.headquarters || '',
        contactEmail: this.companyForm.contactEmail || '',
        contactPhone: this.companyForm.contactPhone || '',
        status: this.companyForm.status || 'Active',
      };
      this.parentCompanies.unshift(targetComp);
      this.lastCompletedStep = 1;
    }

    await this.wmsService.saveParentCompany(targetComp);
    this.wmsService.setParentCompanies([...this.parentCompanies]);
    this.showCompanyModal = false;
  }

  async deleteCompany(id: string): Promise<void> {
    if (confirm('Are you sure you want to delete this Parent Company entry?')) {
      this.parentCompanies = this.parentCompanies.filter((c) => c.id !== id);
      await this.wmsService.deleteParentCompany(id);
      this.wmsService.setParentCompanies([...this.parentCompanies]);
    }
  }

  // --- CHILD WAREHOUSE MODAL METHODS ---
  openCreateWarehouseModal(): void {
    if (!this.isStep1Complete) {
      alert('🔒 Prerequisite Required: You must create at least one Parent Company first.');
      this.activeTab = 'companies';
      return;
    }

    this.editingWarehouse = null;
    const firstComp = this.parentCompanies[0];
    this.warehouseForm = {
      code: 'WH-NEW-01',
      name: 'New Child Warehouse Facility',
      shortName: 'NEW-WH',
      companyId: firstComp?.id || 'COMP-1000',
      type: 'Cold Storage',
      description: 'Distribution warehouse facility',
      address: 'Industrial Zone 5',
      timezone: 'IST (UTC+5:30)',
      defaultCostGroup: 'COLD-STD',
      lpnPrefix: 'LPN-NEW',
      locatorControl: 'Prespecified',
      wmsEnabled: 'Yes',
      status: 'Active',
    };
    this.showWarehouseModal = true;
  }

  openEditWarehouseModal(wh: any): void {
    this.editingWarehouse = wh;
    this.warehouseForm = { ...wh };
    this.showWarehouseModal = true;
  }

  async saveWarehouse(): Promise<void> {
    if (!this.warehouseForm.name || !this.warehouseForm.code) return;

    let targetWh: any;
    if (this.editingWarehouse) {
      Object.assign(this.editingWarehouse, this.warehouseForm);
      targetWh = this.editingWarehouse;
      await this.wmsService.saveMasterSetupRecord('organizations', targetWh);
    } else {
      const newId = String(Date.now());
      targetWh = { id: newId, ...this.warehouseForm };
      this.warehouses.unshift(targetWh);
      this.lastCompletedStep = 2;
      await this.wmsService.saveMasterSetupRecord('organizations', targetWh);
    }

    this.showWarehouseModal = false;
  }

  deleteWarehouse(id: string): void {
    if (confirm('Are you sure you want to delete this Child Warehouse facility?')) {
      this.warehouses = this.warehouses.filter((w) => w.id !== id);
      this.wmsService.deleteMasterSetupRecord('organizations', id);
    }
  }

  // --- HELPERS FOR TREE VIEW ---
  getWarehousesForCompany(companyId: string): any[] {
    return this.warehouses.filter((w) => w.companyId === companyId || !w.companyId);
  }

  getCompanyName(companyId: string): string {
    const found = this.parentCompanies.find((c) => c.id === companyId);
    return found ? found.name : companyId;
  }
}
