import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { PredictiveInsight } from '../../core/models/wms.types';

@Component({
  selector: 'app-analytics-ai',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IconComponent],
  templateUrl: './analytics-ai.component.html',
  styleUrl: './analytics-ai.component.css',
})
export class AnalyticsAiComponent implements OnInit {
  insights: PredictiveInsight[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.insights$.subscribe((i) => (this.insights = i));
  }
}
