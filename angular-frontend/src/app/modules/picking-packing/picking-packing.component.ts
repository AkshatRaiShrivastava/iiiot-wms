import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { PickTask, CartonItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-picking-packing',
  standalone: false,
  templateUrl: './picking-packing.component.html',
  styleUrl: './picking-packing.component.css',
})
export class PickingPackingComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  sitePicks: PickTask[] = [];
  filteredPicks: PickTask[] = [];
  cartons: CartonItem[] = [];

  activeSubTab: 'PickTasks' | 'MobilePick' | 'PackStation' = 'PickTasks';
  filter: 'All' | 'Short-Picks' | 'Exceptions' = 'All';

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.pickTasks$.subscribe(() => this.updateData());
    this.wmsService.cartons$.subscribe((c) => (this.cartons = c));
  }

  updateData(): void {
    this.sitePicks = this.wmsService.pickTasks.filter((pt) => pt.site === this.currentSite);
    this.applyFilter(this.filter);
  }

  applyFilter(f: 'All' | 'Short-Picks' | 'Exceptions'): void {
    this.filter = f;
    this.filteredPicks = this.sitePicks.filter((pt) => {
      if (f === 'Short-Picks' && pt.visionStatus !== 'Short') return false;
      if (f === 'Exceptions' && pt.status !== 'Exception') return false;
      return true;
    });
  }

  onConfirmPick(id: string): void {
    this.wmsService.confirmPickTask(id);
  }

  onWeighCarton(id: string): void {
    this.wmsService.packCarton(id, 24.51);
  }
}
