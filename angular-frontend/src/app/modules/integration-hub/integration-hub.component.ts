import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { ApiService } from '../../core/services/api.service';
import type { IntegrationConnection, WmsOutboundCallbackLog } from '../../core/models/wms.types';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-integration-hub',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IconComponent, DialogModule, TooltipModule, TableModule],
  templateUrl: './integration-hub.component.html',
  styleUrl: './integration-hub.component.css',
})
export class IntegrationHubComponent implements OnInit {
  integrations: IntegrationConnection[] = [];
  iiotList: IntegrationConnection[] = [];
  enterpriseList: IntegrationConnection[] = [];

  // Outbound ERP Callbacks (Step 10)
  outboundCallbacks: WmsOutboundCallbackLog[] = [];
  isLoadingCallbacks = false;
  showPayloadModal = false;
  selectedCallbackForInspect: WmsOutboundCallbackLog | null = null;
  parsedPayloadJson: string = '';
  resendSuccessId: string | null = null;

  constructor(
    private wmsService: WmsService,
    private apiService: ApiService
  ) {}

  async ngOnInit(): Promise<void> {
    this.wmsService.integrations$.subscribe((i) => {
      this.integrations = i;
      this.iiotList = i.filter((item) => item.category === 'IIOT Product Suite');
      this.enterpriseList = i.filter((item) => item.category === 'Enterprise & Regulatory');
    });

    await this.loadOutboundCallbacks();
  }

  async loadOutboundCallbacks(): Promise<void> {
    this.isLoadingCallbacks = true;
    try {
      this.outboundCallbacks = await this.apiService.getOutboundCallbacks();
    } catch (err) {
      console.error('Failed to load outbound callbacks:', err);
    } finally {
      this.isLoadingCallbacks = false;
    }
  }

  inspectPayload(cb: WmsOutboundCallbackLog): void {
    this.selectedCallbackForInspect = cb;
    if (cb.payloadJson) {
      try {
        const obj = JSON.parse(cb.payloadJson);
        this.parsedPayloadJson = JSON.stringify(obj, null, 2);
      } catch {
        this.parsedPayloadJson = cb.payloadJson;
      }
    } else {
      this.parsedPayloadJson = JSON.stringify(
        {
          transmissionId: cb.transmissionId,
          dispatchCode: cb.dispatchCode,
          carrier: cb.carrierCode || 'Apex Cold Logistics',
          trackingNumber: cb.trackingNumber || 'TRK-9842109',
          ewayBillNumber: cb.ewayBillNumber || 'EWB-2026-9812401',
          totalUnitsShipped: cb.totalUnitsShipped,
          status: 'DELIVERED',
          timestamp: cb.sentAt || new Date().toISOString()
        },
        null,
        2
      );
    }
    this.showPayloadModal = true;
  }

  resendCallback(cb: WmsOutboundCallbackLog): void {
    this.resendSuccessId = cb.id;
    setTimeout(() => {
      this.resendSuccessId = null;
    }, 4000);
  }
}
