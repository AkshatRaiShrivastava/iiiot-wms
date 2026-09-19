import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { FuaItem, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-storage-fua',
  standalone: false,
  templateUrl: './storage-fua.component.html',
  styleUrl: './storage-fua.component.css',
})
export class StorageFuaComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteFuas: FuaItem[] = [];

  showSplitModal = false;
  selectedFuaId: string | null = null;
  splitQty = 10;

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.fuas$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteFuas = this.wmsService.fuas.filter((f) => f.site === this.currentSite);
  }

  onToggleQcHold(id: string): void {
    this.wmsService.toggleFuaQcHold(id);
  }

  onOpenSplitModal(id: string): void {
    this.selectedFuaId = id;
    this.showSplitModal = true;
  }

  onConfirmSplit(): void {
    if (this.selectedFuaId && this.splitQty > 0) {
      const fua = this.siteFuas.find((f) => f.id === this.selectedFuaId);
      if (fua) {
        const passQty = Math.max(0, fua.qty - this.splitQty);
        this.wmsService.splitLpn(this.selectedFuaId, passQty, this.splitQty, 'Quality Inspection Split');
      }
      this.showSplitModal = false;
    }
  }
}
