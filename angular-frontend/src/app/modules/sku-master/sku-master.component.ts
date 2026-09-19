import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SkuItem } from '../../core/models/wms.types';

@Component({
  selector: 'app-sku-master',
  standalone: false,
  templateUrl: './sku-master.component.html',
  styleUrl: './sku-master.component.css',
})
export class SkuMasterComponent implements OnInit {
  skus: SkuItem[] = [];
  showModal = false;

  uomOptions = [
    'EA (Each)',
    'CS (Case)',
    'BOX (Box)',
    'CTN (Carton)',
    'PLT (Pallet)',
    'KG (Kilogram)',
    'G (Gram)',
    'L (Liter)',
    'ML (Milliliter)',
    'MT (Metric Tonne)',
    'DRUM (Drum/Barrel)',
    'BAG (Bag/Sack)',
    'CRATE (Plastic Crate)',
    'PK (Pack/Bundle)',
    'TOTE (Tote Container)',
    'CAN (Canister)',
  ];

  tempZoneOptions = [
    'Ambient (+15°C to +25°C)',
    'Chilled (+2°C to +8°C)',
    'Freezer (-18°C to -25°C)',
    'Deep Freeze (-30°C)',
  ];

  newSku = {
    code: '',
    description: '',
    clientId: 'cli-01',
    clientName: 'Annapurna Frozen Foods',
    presentation: 'Box of 10kg',
    uom: 'CS (Case)',
    fefoEnabled: true,
    tempRequirement: 'Freezer (-18°C)' as const,
    status: 'Active' as const,
    weightKg: 10.0,
    grossWeightKg: 10.8,
    tareWeightKg: 0.8,
    weightTolerancePct: 2.0,
  };

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.skus$.subscribe((s) => (this.skus = s));
  }

  onAdd(): void {
    if (this.newSku.code && this.newSku.description) {
      this.wmsService.addSku(this.newSku);
      this.newSku.code = '';
      this.newSku.description = '';
      this.showModal = false;
    }
  }

  onDelete(id: string): void {
    this.wmsService.deleteSku(id);
  }
}
