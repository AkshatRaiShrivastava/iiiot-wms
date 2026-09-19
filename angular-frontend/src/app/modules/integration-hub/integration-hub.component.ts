import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { IntegrationConnection } from '../../core/models/wms.types';

@Component({
  selector: 'app-integration-hub',
  standalone: false,
  templateUrl: './integration-hub.component.html',
  styleUrl: './integration-hub.component.css',
})
export class IntegrationHubComponent implements OnInit {
  integrations: IntegrationConnection[] = [];
  iiotList: IntegrationConnection[] = [];
  enterpriseList: IntegrationConnection[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.integrations$.subscribe((i) => {
      this.integrations = i;
      this.iiotList = i.filter((item) => item.category === 'IIOT Product Suite');
      this.enterpriseList = i.filter((item) => item.category === 'Enterprise & Regulatory');
    });
  }
}
