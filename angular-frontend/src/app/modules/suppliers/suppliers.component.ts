import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { Supplier, ClientCompany } from '../../core/models/wms.types';
import { IconComponent } from '../../core/components/icon/icon.component';
import { isValidGstin, isValidPinCode, isValidEmail } from '../../core/utils/validation.utils';

@Component({
  selector: 'app-suppliers',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IconComponent],
  templateUrl: './suppliers.component.html',
  styleUrl: './suppliers.component.css'
})
export class SuppliersComponent implements OnInit {
  suppliers: Supplier[] = [];
  clients: ClientCompany[] = [];

  showAddModal = false;
  editingSupplier: Supplier | null = null;
  validationError: string = '';

  // Filters & Search
  searchTerm = '';
  statusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  ratingFilter: 'ALL' | 'A' | 'B' | 'C' = 'ALL';
  channelFilter: 'ALL' | 'EDI 856' | 'Portal' = 'ALL';
  clientFilter: 'ALL' | string = 'ALL';
  sortColumn: string = 'id';
  sortDirection: 'asc' | 'desc' = 'asc';
  showFilterPopover = false;

  newSupplier = {
    id: '',
    supplierCode: '',
    name: '',
    gstin: '',
    state: 'Gujarat',
    city: '',
    pincode: '',
    clientId: 'CL001',
    clientName: 'Annapurna Frozen Foods Pvt. Ltd.',
    asnChannel: 'EDI 856' as 'EDI 856' | 'Portal',
    vendorRating: 'A' as 'A' | 'B' | 'C',
    otifPctLast90d: 95.0,
    status: 'Active' as 'Active' | 'Inactive',
    contactEmail: ''
  };

