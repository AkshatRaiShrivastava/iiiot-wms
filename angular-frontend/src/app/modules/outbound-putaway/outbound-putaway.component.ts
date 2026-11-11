import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { BadgeModule } from 'primeng/badge';
import { IconComponent } from '../../core/components/icon/icon.component';
import { QrScannerComponent } from '../../core/components/qr-scanner/qr-scanner.component';
import { WmsService } from '../../core/services/wms.service';
import type { PutawayTask, SiteName, UserProfile } from '../../core/models/wms.types';
import { parseQRCodeData, printPalletQrLabel, printBinIndicatorQrLabel, generateQrDataUrl } from '../../core/utils/qr-label-printer';

export interface StagingBayPlacard {
  code: string;
  name: string;
  dockDoor: string;
  carrier: string;
  tempZone: string;
  qrDataUrl?: string;
}

@Component({
  selector: 'app-outbound-putaway',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    TableModule,
    ButtonModule,
    DialogModule,
    TagModule,
    InputTextModule,
    TooltipModule,
    BadgeModule,
    IconComponent,
    QrScannerComponent,
  ],
  templateUrl: './outbound-putaway.component.html',
  styleUrl: './outbound-putaway.component.css'
})
export class OutboundPutawayComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  currentUser: UserProfile | null = null;
  outboundTasks: PutawayTask[] = [];

  // Filter & Search
  searchQuery = '';
  statusFilter: 'ALL' | 'Pending' | 'Confirmed' = 'Pending';
  selectedEquipment = 'HPT-01 (Hand Pallet Truck)';

  // Active RF Transfer State
  activeTask: PutawayTask | null = null;
  scannedCartonLpn = '';
  scannedStageLane = '';
  selectedOverrideReason = 'Assigned Lane Full / Relocated';
  showOverrideModal = false;

  // Staging Bay Placards Modal State
  showPlacardsModal = false;
  stagingBays: StagingBayPlacard[] = [
    { code: 'STAGE-LANE-01', name: 'Staging Lane #01', dockDoor: 'DOCK-DOOR-01', carrier: 'Apex Cold Logistics', tempZone: 'Chilled / Ambient (+4°C)' },
    { code: 'STAGE-LANE-02', name: 'Staging Lane #02', dockDoor: 'DOCK-DOOR-02', carrier: 'BlueDart Express', tempZone: 'Ambient Standard (Ambient)' },
    { code: 'STAGE-LANE-03', name: 'Staging Lane #03', dockDoor: 'DOCK-DOOR-03', carrier: 'ColdEx Line', tempZone: 'Deep Freeze (-18°C)' },
    { code: 'STAGE-LANE-04', name: 'Staging Lane #04', dockDoor: 'DOCK-DOOR-04', carrier: 'TCI Cold Chain', tempZone: 'Pharma Cold Chain (+2°C to +8°C)' }
  ];

  // Equipment & Operator List
  equipmentList = [
    'HPT-01 (Hand Pallet Truck)',
    'HPT-02 (Hand Pallet Truck)',
    'FLT-01 (Electric Counterbalance Forklift)',
    'BOPT-03 (Ride-On Powered Pallet Truck)',
    'TROLLEY-OUT-01'
  ];

  scanFeedback: { type: 'success' | 'error' | 'warning' | 'none'; message: string } = {
    type: 'none',
    message: ''
  };

  constructor(public wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.refreshData();
    });

    this.wmsService.putawayTasks$.subscribe(() => {
      this.refreshData();
    });

    this.wmsService.currentUser$.subscribe((u) => {
      this.currentUser = u;
    });
  }

  refreshData(): void {
    // Filter strictly for Outbound Putaway tasks (TaskType is OUTBOUND_STAGING or destination is a Staging Bay)
    this.outboundTasks = this.wmsService.putawayTasks.filter((t) => {
      const isOutbound =
        t.taskType === 'OUTBOUND_STAGING' ||
        t.allocationRule === 'STAGE_TRANSFER' ||
        (t.directedBin && t.directedBin.toUpperCase().includes('STAGE-LANE')) ||
        (t.sourceLocation && t.sourceLocation.toUpperCase().includes('PACK-BENCH') && t.zone?.toLowerCase().includes('staging'));

      const matchesSite = !t.site || t.site === this.currentSite;
      return isOutbound && matchesSite;
    });

    // Auto-select first active pending task if current activeTask is completed or null
    if (!this.activeTask || this.activeTask.status === 'Confirmed') {
      const firstPending = this.outboundTasks.find((t) => t.status !== 'Confirmed');
      if (firstPending) {
        this.selectTask(firstPending);
      }
    } else {
      const refreshed = this.outboundTasks.find((t) => t.id === this.activeTask?.id);
      if (refreshed) this.activeTask = refreshed;
    }
  }

  get filteredTasks(): PutawayTask[] {
    const q = this.searchQuery.toLowerCase().trim();
    return this.outboundTasks.filter((t) => {
      const matchSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.fuaCode.toLowerCase().includes(q) ||
        t.skuCode.toLowerCase().includes(q) ||
        t.skuDescription?.toLowerCase().includes(q) ||
        t.directedBin.toLowerCase().includes(q) ||
        t.actualBin?.toLowerCase().includes(q);

      let matchStatus = true;
      if (this.statusFilter === 'Pending') {
        matchStatus = t.status !== 'Confirmed';
      } else if (this.statusFilter === 'Confirmed') {
        matchStatus = t.status === 'Confirmed';
      }

      return matchSearch && matchStatus;
    });
  }

  get pendingCount(): number {
    return this.outboundTasks.filter((t) => t.status !== 'Confirmed').length;
  }

  get completedCount(): number {
    return this.outboundTasks.filter((t) => t.status === 'Confirmed').length;
  }

  selectTask(task: PutawayTask): void {
    this.activeTask = task;
    this.scannedCartonLpn = '';
    this.scannedStageLane = '';
    this.scanFeedback = {
      type: 'none',
      message: `Selected task ${task.id}. Ready to scan carton and drop at staging bay.`
    };
  }

  // 1. Scan Carton / Box Barcode
  handleCartonScan(inputBarcode?: string): void {
    const rawVal = inputBarcode || this.scannedCartonLpn;
    if (!rawVal) {
      this.scanFeedback = { type: 'warning', message: 'Please scan or enter carton QR / LPN code.' };
      return;
    }
    const parsed = parseQRCodeData(rawVal);
    const scannedClean = rawVal.trim().toUpperCase();
    const barcode = (
      parsed['LPN'] ||
      parsed['PALLET_ID'] ||
      parsed['BOX'] ||
      parsed['CARTON'] ||
      parsed['SSCC'] ||
      parsed['RAW'] ||
      scannedClean
    ).trim().toUpperCase();

    // Robust multi-key match: by exact LPN, task Id, or substring containment
    const matching = this.outboundTasks.find((t) => {
      const taskLpn = t.fuaCode.trim().toUpperCase();
      const taskId = t.id.trim().toUpperCase();
      return (
        taskLpn === barcode ||
        taskId === barcode ||
        taskLpn === scannedClean ||
        taskId === scannedClean ||
        scannedClean.includes(taskLpn) ||
        scannedClean.includes(taskId) ||
        (barcode.length > 5 && taskLpn.includes(barcode))
      );
    });

    if (matching) {
      this.activeTask = matching;
      this.scannedCartonLpn = matching.fuaCode;
      this.scanFeedback = {
        type: 'success',
        message: `✓ Carton ${matching.fuaCode} verified! Please move to target staging lane: ${matching.directedBin}`
      };
    } else {
      this.scanFeedback = {
        type: 'error',
        message: `✕ Carton "${barcode}" not matched in pending Outbound Staging queue.`
      };
    }
  }

  // 2. Scan Destination Staging Lane
  async handleStageLaneScan(inputLane?: string): Promise<void> {
    if (!this.activeTask) {
      this.scanFeedback = { type: 'warning', message: 'No active task selected. Scan carton first.' };
      return;
    }

    const rawVal = inputLane || this.scannedStageLane;
    if (!rawVal) {
      this.scanFeedback = { type: 'warning', message: 'Please scan staging lane barcode.' };
      return;
    }
    const parsed = parseQRCodeData(rawVal);
    const laneBarcode = (parsed['LOC'] || parsed['BIN'] || parsed['RAW'] || rawVal).trim().toUpperCase();

    const targetLane = this.activeTask.directedBin.toUpperCase().trim();

    if (laneBarcode === targetLane || laneBarcode.includes(targetLane) || targetLane.includes(laneBarcode)) {
      await this.completePutawayToStaging(this.activeTask, targetLane);
    } else {
      this.scanFeedback = {
        type: 'error',
        message: `✕ Location Mismatch: Scanned '${laneBarcode}' does not match directed lane '${targetLane}'. Use Override if required.`
      };
    }
  }

  // 3. Confirm Putaway Drop-off to Staging Lane
  async completePutawayToStaging(task: PutawayTask, finalLane: string, overrideReason?: string): Promise<void> {
    const operator = this.currentUser?.name || 'ForkliftOperator';
    try {
      if (overrideReason) {
        await this.wmsService.confirmPutawayTaskWithOverride(
          task.id,
          finalLane,
          overrideReason,
          this.selectedEquipment,
          operator
        );
      } else {
        await this.wmsService.confirmPutawayTask(task.id, operator);
      }

      this.scanFeedback = {
        type: 'success',
        message: `✓ Success! Carton ${task.fuaCode} safely placed at ${finalLane}. Ready for trailer dispatch loading!`
      };
      this.scannedCartonLpn = '';
      this.scannedStageLane = '';
      this.showOverrideModal = false;
      this.refreshData();
    } catch (err: any) {
      this.scanFeedback = {
        type: 'error',
        message: `Error confirming putaway: ${err.message || 'Unknown error'}`
      };
    }
  }

  openOverrideDialog(): void {
    if (!this.activeTask) return;
    this.showOverrideModal = true;
  }

  async applyOverride(): Promise<void> {
    if (!this.activeTask || !this.scannedStageLane) return;
    await this.completePutawayToStaging(this.activeTask, this.scannedStageLane.trim().toUpperCase(), this.selectedOverrideReason);
  }

  printTaskLabel(task: PutawayTask): void {
    printPalletQrLabel({
      palletId: task.id,
      palletLpn: task.fuaCode,
      skuCode: task.skuCode,
      skuDescription: task.skuDescription,
      caseCount: task.qty,
      destination: task.directedBin,
      tempZone: task.zone,
      status: task.status,
      currentLocation: task.sourceLocation || 'PACK-BENCH-01'
    });
  }

  // --- Staging Bay Placards Methods ---
  async openPlacardsModal(): Promise<void> {
    this.showPlacardsModal = true;
    for (const bay of this.stagingBays) {
      if (!bay.qrDataUrl) {
        // Plain lane code as primary data payload for instant camera scan match
        bay.qrDataUrl = await generateQrDataUrl(bay.code);
      }
    }
  }

  printSingleBayPlacard(bay: StagingBayPlacard): void {
    printBinIndicatorQrLabel({
      binCode: bay.code,
      locatorCode: bay.code,
      zone: 'Dock Staging Bay',
      zoneName: `${bay.name} (${bay.dockDoor})`,
      tempZone: bay.tempZone,
      subinventory: 'OUTBOUND-STAGE',
      activeStatus: 'ACTIVE'
    });
  }

  async printAllBayPlacards(): Promise<void> {
    for (const bay of this.stagingBays) {
      await this.printSingleBayPlacard(bay);
    }
  }

  selectBayForScan(bay: StagingBayPlacard): void {
    this.scannedStageLane = bay.code;
    this.showPlacardsModal = false;
    this.handleStageLaneScan(bay.code);
  }
}
