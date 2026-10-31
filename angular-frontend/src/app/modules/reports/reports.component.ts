import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SiteName } from '../../core/models/wms.types';

interface ReportMeta {
  id: string;
  name: string;
  module: string;
  frequency: string;
  format: 'CSV/XLSX' | 'PDF Regulatory Export';
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IconComponent],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css',
})
export class ReportsComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  showPdfModal = false;

  reports: ReportMeta[] = [
    { id: 'rep-1', name: 'GRN Accuracy Report', module: 'Inbound', frequency: 'Daily', format: 'CSV/XLSX' },
    { id: 'rep-2', name: 'Cold Chain Compliance Log', module: 'Inventory / IoT', frequency: 'Real-time', format: 'CSV/XLSX' },
    { id: 'rep-3', name: 'Pick & Pack Accuracy', module: 'Picking', frequency: 'Shift', format: 'CSV/XLSX' },
    { id: 'rep-4', name: 'Labour Productivity Report', module: 'Manpower', frequency: 'Daily', format: 'CSV/XLSX' },
    { id: 'rep-5', name: 'Lot Traceability Audit Trail', module: 'Storage / FUA', frequency: 'On-demand', format: 'CSV/XLSX' },
    { id: 'rep-6', name: 'E-Way Bill Summary', module: 'Dispatch', frequency: 'Daily', format: 'CSV/XLSX' },
    { id: 'rep-7', name: 'Supplier Scorecard', module: 'Inbound', frequency: 'Monthly', format: 'CSV/XLSX' },
    { id: 'rep-8', name: 'FSSAI Cold Chain Compliance Log', module: 'Compliance', frequency: 'On-demand', format: 'PDF Regulatory Export' },
  ];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => (this.currentSite = s));
  }

  handleExport(rep: ReportMeta): void {
    if (rep.format === 'PDF Regulatory Export') {
      this.showPdfModal = true;
    } else {
      alert(`Exporting ${rep.name} in CSV/XLSX format...`);
    }
  }

  downloadPdf(): void {
    alert(`Downloading FSSAI_Compliance_Certificate_${this.currentSite.replace(/\s+/g, '_')}.pdf`);
    this.showPdfModal = false;
  }
}