  editSupplierData = {
    id: '',
    supplierCode: '',
    name: '',
    gstin: '',
    state: '',
    city: '',
    pincode: '',
    clientId: '',
    clientName: '',
    asnChannel: 'EDI 856' as 'EDI 856' | 'Portal',
    vendorRating: 'A' as 'A' | 'B' | 'C',
    otifPctLast90d: 95.0,
    status: 'Active' as 'Active' | 'Inactive',
    contactEmail: ''
  };

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.suppliers$.subscribe((s) => (this.suppliers = s));
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.filter-popover-container')) {
      this.showFilterPopover = false;
    }
  }

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.ratingFilter = 'ALL';
    this.channelFilter = 'ALL';
    this.clientFilter = 'ALL';
    this.searchTerm = '';
  }

  get activeFilterCount(): number {
    let count = 0;
    if (this.statusFilter !== 'ALL') count++;
    if (this.ratingFilter !== 'ALL') count++;
    if (this.channelFilter !== 'ALL') count++;
    if (this.clientFilter !== 'ALL') count++;
    return count;
  }

  // --- Metrics ---
  get totalCount(): number {
    return this.suppliers.length;
  }

  get gradeACount(): number {
    return this.suppliers.filter((s) => s.vendorRating === 'A').length;
  }

  get ediConnectedCount(): number {
    return this.suppliers.filter((s) => s.asnChannel === 'EDI 856').length;
  }

  get avgOtifPct(): number {
    if (this.suppliers.length === 0) return 0;
    const sum = this.suppliers.reduce((acc, s) => acc + (s.otifPctLast90d || 0), 0);
    return Math.round((sum / this.suppliers.length) * 10) / 10;
  }

  // --- Filtered & Sorted Suppliers ---
  get filteredSuppliers(): Supplier[] {
    let list = [...this.suppliers];

    if (this.statusFilter !== 'ALL') {
      list = list.filter((s) => s.status === this.statusFilter);
    }
    if (this.ratingFilter !== 'ALL') {
      list = list.filter((s) => s.vendorRating === this.ratingFilter);
    }
    if (this.channelFilter !== 'ALL') {
      list = list.filter((s) => s.asnChannel === this.channelFilter);
    }
    if (this.clientFilter !== 'ALL') {
      list = list.filter((s) => s.clientId === this.clientFilter);
    }

    if (this.searchTerm.trim()) {
      const q = this.searchTerm.toLowerCase();
      list = list.filter(
        (s) =>
          (s.id && s.id.toLowerCase().includes(q)) ||
          (s.name && s.name.toLowerCase().includes(q)) ||
          (s.gstin && s.gstin.toLowerCase().includes(q)) ||
          (s.city && s.city.toLowerCase().includes(q)) ||
          (s.state && s.state.toLowerCase().includes(q)) ||
          (s.clientName && s.clientName.toLowerCase().includes(q)) ||
          (s.clientId && s.clientId.toLowerCase().includes(q))
      );
    }

    list.sort((a: any, b: any) => {
      const valA = a[this.sortColumn] ?? '';
      const valB = b[this.sortColumn] ?? '';
      let comp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        comp = valA - valB;
      } else {
        comp = String(valA).localeCompare(String(valB));
      }
      return this.sortDirection === 'asc' ? comp : -comp;
    });

    return list;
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

  onClientSelectChange(isEdit: boolean): void {
    const selectedClientId = isEdit ? this.editSupplierData.clientId : this.newSupplier.clientId;
    const client = this.clients.find((c) => c.id === selectedClientId);
    if (client) {
      if (isEdit) {
        this.editSupplierData.clientName = client.name;
      } else {
        this.newSupplier.clientName = client.name;
      }
    }
  }

  onOpenAdd(): void {
    const nextNum = this.suppliers.length + 1;
    const nextId = `SUP${String(nextNum).padStart(3, '0')}`;
    this.newSupplier = {
      id: nextId,
      supplierCode: nextId,
      name: '',
      gstin: '',
      state: 'Gujarat',
      city: '',
      pincode: '',
      clientId: this.clients[0]?.id || 'CL001',
      clientName: this.clients[0]?.name || 'Annapurna Frozen Foods Pvt. Ltd.',
      asnChannel: 'EDI 856',
      vendorRating: 'A',
      otifPctLast90d: 95.0,
      status: 'Active',
      contactEmail: ''
    };
    this.validationError = '';
    this.showAddModal = true;
  }

  async onSaveNew(): Promise<void> {
    this.validationError = '';
    if (!this.newSupplier.name.trim()) {
      this.validationError = 'Supplier Name is required.';
      return;
    }
    if (this.newSupplier.gstin && !isValidGstin(this.newSupplier.gstin)) {
      this.validationError = 'Invalid GSTIN: Must be 15-character valid Indian GSTIN (e.g. 24BPCFC1911X1Z9).';
      return;
    }
    if (this.newSupplier.pincode && !isValidPinCode(this.newSupplier.pincode)) {
      this.validationError = 'Invalid Postal PIN: Must be a valid 6-digit PIN code.';
      return;
    }
    if (this.newSupplier.contactEmail && !isValidEmail(this.newSupplier.contactEmail)) {
      this.validationError = 'Invalid Email address format.';
      return;
    }

    await this.wmsService.addSupplier({
      id: this.newSupplier.id,
      supplierCode: this.newSupplier.supplierCode || this.newSupplier.id,
      name: this.newSupplier.name.trim(),
      gstin: (this.newSupplier.gstin || '').toUpperCase().trim(),
      state: this.newSupplier.state,
      city: this.newSupplier.city.trim(),
      pincode: this.newSupplier.pincode.trim(),
      clientId: this.newSupplier.clientId,
      clientName: this.newSupplier.clientName,
      asnChannel: this.newSupplier.asnChannel,
      vendorRating: this.newSupplier.vendorRating,
      otifPctLast90d: Number(this.newSupplier.otifPctLast90d) || 90.0,
      status: this.newSupplier.status,
      contactEmail: this.newSupplier.contactEmail?.trim()
    });

    this.showAddModal = false;
  }

  onOpenEdit(supplier: Supplier): void {
    this.editingSupplier = supplier;
    this.editSupplierData = {
      id: supplier.id,
      supplierCode: supplier.supplierCode,
      name: supplier.name,
      gstin: supplier.gstin || '',
      state: supplier.state || '',
      city: supplier.city || '',
      pincode: supplier.pincode || '',
      clientId: supplier.clientId || '',
      clientName: supplier.clientName || '',
      asnChannel: (supplier.asnChannel as any) || 'EDI 856',
      vendorRating: (supplier.vendorRating as any) || 'A',
      otifPctLast90d: supplier.otifPctLast90d || 90.0,
      status: supplier.status || 'Active',
      contactEmail: supplier.contactEmail || ''
    };
    this.validationError = '';
  }

  async onSaveEdit(): Promise<void> {
    if (!this.editingSupplier) return;
    this.validationError = '';

    if (!this.editSupplierData.name.trim()) {
      this.validationError = 'Supplier Name is required.';
      return;
    }
    if (this.editSupplierData.gstin && !isValidGstin(this.editSupplierData.gstin)) {
      this.validationError = 'Invalid GSTIN: Must be 15-character valid Indian GSTIN.';
      return;
    }
    if (this.editSupplierData.pincode && !isValidPinCode(this.editSupplierData.pincode)) {
      this.validationError = 'Invalid Postal PIN: Must be a valid 6-digit PIN code.';
      return;
    }

    await this.wmsService.updateSupplier({
      ...this.editingSupplier,
      supplierCode: this.editSupplierData.supplierCode || this.editSupplierData.id,
      name: this.editSupplierData.name.trim(),
      gstin: (this.editSupplierData.gstin || '').toUpperCase().trim(),
      state: this.editSupplierData.state,
      city: this.editSupplierData.city.trim(),
      pincode: this.editSupplierData.pincode.trim(),
      clientId: this.editSupplierData.clientId,
      clientName: this.editSupplierData.clientName,
      asnChannel: this.editSupplierData.asnChannel,
      vendorRating: this.editSupplierData.vendorRating,
      otifPctLast90d: Number(this.editSupplierData.otifPctLast90d) || 90.0,
      status: this.editSupplierData.status,
      contactEmail: this.editSupplierData.contactEmail?.trim()
    });

    this.editingSupplier = null;
  }

  async onDeleteSupplier(supplier: Supplier): Promise<void> {
    if (confirm(`Are you sure you want to delete supplier ${supplier.name} (${supplier.id})?`)) {
      await this.wmsService.deleteSupplier(supplier.id);
    }
  }
}

