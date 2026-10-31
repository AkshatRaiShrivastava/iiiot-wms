import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { CycleCountVariance, SiteName } from '../../core/models/wms.types';

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-cycle-count',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    TagModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TooltipModule,
  ],
  templateUrl: './cycle-count.component.html',
  styleUrl: './cycle-count.component.css',
})
export class CycleCountComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteVariances: CycleCountVariance[] = [];
  activeVariancesCount = 0;

  // Search & Filters
  searchQuery = '';
  statusFilter = 'ALL';
  triggerFilter = 'ALL';
  showFilterPopover = false;

  // Modal State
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

  // KPI Calculations
  get reconciledCount(): number {
    return this.siteVariances.filter((v) => v.status === 'Reconciled').length;
  }

  get assignedCount(): number {
    return this.siteVariances.filter((v) => v.status === 'Count Task Sent').length;
  }

  get openDiscrepanciesCount(): number {
    return this.siteVariances.filter((v) => v.status === 'Investigation' || v.status === 'Critical').length;
  }

  get totalVarianceUnits(): number {
    return this.siteVariances
      .filter((v) => v.status !== 'Reconciled')
      .reduce((sum, v) => sum + Math.abs(v.variance || 0), 0);
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.searchQuery.trim()) count++;
    if (this.statusFilter !== 'ALL') count++;
    if (this.triggerFilter !== 'ALL') count++;
    return count;
  }

  get filteredVariances(): CycleCountVariance[] {
    const q = this.searchQuery.toLowerCase().trim();
    return this.siteVariances.filter((v) => {
      const matchSearch =
        !q ||
        v.bin.toLowerCase().includes(q) ||
        v.skuCode.toLowerCase().includes(q) ||
        (v.trigger && v.trigger.toLowerCase().includes(q)) ||
        (v.assignedTo && v.assignedTo.toLowerCase().includes(q)) ||
        v.status.toLowerCase().includes(q);

      if (!matchSearch) return false;

      if (this.statusFilter !== 'ALL') {
        if (this.statusFilter === 'Active' && v.status === 'Reconciled') return false;
        if (this.statusFilter !== 'Active' && v.status !== this.statusFilter) return false;
      }

      if (this.triggerFilter !== 'ALL' && v.trigger !== this.triggerFilter) {
        return false;
      }

      return true;
    });
  }

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.statusFilter = 'ALL';
    this.triggerFilter = 'ALL';
    this.showFilterPopover = false;
  }

  setStatusFilter(status: string): void {
    this.statusFilter = status;
  }

  setTriggerFilter(trigger: string): void {
    this.triggerFilter = trigger;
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

  getStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (status) {
      case 'Reconciled':
        return 'success';
      case 'Count Task Sent':
        return 'warn';
      case 'Critical':
        return 'danger';
      case 'Investigation':
        return 'info';
      default:
        return 'secondary';
    }
  }
}
