import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { WaveItem, OrderItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-order-wave',
  standalone: false,
  templateUrl: './order-wave.component.html',
  styleUrl: './order-wave.component.css',
})
export class OrderWaveComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteWaves: WaveItem[] = [];
  siteOrders: OrderItem[] = [];

  showBuildModal = false;

  // Build Wave Form State
  carrier = 'Apex Cold Logistics';
  priority: WaveItem['priority'] = 'Urgent';
  operatorCount = 3;
  cutoffTime = '18:00';

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.waves$.subscribe(() => this.updateData());
    this.wmsService.orders$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteWaves = this.wmsService.waves.filter((w) => w.site === this.currentSite);
    this.siteOrders = this.wmsService.orders.filter((o) => o.site === this.currentSite);
  }

  getWaveProgress(w: WaveItem): number {
    return w.totalPicks > 0 ? Math.round((w.picksDone / w.totalPicks) * 100) : 0;
  }

  onReleaseWave(id: string): void {
    this.wmsService.releaseWave(id);
  }

  onStartWave(id: string): void {
    this.wmsService.startPickWave(id);
  }

  onCompleteWave(id: string): void {
    this.wmsService.completeWave(id);
  }

  onConfirmBuild(): void {
    this.showBuildModal = false;
  }
}
