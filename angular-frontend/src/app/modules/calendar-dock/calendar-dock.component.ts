import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { CalendarTask, SiteName, ClientCompany } from '../../core/models/wms.types';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-calendar-dock',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    ButtonModule,
    DialogModule,
    TagModule,
    InputTextModule,
    TooltipModule,
  ],
  templateUrl: './calendar-dock.component.html',
  styleUrl: './calendar-dock.component.css',
})
export class CalendarDockComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteTasks: CalendarTask[] = [];
  clients: ClientCompany[] = [];

  // Filter Popover State
  showFilterPopover = false;

  // Search, Filter & Sort State
  searchQuery = '';
  statusFilter = 'ALL';
  taskTypeFilter = 'ALL';
  clientFilter = 'ALL';
  dockFilter = 'ALL';
  directionFilter: 'ALL' | 'INBOUND' | 'OUTBOUND' = 'ALL';
  sortColumn: string = 'code';
  sortDirection: 'asc' | 'desc' = 'asc';

  // Dropdown lists
  uniqueClients: string[] = ['ALL'];
  uniqueDocks: string[] = ['ALL'];

  // Status Counts
  scheduledCount = 0;
  inProgressCount = 0;
  completedCount = 0;
  cancelledCount = 0;

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'ALL') count++;
    if (this.taskTypeFilter !== 'ALL') count++;
    if (this.clientFilter !== 'ALL') count++;
    if (this.dockFilter !== 'ALL') count++;
    return count;
  }

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.taskTypeFilter = 'ALL';
    this.clientFilter = 'ALL';
    this.dockFilter = 'ALL';
    this.directionFilter = 'ALL';
  }

  showBookingModal = false;
  selectedTask: CalendarTask | null = null;
  errorMessage: string | null = null;
  statusSuccessMessage: string | null = null;

  // Booking Form State
  taskType: CalendarTask['taskType'] = 'Inbound Receipt';
  date = '2026-08-04';
  startTime = '14:00';
  endTime = '16:00';
  dock = 'Dock 01 (Frozen)';
  clientId = 'cli-01';
  branch = 'Bhiwandi Main Hub';
  personInCharge = 'Vikram Sharma';
  notes = '';

  taskTypes: CalendarTask['taskType'][] = [
    'Inbound Receipt',
    'Dispatch',
    'QC Inspection',
    'Cold Chain Audit',
    'Maintenance',
  ];

  dockBays: string[] = [
    'Dock 01 (Frozen)',
    'Dock 02 (Chill)',
    'Dock 03 (Outbound)',
    'Blast A1 Chamber',
  ];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.calendarTasks$.subscribe(() => this.updateData());
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
  }

  updateData(): void {
    this.siteTasks = this.wmsService.calendarTasks.filter((t) => t.site === this.currentSite);

    this.scheduledCount = this.siteTasks.filter((t) => t.status === 'Scheduled').length;
    this.inProgressCount = this.siteTasks.filter((t) => t.status === 'In Progress').length;
    this.completedCount = this.siteTasks.filter((t) => t.status === 'Completed').length;
    this.cancelledCount = this.siteTasks.filter((t) => t.status === 'Cancelled').length;

    this.uniqueClients = ['ALL', ...Array.from(new Set(this.siteTasks.map((t) => t.clientName).filter(Boolean)))];
    this.uniqueDocks = ['ALL', ...Array.from(new Set(this.siteTasks.map((t) => t.dock).filter(Boolean)))];
  }

  get filteredTasks(): CalendarTask[] {
    const q = this.searchQuery.toLowerCase().trim();

    let list = this.siteTasks.filter((task) => {
      if (this.statusFilter !== 'ALL' && task.status !== this.statusFilter) return false;
      if (this.taskTypeFilter !== 'ALL' && task.taskType !== this.taskTypeFilter) return false;
      if (this.clientFilter !== 'ALL' && task.clientName !== this.clientFilter) return false;
      if (this.dockFilter !== 'ALL' && task.dock !== this.dockFilter) return false;

      if (this.directionFilter === 'INBOUND') {
        const isOutbound = task.taskType === 'Dispatch' || task.code.startsWith('APPT-TRIP') || (task.dock && (task.dock.toUpperCase().includes('OUT') || task.dock.toUpperCase().includes('DISPATCH')));
        if (isOutbound) return false;
      }
      if (this.directionFilter === 'OUTBOUND') {
        const isOutbound = task.taskType === 'Dispatch' || task.code.startsWith('APPT-TRIP') || (task.dock && (task.dock.toUpperCase().includes('OUT') || task.dock.toUpperCase().includes('DISPATCH')));
        if (!isOutbound) return false;
      }

      if (q) {
        const match =
          task.code.toLowerCase().includes(q) ||
          task.taskType.toLowerCase().includes(q) ||
          task.date.toLowerCase().includes(q) ||
          task.startTime.toLowerCase().includes(q) ||
          task.endTime.toLowerCase().includes(q) ||
          task.dock.toLowerCase().includes(q) ||
          task.clientName.toLowerCase().includes(q) ||
          task.branch.toLowerCase().includes(q) ||
          task.personInCharge.toLowerCase().includes(q) ||
          (task.receptionistName && task.receptionistName.toLowerCase().includes(q)) ||
          (task.notes && task.notes.toLowerCase().includes(q)) ||
          task.status.toLowerCase().includes(q);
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

  isTripAppointment(task: CalendarTask): boolean {
    return task.code.startsWith('APPT-TRIP') || task.taskType === 'Dispatch' || (task.dock?.toUpperCase().includes('OUT') ?? false);
  }

  setStatusFilter(status: string): void {
    this.statusFilter = status;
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

  handleStatusChange(task: CalendarTask, newStatus: CalendarTask['status']): void {
    const updated = { ...task, status: newStatus };
    this.wmsService.updateCalendarTask(updated);
    if (this.selectedTask?.id === task.id) {
      this.selectedTask = updated;
    }
    this.statusSuccessMessage = `Status updated to '${newStatus}' successfully!`;
    setTimeout(() => (this.statusSuccessMessage = null), 3000);
  }

  handleDeleteTask(taskId: string): void {
    if (confirm('Are you sure you want to cancel and remove this dock appointment?')) {
      this.wmsService.deleteCalendarTask(taskId);
      this.selectedTask = null;
    }
  }

  onCreateBooking(): void {
    this.errorMessage = null;

    // Overlap validation check
    const hasOverlap = this.siteTasks.some((t) => {
      if (t.date === this.date && t.dock === this.dock && t.status !== 'Completed' && t.status !== 'Cancelled') {
        const existingStart = parseInt(t.startTime.replace(':', ''), 10);
        const existingEnd = parseInt(t.endTime.replace(':', ''), 10);
        const newStart = parseInt(this.startTime.replace(':', ''), 10);
        const newEnd = parseInt(this.endTime.replace(':', ''), 10);
        return newStart < existingEnd && newEnd > existingStart;
      }
      return false;
    });

    if (hasOverlap) {
      this.errorMessage = `Conflict Error: Dock '${this.dock}' is already booked during ${this.startTime} - ${this.endTime} on ${this.date}!`;
      return;
    }

    const selectedClientObj = this.clients.find((c) => c.id === this.clientId);

    this.wmsService.addCalendarTask({
      taskType: this.taskType,
      date: this.date,
      startTime: this.startTime,
      endTime: this.endTime,
      dock: this.dock,
      receptionistName: 'Ramesh Pawar',
      personInCharge: this.personInCharge,
      clientId: this.clientId,
      clientName: selectedClientObj ? selectedClientObj.name : 'Annapurna Frozen Foods',
      branch: this.branch,
      notes: this.notes || 'Standard dock appointment',
      site: this.currentSite,
    });

    this.showBookingModal = false;
    this.notes = '';
  }
}

