import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit, HostListener } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SiteName } from '../../core/models/wms.types';

export interface UnifiedTask {
  id: string;
  code: string;
  type: string;
  skuOrDesc: string;
  location: string;
  qty: string;
  assignedTo: string;
  status: 'Pending' | 'Queued' | 'Dispatched' | 'Completed';
}

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

@Component({
  selector: 'app-warehouse-control-board',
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
    InputTextModule,
  ],
  templateUrl: './warehouse-control-board.component.html',
  styleUrl: './warehouse-control-board.component.css',
})
export class WarehouseControlBoardComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';

  searchQuery = '';
  taskStateFilter = 'All';
  taskCategoryFilter = 'All';
  resourceFilter = 'ALL';
  resources: string[] = ['ALL'];
  filterOpen = false;

  get activeFilterCount(): number {
    let count = 0;
    if (this.taskStateFilter !== 'All') count++;
    if (this.taskCategoryFilter !== 'All') count++;
    if (this.resourceFilter !== 'ALL') count++;
    return count;
  }

  toggleFilterPopover(): void {
    this.filterOpen = !this.filterOpen;
  }

  clearFilters(): void {
    this.taskStateFilter = 'All';
    this.taskCategoryFilter = 'All';
    this.resourceFilter = 'ALL';
    this.searchQuery = '';
  }

  setResource(res: string): void {
    this.resourceFilter = res;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.filter-popover-container')) {
      this.filterOpen = false;
    }
  }

  sortColumn: string = 'code';
  sortDirection: 'asc' | 'desc' = 'asc';

  unifiedTasks: UnifiedTask[] = [];

  pendingCount = 0;
  queuedCount = 0;
  dispatchedCount = 0;
  completedCount = 0;

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.putawayTasks$.subscribe(() => this.updateData());
    this.wmsService.pickTasks$.subscribe(() => this.updateData());
    this.wmsService.calendarTasks$.subscribe(() => this.updateData());
  }

  updateData(): void {
    const sitePutaway = this.wmsService.putawayTasks.filter((p) => p.site === this.currentSite);
    const sitePicks = this.wmsService.pickTasks.filter((p) => p.site === this.currentSite);
    const siteCalendar = this.wmsService.calendarTasks.filter((c) => c.site === this.currentSite);

    this.unifiedTasks = [
      ...sitePutaway.map((pt) => ({
        id: pt.id,
        code: `PUT-${pt.id}`,
        type: 'Putaway',
        skuOrDesc: `${pt.skuCode} (${pt.skuDescription})`,
        location: pt.actualBin || pt.directedBin,
        qty: `${pt.qty} ${pt.uom}`,
        assignedTo: pt.equipmentCode ? `Machine: ${pt.equipmentCode}` : 'Unassigned Operator',
        status: (pt.status === 'Confirmed' ? 'Completed' : pt.status === 'In Progress' ? 'Dispatched' : 'Queued') as UnifiedTask['status'],
      })),
      ...sitePicks.map((pk) => ({
        id: pk.id,
        code: `PICK-${pk.taskId}`,
        type: 'Picking',
        skuOrDesc: `${pk.skuCode} (${pk.skuDescription})`,
        location: pk.fromLocation,
        qty: `${pk.qty} units`,
        assignedTo: pk.operatorName || 'Ravi Shankar',
        status: (pk.status === 'Complete' ? 'Completed' : pk.status === 'In Progress' ? 'Dispatched' : 'Pending') as UnifiedTask['status'],
      })),
      ...siteCalendar.map((cl) => ({
        id: cl.id,
        code: cl.code,
        type: `Dock (${cl.taskType})`,
        skuOrDesc: `${cl.clientName} (${cl.branch})`,
        location: cl.dock,
        qty: `Slot ${cl.startTime}-${cl.endTime}`,
        assignedTo: cl.personInCharge,
        status: (cl.status === 'Completed' ? 'Completed' : cl.status === 'In Progress' ? 'Dispatched' : 'Pending') as UnifiedTask['status'],
      })),
    ];

    this.pendingCount = this.unifiedTasks.filter((t) => t.status === 'Pending').length;
    this.queuedCount = this.unifiedTasks.filter((t) => t.status === 'Queued').length;
    this.dispatchedCount = this.unifiedTasks.filter((t) => t.status === 'Dispatched').length;
    this.completedCount = this.unifiedTasks.filter((t) => t.status === 'Completed').length;

    this.resources = ['ALL', ...Array.from(new Set(this.unifiedTasks.map((t) => t.assignedTo).filter(Boolean)))];
  }

  get filteredTasks(): UnifiedTask[] {
    const q = this.searchQuery.toLowerCase().trim();

    let list = this.unifiedTasks.filter((t) => {
      if (this.taskStateFilter !== 'All' && t.status !== this.taskStateFilter) return false;
      if (this.taskCategoryFilter !== 'All' && !t.type.toLowerCase().includes(this.taskCategoryFilter.toLowerCase())) return false;
      if (this.resourceFilter !== 'ALL' && t.assignedTo !== this.resourceFilter) return false;

      if (q) {
        const match =
          t.code.toLowerCase().includes(q) ||
          t.type.toLowerCase().includes(q) ||
          t.skuOrDesc.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q) ||
          t.qty.toLowerCase().includes(q) ||
          t.assignedTo.toLowerCase().includes(q) ||
          t.status.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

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

  setTaskState(st: string): void {
    this.taskStateFilter = st;
  }

  setCategory(cat: string): void {
    this.taskCategoryFilter = cat;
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
}

