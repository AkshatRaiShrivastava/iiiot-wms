import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { ClientCompany } from '../../core/models/wms.types';
import {
  isValidGstin,
  getGstinValidationError,
  isValidPan,
  isValidEmail,
  isValidPhone,
  isValidPinCode
} from '../../core/utils/validation.utils';

@Component({
  selector: 'app-client-companies',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
  ],
  templateUrl: './client-companies.component.html',
  styleUrl: './client-companies.component.css',
})
export class ClientCompaniesComponent implements OnInit {
  clients: ClientCompany[] = [];
  showAddModal = false;
  editingClient: ClientCompany | null = null;
  clientCodeManuallyEdited = false;
  validationError: string = '';

  // Search, Filter & Sort state
  searchTerm = '';
  statusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  roleFilter: 'ALL' | 'client' | 'provider' = 'ALL';
  sortColumn: string = 'id';
  sortDirection: 'asc' | 'desc' = 'asc';
  showFilterPopover = false;

  newClient = {
    clientCode: '',
    name: '',
    gstin: '27AAAAA9999A1Z5',
    pan: 'AAAAA1111A',
    isClient: true,
    isProvider: false,
    businessType: 'Dairy & FMCG',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    pincode: '',
    district: '',
    state: 'Maharashtra',
    country: 'India',
    billingModel: 'Per Pallet / Day',
    status: 'Active' as const,
  };

  editClientData = {
    clientCode: '',
    name: '',
    gstin: '',
    pan: '',
    isClient: true,
    isProvider: false,
    businessType: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    pincode: '',
    district: '',
    state: '',
    country: 'India',
    billingModel: '',
    status: 'Active' as 'Active' | 'Inactive',
  };

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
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

  setRoleFilter(role: 'ALL' | 'client' | 'provider'): void {
    this.roleFilter = role;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.roleFilter = 'ALL';
    this.searchTerm = '';
  }

  get activeCount(): number {
    return this.clients.filter((c) => c.status === 'Active').length;
  }

  get inactiveCount(): number {
    return this.clients.filter((c) => c.status === 'Inactive').length;
  }

  get clientRoleCount(): number {
    return this.clients.filter((c) => c.isClient).length;
  }

