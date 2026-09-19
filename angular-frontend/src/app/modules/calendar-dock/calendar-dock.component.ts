import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { CalendarTask, SiteName, ClientCompany } from '../../core/models/wms.types';

@Component({
  selector: 'app-calendar-dock',
  standalone: false,
  templateUrl: './calendar-dock.component.html',
  styleUrl: './calendar-dock.component.css',
})
export class CalendarDockComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteTasks: CalendarTask[] = [];
  clients: ClientCompany[] = [];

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
