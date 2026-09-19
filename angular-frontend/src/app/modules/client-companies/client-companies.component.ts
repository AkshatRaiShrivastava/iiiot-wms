import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { ClientCompany } from '../../core/models/wms.types';

@Component({
  selector: 'app-client-companies',
  standalone: false,
  templateUrl: './client-companies.component.html',
  styleUrl: './client-companies.component.css',
})
export class ClientCompaniesComponent implements OnInit {
  clients: ClientCompany[] = [];
  showAddModal = false;
  editingClient: ClientCompany | null = null;

  newClient = {
    name: '',
    gstin: '27AAAAA9999A1Z5',
    isClient: true,
    isProvider: false,
    status: 'Active' as const,
  };

  editClientData = {
    name: '',
    gstin: '',
    isClient: true,
    isProvider: false,
    status: 'Active' as 'Active' | 'Inactive',
  };

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
  }

  onAdd(): void {
    if (this.newClient.name) {
      this.wmsService.addClient(this.newClient);
      this.newClient.name = '';
      this.showAddModal = false;
    }
  }

  onOpenEdit(client: ClientCompany): void {
    this.editingClient = client;
    this.editClientData = {
      name: client.name,
      gstin: client.gstin,
      isClient: client.isClient,
      isProvider: client.isProvider,
      status: client.status,
    };
  }

  onSaveEdit(): void {
    if (!this.editingClient) return;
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
