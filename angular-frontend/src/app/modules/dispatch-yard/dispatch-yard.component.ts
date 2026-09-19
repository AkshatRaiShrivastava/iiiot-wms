import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { DispatchItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-dispatch-yard',
  standalone: false,
  templateUrl: './dispatch-yard.component.html',
  styleUrl: './dispatch-yard.component.css',
})
export class DispatchYardComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteDispatches: DispatchItem[] = [];
  showNewDispatchModal = false;

  newDispatch = {
    date: '2026-08-04 14:00',
    clientId: 'cli-01',
    clientName: 'Annapurna Frozen Foods',
    transportCompany: 'Apex Cold Logistics',
    truckPlate: 'MH-04-XX-9900',
    driverName: 'Ramesh Kumar',
    driverLicense: 'DL-MH04-2020-001',
    orderCount: 2,
    totalQty: 180,
    dock: 'Dock 03 (Outbound)',
    ewayBillRequired: true,
  };

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.dispatches$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteDispatches = this.wmsService.dispatches.filter((d) => d.site === this.currentSite);
  }

  onGenerateEwayBill(id: string): void {
    this.wmsService.generateEwayBill(id);
  }

  onGateOut(id: string): void {
    this.wmsService.gateOutDispatch(id);
  }

  onCreateDispatch(): void {
    this.wmsService.addDispatch({ ...this.newDispatch, site: this.currentSite });
    this.showNewDispatchModal = false;
  }
}