  get providerRoleCount(): number {
    return this.clients.filter((c) => c.isProvider).length;
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'ALL') count++;
    if (this.roleFilter !== 'ALL') count++;
    return count;
  }

  get filteredClients(): ClientCompany[] {
    let list = [...this.clients];

    if (this.statusFilter !== 'ALL') {
      list = list.filter((c) => c.status === this.statusFilter);
    }

    if (this.roleFilter === 'client') {
      list = list.filter((c) => c.isClient);
    } else if (this.roleFilter === 'provider') {
      list = list.filter((c) => c.isProvider);
    }

    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      list = list.filter(
        (c) =>
          (c.id && c.id.toLowerCase().includes(q)) ||
          (c.clientCode && c.clientCode.toLowerCase().includes(q)) ||
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.gstin && c.gstin.toLowerCase().includes(q)) ||
          (c.pan && c.pan.toLowerCase().includes(q)) ||
          (c.businessType && c.businessType.toLowerCase().includes(q)) ||
          (c.contactPerson && c.contactPerson.toLowerCase().includes(q)) ||
          (c.billingModel && c.billingModel.toLowerCase().includes(q)) ||
          (c.address && c.address.toLowerCase().includes(q)) ||
          (c.pincode && c.pincode.toLowerCase().includes(q)) ||
          (c.district && c.district.toLowerCase().includes(q)) ||
          (c.state && c.state.toLowerCase().includes(q)) ||
          (c.country && c.country.toLowerCase().includes(q)) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.phone && c.phone.toLowerCase().includes(q)) ||
          (c.status && c.status.toLowerCase().includes(q)) ||
          (c.isClient && 'client'.includes(q)) ||
          (c.isProvider && ('logistics provider'.includes(q) || 'provider'.includes(q)))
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

  onOpenAdd(): void {
    this.clientCodeManuallyEdited = false;
    this.newClient = {
      clientCode: '',
      name: '',
      gstin: '27AAAAA9999A1Z5',
      pan: 'AAAAA1111A',
      isClient: true,
      isProvider: false,
      businessType: 'Dairy & FMCG',
      contactPerson: '',
      email: '',
      phone: '',
      address: '',
      pincode: '',
      district: '',
      state: 'Maharashtra',
      country: 'India',
      billingModel: 'Per Pallet / Day',
      status: 'Active',
    };
    this.showAddModal = true;
  }

  onNameChange(): void {
    if (!this.clientCodeManuallyEdited) {
      this.newClient.clientCode = this.generateClientCode(this.newClient.name);
    }
  }

  onClientCodeInput(): void {
    this.clientCodeManuallyEdited = true;
  }

  generateClientCode(name: string): string {
    if (!name || !name.trim()) return '';
    const clean = name.trim().toUpperCase().replace(/[^A-Z0-9\s]/g, '');
    const words = clean.split(/\s+/).filter((w) => w.length > 0);
    if (words.length === 0) return '';
    if (words.length === 1) {
      return `CLI-${words[0]}`;
    }
    // If multiple words (e.g. "Annapurna Frozen Foods" -> "CLI-ANNAPURNA" or short words combined)
    const firstWord = words[0];
    if (firstWord.length >= 3) {
      return `CLI-${firstWord}`;
    }
    return `CLI-${words.join('-')}`;
  }

  validateClientCompany(data: {
    name?: string;
    gstin?: string;
    pan?: string;
    pincode?: string;
    email?: string;
    phone?: string;
  }): string | null {
    if (!data.name || !data.name.trim()) {
      return "Reject: 'Company name required'";
    }
    const gstinErr = getGstinValidationError(data.gstin);
    if (gstinErr) {
      return `Reject: '${gstinErr}'`;
    }
    if (!data.pan || !isValidPan(data.pan)) {
      return 'Invalid PAN: Must be a 10-character alphanumeric PAN (e.g. AAAAA1111A).';
    }
    if (!data.pincode || !isValidPinCode(data.pincode)) {
      return 'Invalid Postal PIN: Must be a valid 6-digit Indian PIN code (e.g. 421302).';
    }
    if (data.email && data.email.trim() && !isValidEmail(data.email)) {
      return 'Invalid Email: Please enter a valid email address (e.g. orders@company.com).';
    }
    if (data.phone && data.phone.trim() && !isValidPhone(data.phone)) {
      return 'Invalid Phone: Please enter a valid 10-digit mobile or contact number.';
    }
    return null;
  }

  onAdd(): void {
    this.validationError = '';
    const error = this.validateClientCompany(this.newClient);
    if (error) {
      this.validationError = error;
      return;
    }
    if (this.newClient.name) {
      const code = this.newClient.clientCode?.trim() || this.generateClientCode(this.newClient.name);
      const isDuplicate = this.clients.some(
        (c) =>
          c.id?.toUpperCase() === code.toUpperCase() ||
          c.clientCode?.toUpperCase() === code.toUpperCase()
      );
      if (isDuplicate) {
        this.validationError = `Reject: 'Client ID already exists' (${code})`;
        return;
      }
      this.wmsService.addClient({
        ...this.newClient,
        clientCode: code,
      });
      this.newClient.name = '';
      this.newClient.clientCode = '';
      this.newClient.pan = '';
      this.newClient.contactPerson = '';
      this.newClient.businessType = 'Dairy & FMCG';
      this.newClient.billingModel = 'Per Pallet / Day';
      this.newClient.address = '';
      this.newClient.pincode = '';
      this.newClient.district = '';
      this.newClient.state = 'Maharashtra';
      this.newClient.country = 'India';
      this.clientCodeManuallyEdited = false;
      this.showAddModal = false;
    }
  }

  onOpenEdit(client: ClientCompany): void {
    this.validationError = '';
    this.editingClient = client;
    this.editClientData = {
      clientCode: client.clientCode || this.generateClientCode(client.name),
      name: client.name,
      gstin: client.gstin,
      pan: client.pan || '',
      isClient: client.isClient,
      isProvider: client.isProvider,
      businessType: client.businessType || '',
      contactPerson: client.contactPerson || '',
      email: client.email || '',
      phone: client.phone || '',
      address: client.address || '',
      pincode: client.pincode || '',
      district: client.district || '',
      state: client.state || '',
      country: client.country || 'India',
      billingModel: client.billingModel || '',
      status: client.status,
    };
  }

  onSaveEdit(): void {
    if (!this.editingClient) return;
    this.validationError = '';
    const error = this.validateClientCompany(this.editClientData);
    if (error) {
      this.validationError = error;
      return;
    }
    this.wmsService.updateClient({
      ...this.editingClient,
      ...this.editClientData,
    });
    this.editingClient = null;
  }

  onDelete(id: string): void {
    if (confirm('Are you sure you want to delete this company?')) {
      this.wmsService.deleteClient(id);
      this.editingClient = null;
    }
  }
}
