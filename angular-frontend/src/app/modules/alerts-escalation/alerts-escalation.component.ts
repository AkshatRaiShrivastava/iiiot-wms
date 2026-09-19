import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { AlertItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-alerts-escalation',
  standalone: false,
  templateUrl: './alerts-escalation.component.html',
  styleUrl: './alerts-escalation.component.css',
})
export class AlertsEscalationComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteAlerts: AlertItem[] = [];

  p1Count = 0;
  p2Count = 0;
  p3Count = 0;
  p4Count = 0;

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.alerts$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteAlerts = this.wmsService.alerts.filter((a) => a.site === this.currentSite);
    this.p1Count = this.siteAlerts.filter((a) => a.priority === 'P1' && a.status !== 'Resolved').length;
    this.p2Count = this.siteAlerts.filter((a) => a.priority === 'P2' && a.status !== 'Resolved').length;
    this.p3Count = this.siteAlerts.filter((a) => a.priority === 'P3' && a.status !== 'Resolved').length;
    this.p4Count = this.siteAlerts.filter((a) => a.priority === 'P4' && a.status !== 'Resolved').length;
  }

  onAck(id: string): void {
    this.wmsService.acknowledgeAlert(id);
  }

  onResolve(id: string): void {
    this.wmsService.resolveAlert(id);
  }
}
