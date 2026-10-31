import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { RegionConfig, ReceptionDocumentConfig, CargoTypeConfig } from '../../core/models/wms.types';

@Component({
  selector: 'app-system-config',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IconComponent],
  templateUrl: './system-config.component.html',
  styleUrl: './system-config.component.css',
})
export class SystemConfigComponent implements OnInit {
  regions: RegionConfig[] = [];
  receptionDocs: ReceptionDocumentConfig[] = [];
  cargoTypes: CargoTypeConfig[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.regions$.subscribe((r) => (this.regions = r));
    this.wmsService.receptionDocs$.subscribe((d) => (this.receptionDocs = d));
    this.wmsService.cargoTypes$.subscribe((c) => (this.cargoTypes = c));
  }
}
