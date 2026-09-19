import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { GrnItem, WaveItem, SensorItem, AlertItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-control-tower',
  standalone: false,
  templateUrl: './control-tower.component.html',
  styleUrl: './control-tower.component.css',
})
export class ControlTowerComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteGrns: GrnItem[] = [];
  siteWaves: WaveItem[] = [];
  siteSensors: SensorItem[] = [];
  siteAlerts: AlertItem[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((site) => {
      this.currentSite = site;
      this.updateData();
    });
    this.wmsService.grns$.subscribe(() => this.updateData());
    this.wmsService.waves$.subscribe(() => this.updateData());
    this.wmsService.sensors$.subscribe(() => this.updateData());
    this.wmsService.alerts$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteGrns = this.wmsService.grns.filter((g) => g.site === this.currentSite);
    this.siteWaves = this.wmsService.waves.filter((w) => w.site === this.currentSite);
    this.siteSensors = this.wmsService.sensors.filter((s) => s.site === this.currentSite);
    this.siteAlerts = this.wmsService.alerts.filter((a) => a.site === this.currentSite);
  }

  onAcknowledgeAlert(id: string): void {
    this.wmsService.acknowledgeAlert(id);
  }
}
