import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { PutawayTask, SiteName } from '../../core/models/wms.types';

@Component({
  selector: 'app-receiving-putaway',
  standalone: false,
  templateUrl: './receiving-putaway.component.html',
  styleUrl: './receiving-putaway.component.css',
})
export class ReceivingPutawayComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteTasks: PutawayTask[] = [];

  // View Mode: 'dual' (Scanner + Table) | 'scanner' (Mobile RF Feed) | 'table' (Registry Table)
  viewMode: 'dual' | 'scanner' | 'table' = 'dual';

  // RF Terminal Scanner State
  scannedPalletLpn = '';
  activeTask: PutawayTask | null = null;
  scannedBinBarcode = '';
  overrideReason = 'Chamber Full / Bin Occupied';
  showScanOverrideModal = false;

  scanFeedback: { type: 'success' | 'error' | 'warning' | 'none'; message: string } = {
    type: 'none',
    message: '',
  };

  // Table Modal Override
  showOverrideModal = false;
  selectedTaskId: string | null = null;
  newLocation = '';

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.putawayTasks$.subscribe(() => this.updateData());
  }

  updateData(): void {
    this.siteTasks = this.wmsService.putawayTasks.filter((p) => p.site === this.currentSite);
    
    // Auto select first pending task for scanner if activeTask is null or completed
    if (this.siteTasks.length > 0) {
      if (!this.activeTask || this.activeTask.status === 'Confirmed') {
        const pending = this.siteTasks.find((t) => t.status !== 'Confirmed');
        if (pending) {
          this.selectTaskForScan(pending);
        }
      }
    }
  }

  selectTaskForScan(task: PutawayTask): void {
    this.activeTask = task;
    this.scannedPalletLpn = task.fuaCode;
    this.scannedBinBarcode = '';
    this.scanFeedback = { type: 'none', message: '' };
  }

  onPalletLpnInput(): void {
    const found = this.siteTasks.find(
      (t) => t.fuaCode.toLowerCase() === this.scannedPalletLpn.trim().toLowerCase()
    );
    if (found) {
      this.activeTask = found;
      this.scanFeedback = { type: 'none', message: '' };
    }
  }

  onSimulateScanDirectedBin(): void {
    if (this.activeTask) {
      // Extract raw bin name without parenthetical descriptors
      const rawBin = this.activeTask.directedBin.split('(')[0].trim();
      this.scannedBinBarcode = rawBin;
      this.verifyAndConfirmBinScan();
    }
  }

  verifyAndConfirmBinScan(): void {
    if (!this.activeTask) return;

    if (!this.scannedBinBarcode.trim()) {
      this.scanFeedback = {
        type: 'warning',
        message: 'Please scan or enter target bin barcode.',
      };
      return;
    }

    const expectedBinClean = this.activeTask.directedBin.split('(')[0].trim().toLowerCase();
    const scannedClean = this.scannedBinBarcode.trim().toLowerCase();

    if (scannedClean === expectedBinClean || expectedBinClean.includes(scannedClean) || scannedClean.includes(expectedBinClean)) {
      // Exact Match - Auto Confirm
      this.wmsService.confirmPutawayTask(this.activeTask.id);
      this.scanFeedback = {
        type: 'success',
        message: `✓ Success! Pallet [${this.activeTask.fuaCode}] confirmed at ${this.activeTask.directedBin}`,
      };
      this.scannedBinBarcode = '';
      
      // Auto advance to next task after 1.2s
      setTimeout(() => {
        const nextPending = this.siteTasks.find((t) => t.status !== 'Confirmed');
        if (nextPending) {
          this.selectTaskForScan(nextPending);
        } else {
          this.activeTask = null;
        }
      }, 1200);
    } else {
      // Mismatch
      this.scanFeedback = {
        type: 'error',
        message: `⚠️ Bin Mismatch! Scanned [${this.scannedBinBarcode}] does not match Directed Bin [${this.activeTask.directedBin}]. Click 'Override Bin' to confirm alternate location.`,
      };
    }
  }

  openScanOverrideModal(): void {
    if (this.activeTask) {
      this.showScanOverrideModal = true;
    }
  }

  confirmScanOverride(): void {
    if (this.activeTask && this.scannedBinBarcode) {
      this.wmsService.confirmPutawayTaskWithOverride(
        this.activeTask.id,
        this.scannedBinBarcode.trim(),
        this.overrideReason
      );
      this.scanFeedback = {
        type: 'success',
        message: `✓ Location Override Confirmed! Pallet stored at [${this.scannedBinBarcode.trim()}]`,
      };
      this.showScanOverrideModal = false;
      this.scannedBinBarcode = '';

      setTimeout(() => {
        const nextPending = this.siteTasks.find((t) => t.status !== 'Confirmed');
        if (nextPending) {
          this.selectTaskForScan(nextPending);
        } else {
          this.activeTask = null;
        }
      }, 1200);
    }
  }

  onConfirmPutaway(id: string): void {
    this.wmsService.confirmPutawayTask(id);
  }

  onOpenOverrideModal(id: string): void {
    this.selectedTaskId = id;
    this.showOverrideModal = true;
  }

  onConfirmOverride(): void {
    if (this.selectedTaskId && this.newLocation) {
      this.wmsService.confirmPutawayTaskWithOverride(
        this.selectedTaskId,
        this.newLocation,
        'Chamber Full Override'
      );
      this.showOverrideModal = false;
      this.newLocation = '';
    }
  }

  get pendingCount(): number {
    return this.siteTasks.filter((t) => t.status !== 'Confirmed').length;
  }

  get confirmedCount(): number {
    return this.siteTasks.filter((t) => t.status === 'Confirmed').length;
  }
}
