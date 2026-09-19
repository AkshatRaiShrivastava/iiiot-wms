import { Component, OnInit } from '@angular/core';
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

@Component({
  selector: 'app-warehouse-control-board',
  standalone: false,
  templateUrl: './warehouse-control-board.component.html',
  styleUrl: './warehouse-control-board.component.css',
})
export class WarehouseControlBoardComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';

  taskStateFilter = 'All';
  taskCategoryFilter = 'All';

  unifiedTasks: UnifiedTask[] = [];
  filteredTasks: UnifiedTask[] = [];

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

    this.applyFilters();
  }

  applyFilters(): void {
    this.filteredTasks = this.unifiedTasks.filter((t) => {
      if (this.taskStateFilter !== 'All' && t.status !== this.taskStateFilter) return false;
      if (this.taskCategoryFilter !== 'All' && !t.type.includes(this.taskCategoryFilter)) return false;
      return true;
    });
  }

  setTaskState(st: string): void {
    this.taskStateFilter = st;
    this.applyFilters();
  }

  setCategory(cat: string): void {
    this.taskCategoryFilter = cat;
    this.applyFilters();
  }
}
