import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { CycleCountVariance, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-cycle-count',
  standalone: false,
  templateUrl: './cycle-count.component.html',
  styleUrl: './cycle-count.component.css',
})
export class CycleCountComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteVariances: CycleCountVariance[] = [];
  activeVariancesCount = 0;

  selectedVariance: CycleCountVariance | null = null;
  assignedOperator = 'Rajesh Sharma';
  instructions = '';

  operators = [
    'Rajesh Sharma (Warehouse Manager)',
    'Sunil Kumar (Warehouse Supervisor)',
    'Ravi Shankar (Pick Operator)',
    'Anil Gupta (Pack Operator)',
  ];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.cycleVariances$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteVariances = this.wmsService.cycleVariances.filter((c) => c.site === this.currentSite);
    this.activeVariancesCount = this.siteVariances.filter((v) => v.status !== 'Reconciled').length;
  }

  openSendModal(v: CycleCountVariance): void {
    this.selectedVariance = v;
    this.assignedOperator = v.assignedTo || 'Rajesh Sharma';
    this.instructions = `Perform 100% blind physical audit at bin ${v.bin} for SKU ${v.skuCode}.`;
  }

  onConfirmSendTask(): void {
    if (!this.selectedVariance) return;
    this.wmsService.sendCountTask(this.selectedVariance.id, this.assignedOperator);
    this.selectedVariance = null;
  }

  onReconcile(v: CycleCountVariance): void {
    this.wmsService.updateCycleVariance({
      ...v,
      status: 'Reconciled',
      variance: 0,
      systemQty: v.sensorQty,
    });
    if (this.selectedVariance?.id === v.id) {
      this.selectedVariance = null;
    }
  }
}
