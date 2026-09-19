import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SensorItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-iot-sensor',
  standalone: false,
  templateUrl: './iot-sensor.component.html',
  styleUrl: './iot-sensor.component.css',
})
export class IotSensorComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteSensors: SensorItem[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.sensors$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteSensors = this.wmsService.sensors.filter((s) => s.site === this.currentSite);
  }
}
