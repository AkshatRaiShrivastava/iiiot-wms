import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { CameraItem, AnprEvent, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-video-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IconComponent],
  templateUrl: './video-analytics.component.html',
  styleUrl: './video-analytics.component.css',
})
export class VideoAnalyticsComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  cameras: CameraItem[] = [];
  anprLogs: AnprEvent[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.cameras$.subscribe(() => this.updateData());
    this.wmsService.anprLogs$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.cameras = this.wmsService.cameras.filter((c) => c.site === this.currentSite);
    this.anprLogs = this.wmsService.anprLogs.filter((a) => a.site === this.currentSite);
  }
}
