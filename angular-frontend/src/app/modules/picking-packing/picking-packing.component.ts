import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { ApiService } from '../../core/services/api.service';
import type {
  PickTask,
  CartonItem,
  SiteName,
  WmsCartonBoxMaster,
  ComplianceLabelRenderResultDto,
  WmsComplianceLabelRule,
  CartonScanItem
} from '../../core/models/wms.types';

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { ProgressBarModule } from 'primeng/progressbar';
import { BadgeModule } from 'primeng/badge';
import { QrScannerComponent } from '../../core/components/qr-scanner/qr-scanner.component';
import { printBoxCartonQrLabel, printLpnQrLabel, printBinIndicatorQrLabel, printSkuBarcodeLabel, parseQRCodeData } from '../../core/utils/qr-label-printer';

@Component({
  selector: 'app-picking-packing',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    TagModule,
    ButtonModule,
    InputTextModule,
    DialogModule,
    TooltipModule,
    ProgressBarModule,
    BadgeModule,
    QrScannerComponent,
  ],
  templateUrl: './picking-packing.component.html',
  styleUrl: './picking-packing.component.css',
})
export class PickingPackingComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  sitePicks: PickTask[] = [];
  filteredPicks: PickTask[] = [];
  cartons: CartonItem[] = [];
  boxMasters: WmsCartonBoxMaster[] = [];

  activeSubTab: 'PickTasks' | 'MobilePick' | 'PackStation' = 'PickTasks';
  filter: 'All' | 'Pending' | 'In Progress' | 'Complete' | 'Short-Picks' | 'Exceptions' = 'All';
  searchQuery: string = '';

  // --- Oracle MSCA Outbound Packing Workflows ---
  mscaMode: 'PICK' | 'PACK' | 'UNPACK' | 'SPLIT' | 'CONSOLIDATE' | 'BULK_PACK' = 'PICK';
  
  // Pack Task State
  packTargetLpn: string = 'LPN-OUT-8801';
  packSku: string = 'SKU-FZ-MEAT-01';
  packQty: number = 5;
  packUom: string = 'CS';
  packSubinventory: string = 'STAGE';
  packLocator: string = 'STAGE-LANE-01';

  // Unpack Task State
  unpackSourceLpn: string = 'LPN-TEST-9999';
  unpackSku: string = 'SKU-FZ-MEAT-01';
  unpackQty: number = 2;
  unpackToLocation: string = 'BIN-CHAMBER-01-A01';
  unpackReason: string = 'Inspection / loose breakdown';

  // Split Task State
  splitSourceLpn: string = 'LPN-TEST-9999';
  splitTargetLpn: string = 'LPN-TEST-8888';
  splitSku: string = 'SKU-FZ-MEAT-01';
  splitQty: number = 1;

  // Consolidate Task State
  consParentLpn: string = 'PALLET-EUR-9001';
  consChildLpnInput: string = 'LPN-OUT-8801';
  consChildLpns: string[] = ['LPN-OUT-8801', 'LPN-TEST-9999'];

  // Bulk Pack State
  bulkCriteriaType: 'ORDER' | 'WAVE' | 'CARRIER' = 'ORDER';
  bulkCriteriaValue: string = 'ORD-2026-001';
  bulkAutoCartonize: boolean = true;

  // Mobile Operation Feedback
  mscaLoading: boolean = false;
  mscaMessage: string = '';
  mscaError: string = '';

  // --- Handheld Mobile RF Pick Simulator State ---
  activeRfTask: PickTask | null = null;
  rfStep: 'SELECT_TASK' | 'SCAN_BIN' | 'SCAN_LPN' | 'CONFIRM_QTY' | 'DROP_STAGING' | 'SUCCESS' = 'SELECT_TASK';
  rfInput: string = '';
  rfEnteredQty: number = 0;
  rfDropLocation: string = 'STAGE-LANE-01';
  rfTargetLpn: string = 'LPN-OUT-CARTON-8801';
  rfErrorMessage: string = '';
  rfLog: { time: string; msg: string; type: 'info' | 'success' | 'warn' }[] = [];

  // --- Oracle WMS Short-Pick & Discrepancy Exception State ---
  isShortPickModalOpen: boolean = false;
  shortPickFoundQty: number = 0;
  shortPickReason: string = 'PHYSICAL_SHORTAGE';
  shortPickReasons = [
    { code: 'PHYSICAL_SHORTAGE', label: 'Physical Shortage (Bin Low / Insufficient Stock)' },
    { code: 'DAMAGED_CARTONS', label: 'Damaged Goods / Packaging Compromised' },
    { code: 'BIN_EMPTY', label: 'Bin Completely Empty (Stock Out)' },
    { code: 'EXPIRED_LOT', label: 'Expired Lot / Non-Conforming Shelf Life' },
    { code: 'WRONG_BARCODE', label: 'Mismatched Barcode / Sku Discrepancy' },
    { code: 'MATERIAL_HOLD', label: 'Material on Quality / Quarantine Hold' },
  ];
  isSubmittingShortPick: boolean = false;
  shortPickResult: any = null;

  // --- Pack Station State ---
  selectedBoxMaster: WmsCartonBoxMaster | null = null;
  selectedCartonForPacking: CartonItem | null = null;
  packOperator: string = 'Anil Gupta (Pack Specialist)';
  scaleGrossWeightKg: number = 24.50;
  scaleTareWeightKg: number = 1.20;
  isScaleTared: boolean = true;
  isPrintingLabel: boolean = false;
  printFeedbackMessage: string = '';

  // Step 7: Scan-to-Box Items & Scale Variance State
  cartonScanItems: CartonScanItem[] = [];
  scanItemBarcode: string = '';
  cartonSearchLpn: string = '';
  scanFeedback: { type: 'success' | 'warn' | 'error'; message: string } | null = null;
  showComplianceLabelModal: boolean = false;
  generatedSscc18: string = '(00) 008901234567890128';

  get theoreticalWeightKg(): number {
    const itemsWeight = this.cartonScanItems.reduce((acc, it) => acc + (it.scannedQty * it.unitWeightKg), 0);
    const tare = this.scaleTareWeightKg || this.selectedBoxMaster?.tareWeightKg || 1.20;
    return Number((itemsWeight + tare).toFixed(2));
  }

  get weightVariancePct(): number {
    if (!this.theoreticalWeightKg || this.theoreticalWeightKg === 0) return 0;
    return Number((((this.scaleGrossWeightKg - this.theoreticalWeightKg) / this.theoreticalWeightKg) * 100).toFixed(1));
  }

  get isWeightWithinTolerance(): boolean {
    return Math.abs(this.weightVariancePct) <= 3.0;
  }

  get allCartonItemsPacked(): boolean {
    return this.cartonScanItems.length > 0 && this.cartonScanItems.every(i => i.scannedQty >= i.targetQty);
  }

  // --- Phase 2: Customer Compliance Label Format State ---
  complianceLabelResult: ComplianceLabelRenderResultDto | null = null;
  complianceRules: WmsComplianceLabelRule[] = [];
  selectedCustomerTierForLabel: string = 'Gold';




  get hasCartonDamagedHold(): boolean {
    return this.cartonScanItems.some(i => i.qcStatus === 'DAMAGED_HOLD');
  }

  constructor(
    private wmsService: WmsService,
    private apiService: ApiService,
    public router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const tab = params['tab'];
      if (tab) {
        if (['PickTasks', 'MobilePick', 'PackStation'].includes(tab)) {
          this.activeSubTab = tab as any;
        } else if (tab === 'pick-tasks' || tab === 'picktasks' || tab === 'picks') {
          this.activeSubTab = 'PickTasks';
        } else if (tab === 'mobile-pick' || tab === 'mobile' || tab === 'rf') {
          this.activeSubTab = 'MobilePick';
        } else if (tab === 'pack-station' || tab === 'packstation' || tab === 'pack') {
          this.activeSubTab = 'PackStation';
        }
      }
    });
    this.wmsService.pickingPackingActiveSubTab$.subscribe((tab) => {
      if (tab && ['PickTasks', 'MobilePick', 'PackStation'].includes(tab)) {
        this.activeSubTab = tab;
      }
    });

    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.pickTasks$.subscribe(() => this.updateData());
    this.wmsService.cartons$.subscribe((c) => {
      this.cartons = c;
      if (this.cartons.length > 0 && !this.selectedCartonForPacking) {
        this.onSelectCarton(this.cartons[0]);
      }
    });
    this.loadBoxMasters();
    this.loadComplianceRules();
    this.wmsService.refreshOutboundData();
  }

  async loadComplianceRules(): Promise<void> {
    try {
      this.complianceRules = await this.apiService.getComplianceLabelRules();
    } catch (err) {
      console.warn('Failed loading compliance rules', err);
    }
  }

  async loadBoxMasters(): Promise<void> {
    try {
      this.boxMasters = await this.apiService.getCartonBoxMasters();
      if (this.boxMasters.length > 0 && !this.selectedBoxMaster) {
        this.selectedBoxMaster = this.boxMasters[0];
      }
    } catch (err) {
      console.warn('Failed loading box masters', err);
    }
  }

  updateData(): void {
    this.sitePicks = this.wmsService.pickTasks.filter((pt) => pt.site === this.currentSite);
    this.applyFilter(this.filter);

    // If an RF task is active, keep it in sync with updated list
    if (this.activeRfTask) {
      const fresh = this.sitePicks.find((p) => p.id === this.activeRfTask?.id);
      if (fresh) this.activeRfTask = fresh;
    }
  }

  // --- KPI Computed Metrics (In One Row) ---
  get totalAssignedCount(): number {
    return this.sitePicks.length;
  }

  get pendingPicksCount(): number {
    return this.sitePicks.filter((p) => p.status === 'Assigned').length;
  }

  get inProgressPicksCount(): number {
    return this.sitePicks.filter((p) => p.status === 'In Progress').length;
  }

  get completedPicksCount(): number {
    return this.sitePicks.filter((p) => p.status === 'Complete' || p.status === 'ShortComplete').length;
  }

  get shortPicksCount(): number {
    return this.sitePicks.filter((p) => p.status === 'ShortComplete' || p.visionStatus === 'Short' || (p.shortQty && p.shortQty > 0)).length;
  }

  applyFilter(f: 'All' | 'Pending' | 'In Progress' | 'Complete' | 'Short-Picks' | 'Exceptions'): void {
    this.filter = f;
    const q = this.searchQuery.toLowerCase().trim();

    this.filteredPicks = this.sitePicks.filter((pt) => {
      const matchFilter =
        f === 'All' ||
        (f === 'Pending' && pt.status === 'Assigned') ||
        (f === 'In Progress' && pt.status === 'In Progress') ||
        (f === 'Complete' && (pt.status === 'Complete' || pt.status === 'ShortComplete')) ||
        (f === 'Short-Picks' && (pt.status === 'ShortComplete' || pt.visionStatus === 'Short' || (pt.shortQty && pt.shortQty > 0))) ||
        (f === 'Exceptions' && pt.status === 'Exception');

      const matchSearch =
        !q ||
        pt.taskId.toLowerCase().includes(q) ||
        pt.waveId.toLowerCase().includes(q) ||
        pt.skuCode.toLowerCase().includes(q) ||
        pt.skuDescription.toLowerCase().includes(q) ||
        pt.fromLocation.toLowerCase().includes(q) ||
        pt.operatorName.toLowerCase().includes(q);

      return matchFilter && matchSearch;
    });
  }

  // --- Quick Confirm Pick Task from Table ---
  async onConfirmPick(id: string): Promise<void> {
    const task = this.sitePicks.find((p) => p.id === id);
    if (!task) return;
    await this.wmsService.confirmPickTask(id, task.qty, task.operatorName, 'STAGE-LANE-01');
    this.playAudioBeep(880, 100);
  }

  // --- Handheld Mobile RF Scanner Workflow Emulator ---
  openRfTask(task: PickTask): void {
    this.activeRfTask = task;
    this.activeSubTab = 'MobilePick';
    this.rfStep = 'SCAN_BIN';
    this.rfInput = '';
    this.rfErrorMessage = '';
    this.rfEnteredQty = task.qty;
    this.rfLog = [
      {
        time: new Date().toLocaleTimeString(),
        msg: `Task ${task.taskId} loaded: Pick ${task.qty} of ${task.skuCode}`,
        type: 'info',
      },
    ];
  }

  selectRfTask(task: PickTask): void {
    this.openRfTask(task);
  }

  submitRfInput(): void {
    if (!this.activeRfTask) return;
    this.rfErrorMessage = '';
    const input = this.rfInput.trim();

    switch (this.rfStep) {
      case 'SCAN_BIN':
        // Expecting worker to scan source locator
        if (input.toUpperCase() === this.activeRfTask.fromLocation.toUpperCase()) {
          this.playAudioBeep(880, 100);
          this.wmsService.taskConfirmationService.scanned(this.activeRfTask.fromLocation, 'Source Bin Verified');
          this.rfLog.unshift({
            time: new Date().toLocaleTimeString(),
            msg: `Bin Verified: ${this.activeRfTask.fromLocation}`,
            type: 'success',
          });
          this.rfStep = 'SCAN_LPN';
          this.rfInput = '';
        } else {
          this.playAudioBuzz();
          this.wmsService.taskConfirmationService.taskFailed('Location Mismatch', `Expected: ${this.activeRfTask.fromLocation}, Scanned: ${input || 'EMPTY'}`);
          this.rfErrorMessage = `WRONG LOCATION! Expected: ${this.activeRfTask.fromLocation}, Scanned: ${input || 'EMPTY'}`;
        }
        break;

      case 'SCAN_LPN':
        // Worker verifies Pallet / Container LPN
        const expectedLpn = this.activeRfTask.allocatedFuaId || 'LPN-BHW-2026-000101-PLT-FZ';
        if (input.length > 0) {
          this.playAudioBeep(880, 100);
          this.wmsService.taskConfirmationService.scanned(input, 'Source Pallet / LPN Confirmed');
          this.rfLog.unshift({
            time: new Date().toLocaleTimeString(),
            msg: `LPN Confirmed: ${input}`,
            type: 'success',
          });
          this.rfStep = 'CONFIRM_QTY';
          this.rfInput = String(this.activeRfTask.qty);
        } else {
          this.playAudioBuzz();
          this.wmsService.taskConfirmationService.taskFailed('LPN Required', 'Please scan source pallet LPN barcode.');
          this.rfErrorMessage = `Please scan source pallet LPN barcode.`;
        }
        break;

      case 'CONFIRM_QTY':
        const qty = parseFloat(input);
        if (isNaN(qty) || qty <= 0) {
          this.playAudioBuzz();
          this.wmsService.taskConfirmationService.taskFailed('Invalid Quantity', 'Please enter a valid pick quantity.');
          this.rfErrorMessage = `Invalid quantity entered!`;
          return;
        }
        if (qty > this.activeRfTask.qty) {
          this.playAudioBuzz();
          this.wmsService.taskConfirmationService.taskFailed('Quantity Exceeded', `Cannot pick more than allocated quantity (${this.activeRfTask.qty})!`);
          this.rfErrorMessage = `Cannot pick more than allocated quantity (${this.activeRfTask.qty})!`;
          return;
        }
        this.rfEnteredQty = qty;
        this.playAudioBeep(880, 100);
        this.wmsService.taskConfirmationService.taskUpdated('Quantity Confirmed', `${qty} / ${this.activeRfTask.qty} units selected for pick`);
        this.rfLog.unshift({
          time: new Date().toLocaleTimeString(),
          msg: `Qty Confirmed: ${qty} / ${this.activeRfTask.qty} units`,
          type: 'success',
        });
        this.rfStep = 'DROP_STAGING';
        this.rfInput = this.activeRfTask.toLocation || 'STAGE-LANE-01';
        break;

      case 'DROP_STAGING':
        if (input.length > 0) {
          this.executeRfPickCompletion(input);
        } else {
          this.playAudioBuzz();
          this.rfErrorMessage = `Please scan drop staging lane or target LPN.`;
        }
        break;
    }
  }

  quickFillRf(val: string): void {
    this.rfInput = val;
    this.submitRfInput();
  }

  async executeRfPickCompletion(dropLocation: string): Promise<void> {
    if (!this.activeRfTask) return;
    try {
      await this.wmsService.confirmPickTask(
        this.activeRfTask.id,
        this.rfEnteredQty,
        this.activeRfTask.operatorName || 'RF-OPERATOR',
        this.rfTargetLpn
      );
      this.playAudioSuccessFanfare();
      this.rfStep = 'SUCCESS';
      this.rfLog.unshift({
        time: new Date().toLocaleTimeString(),
        msg: `Task ${this.activeRfTask.taskId} COMPLETED! Dropped at ${dropLocation}.`,
        type: 'success',
      });
    } catch (err: any) {
      this.playAudioBuzz();
      this.rfErrorMessage = err?.message || 'Failed to complete pick task in backend database.';
    }
  }

  resetRfTerminal(): void {
    this.activeRfTask = null;
    this.rfStep = 'SELECT_TASK';
    this.rfInput = '';
    this.rfErrorMessage = '';
  }

  generateNewLpn(prefix: string = 'LPN-OUT'): string {
    const timestamp = Date.now().toString().slice(-4);
    const rand = Math.floor(100 + Math.random() * 900);
    return `${prefix}-${timestamp}-${rand}`;
  }

  setMscaMode(mode: 'PICK' | 'PACK' | 'UNPACK' | 'SPLIT' | 'CONSOLIDATE' | 'BULK_PACK'): void {
    this.mscaMode = mode;
    this.mscaMessage = '';
    this.mscaError = '';
  }

  async executeMobilePack(): Promise<void> {
    if (!this.packTargetLpn || !this.packSku || !this.packQty || this.packQty <= 0) {
      this.mscaError = 'Please specify Target LPN, SKU, and positive Quantity.';
      this.playAudioBuzz();
      return;
    }
    this.mscaLoading = true;
    this.mscaError = '';
    try {
      const res = await this.apiService.mobilePack({
        targetLpn: this.packTargetLpn.trim(),
        skuCode: this.packSku.trim(),
        qty: Number(this.packQty),
        uom: this.packUom || 'CS',
        fromLocation: this.packLocator,
        operatorName: this.wmsService.currentUser?.username || 'RF-PACKER',
        site: this.currentSite
      });
      if (res && res.success) {
        this.playAudioSuccessFanfare();
        this.mscaMessage = `SUCCESS: Packed ${res.totalUnitsPacked || this.packQty} units into ${res.cartonId}. Total Wt: ${res.currentWeightKg?.toFixed(2)} kg.`;
        this.rfLog.unshift({
          time: new Date().toLocaleTimeString(),
          msg: `PACK: ${this.packQty}x ${this.packSku} into ${this.packTargetLpn}`,
          type: 'success'
        });
      } else {
        throw new Error(res?.message || 'Pack operation rejected by server.');
      }
    } catch (err: any) {
      this.playAudioBuzz();
      this.mscaError = err?.message || 'Failed to execute mobile pack task.';
    } finally {
      this.mscaLoading = false;
    }
  }

  async executeMobileUnpack(): Promise<void> {
    if (!this.unpackSourceLpn || !this.unpackSku || !this.unpackQty || this.unpackQty <= 0) {
      this.mscaError = 'Please specify Source LPN, SKU, and Quantity to unpack.';
      this.playAudioBuzz();
      return;
    }
    this.mscaLoading = true;
    this.mscaError = '';
    try {
      const res = await this.apiService.mobileUnpack({
        sourceLpn: this.unpackSourceLpn.trim(),
        skuCode: this.unpackSku.trim(),
        qty: Number(this.unpackQty),
        toLocation: this.unpackToLocation || 'STAGE-LANE-01',
        reason: this.unpackReason || 'Loose item extraction',
        operatorName: this.wmsService.currentUser?.username || 'RF-PACKER',
        site: this.currentSite
      });
      if (res && res.success) {
        this.playAudioSuccessFanfare();
        this.mscaMessage = `SUCCESS: Unpacked ${this.unpackQty} units of ${this.unpackSku} from ${res.cartonId}. Loose items moved to ${this.unpackToLocation}.`;
        this.rfLog.unshift({
          time: new Date().toLocaleTimeString(),
          msg: `UNPACK: ${this.unpackQty}x ${this.unpackSku} extracted from ${this.unpackSourceLpn}`,
          type: 'success'
        });
      } else {
        throw new Error(res?.message || 'Unpack operation rejected by server.');
      }
    } catch (err: any) {
      this.playAudioBuzz();
      this.mscaError = err?.message || 'Failed to execute mobile unpack task.';
    } finally {
      this.mscaLoading = false;
    }
  }

  async executeMobileSplit(): Promise<void> {
    if (!this.splitSourceLpn || !this.splitTargetLpn || !this.splitSku || !this.splitQty || this.splitQty <= 0) {
      this.mscaError = 'Please specify Source LPN, Target LPN, SKU, and Split Quantity.';
      this.playAudioBuzz();
      return;
    }
    this.mscaLoading = true;
    this.mscaError = '';
    try {
      const res = await this.apiService.mobileSplit({
        sourceLpn: this.splitSourceLpn.trim(),
        targetLpn: this.splitTargetLpn.trim(),
        skuCode: this.splitSku.trim(),
        splitQty: Number(this.splitQty),
        operatorName: this.wmsService.currentUser?.username || 'RF-PACKER',
        site: this.currentSite
      });
      if (res && res.success) {
        this.playAudioSuccessFanfare();
        this.mscaMessage = `SUCCESS: Split ${this.splitQty} units of ${this.splitSku} from ${this.splitSourceLpn} into ${res.cartonId}.`;
        this.rfLog.unshift({
          time: new Date().toLocaleTimeString(),
          msg: `SPLIT: ${this.splitQty}x ${this.splitSku} from ${this.splitSourceLpn} -> ${this.splitTargetLpn}`,
          type: 'success'
        });
      } else {
        throw new Error(res?.message || 'Split operation rejected by server.');
      }
    } catch (err: any) {
      this.playAudioBuzz();
      this.mscaError = err?.message || 'Failed to execute mobile split task.';
    } finally {
      this.mscaLoading = false;
    }
  }

  async executeMobileConsolidate(): Promise<void> {
    if (!this.consParentLpn || !this.consChildLpnInput) {
      this.mscaError = 'Please specify Master / Parent LPN and Child LPN to nest.';
      this.playAudioBuzz();
      return;
    }
    this.mscaLoading = true;
    this.mscaError = '';
    try {
      const res = await this.apiService.nestLpn(this.consParentLpn.trim(), this.consChildLpnInput.trim(), this.currentSite, this.wmsService.currentUser?.username || 'RF-PACKER');
      if (res && res.success !== false) {
        this.playAudioSuccessFanfare();
        if (!this.consChildLpns.includes(this.consChildLpnInput.trim())) {
          this.consChildLpns.push(this.consChildLpnInput.trim());
        }
        this.mscaMessage = `SUCCESS: Nested child LPN ${this.consChildLpnInput} under Master Parent ${this.consParentLpn}. Multi-level nesting active.`;
        this.rfLog.unshift({
          time: new Date().toLocaleTimeString(),
          msg: `CONSOLIDATE: Nested ${this.consChildLpnInput} -> ${this.consParentLpn}`,
          type: 'success'
        });
        this.consChildLpnInput = '';
      } else {
        throw new Error(res?.message || 'Nesting operation failed.');
      }
    } catch (err: any) {
      this.playAudioBuzz();
      this.mscaError = err?.message || 'Failed to consolidate LPNs.';
    } finally {
      this.mscaLoading = false;
    }
  }

  async executeMobileBulkPack(): Promise<void> {
    if (!this.bulkCriteriaValue) {
      this.mscaError = 'Please specify Criteria Value (Order ID, Wave ID, or Carrier).';
      this.playAudioBuzz();
      return;
    }
    this.mscaLoading = true;
    this.mscaError = '';
    try {
      const res = await this.apiService.mobileBulkPack({
        criteriaType: this.bulkCriteriaType,
        criteriaValue: this.bulkCriteriaValue.trim(),
        autoCartonize: this.bulkAutoCartonize,
        site: this.currentSite,
        operatorName: this.wmsService.currentUser?.username || 'RF-PACKER'
      });
      if (res && res.success) {
        this.playAudioSuccessFanfare();
        this.mscaMessage = `SUCCESS: Bulk Pack completed. ${res.totalUnitsPacked || 0} units allocated into containers. Status: ${res.status}.`;
        this.rfLog.unshift({
          time: new Date().toLocaleTimeString(),
          msg: `BULK PACK: ${this.bulkCriteriaType}=${this.bulkCriteriaValue} completed`,
          type: 'success'
        });
      } else {
        throw new Error(res?.message || 'Bulk pack failed.');
      }
    } catch (err: any) {
      this.playAudioBuzz();
      this.mscaError = err?.message || 'Failed to execute bulk pack operation.';
    } finally {
      this.mscaLoading = false;
    }
  }

  // --- Short-Pick Exception Handling & Automated Cycle Count Generation ---
  openShortPickModal(): void {
    if (!this.activeRfTask) return;
    this.shortPickFoundQty = Math.max(0, this.rfEnteredQty < this.activeRfTask.qty ? this.rfEnteredQty : 0);
    this.shortPickReason = 'PHYSICAL_SHORTAGE';
    this.shortPickResult = null;
    this.isShortPickModalOpen = true;
  }

  closeShortPickModal(): void {
    this.isShortPickModalOpen = false;
  }

  async submitShortPick(): Promise<void> {
    if (!this.activeRfTask) return;
    if (this.shortPickFoundQty >= this.activeRfTask.qty) {
      alert(`Found quantity (${this.shortPickFoundQty}) must be less than allocated quantity (${this.activeRfTask.qty}) to register a short-pick exception.`);
      return;
    }
    this.isSubmittingShortPick = true;
    try {
      const res = await this.wmsService.shortPickTask(
        this.activeRfTask.id,
        this.shortPickFoundQty,
        this.shortPickReason,
        this.activeRfTask.operatorName || 'RF-OPERATOR',
        this.rfTargetLpn
      );
      this.playAudioBuzz();
      if (res) {
        this.shortPickResult = res;
        this.rfLog.unshift({
          time: new Date().toLocaleTimeString(),
          msg: `[SHORT-PICK] Picked: ${res.confirmedQty}/${this.activeRfTask.qty}. Short: ${res.shortQty}. Emergency Cycle Count ${res.cycleCountTaskId} dispatched!`,
          type: 'warn',
        });
        if (res.replacementTaskId) {
          this.rfLog.unshift({
            time: new Date().toLocaleTimeString(),
            msg: `[AUTO-REALLOCATE] Replacement Task ${res.replacementTaskId} automatically spawned from alternate clean inventory.`,
            type: 'info',
          });
        }
      }
      setTimeout(() => {
        this.isShortPickModalOpen = false;
        this.isSubmittingShortPick = false;
        this.rfStep = 'SUCCESS';
      }, 1500);
    } catch (err: any) {
      console.error('Short pick failed', err);
      this.rfErrorMessage = err?.message || 'Short pick exception submission failed.';
      this.isSubmittingShortPick = false;
    }
  }

  // --- Task Type Assignment & Packaging Badges ---
  getEquipmentIcon(taskType?: string): string {
    switch ((taskType || '').toUpperCase()) {
      case 'FORKLIFT': return 'truck';
      case 'REACH_TRUCK': return 'navigation';
      case 'PALLET_JACK': return 'activity';
      default: return 'shopping-cart';
    }
  }

  getEquipmentBadgeClass(taskType?: string): string {
    switch ((taskType || '').toUpperCase()) {
      case 'FORKLIFT': return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 dark:border-rose-800';
      case 'REACH_TRUCK': return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800';
      case 'PALLET_JACK': return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-300 dark:border-blue-800';
      default: return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700';
    }
  }

  getPackagingBadgeClass(pkgLevel?: string): string {
    switch ((pkgLevel || '').toLowerCase()) {
      case 'full_pallet': return 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-300 dark:border-purple-800';
      case 'case': return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800';
      default: return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800';
    }
  }

  getPickStatusSeverity(status?: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch ((status || '').toLowerCase()) {
      case 'complete': return 'success';
      case 'shortcomplete': return 'danger';
      case 'in progress': return 'info';
      case 'pending': return 'warn';
      default: return 'secondary';
    }
  }

  // --- Sound Effects using HTML5 Web Audio API ---
  private playAudioBeep(frequency: number, durationMs: number): void {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch { }
  }

  private playAudioBuzz(): void {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch { }
  }

  private playAudioSuccessFanfare(): void {
    this.playAudioBeep(523.25, 100);
    setTimeout(() => this.playAudioBeep(659.25, 100), 120);
    setTimeout(() => this.playAudioBeep(783.99, 200), 240);
  }

  // --- Pack Station & Dual Scale Weighing ---
  async onSelectCarton(c: CartonItem): Promise<void> {
    this.selectedCartonForPacking = c;
    this.generatedSscc18 = `(00) 008901234567${Math.floor(100000 + Math.random() * 900000)}`;

    // Dynamically fetch actual picked items from staging lanes for this order from backend API!
    try {
      const checklist = await this.apiService.getPackStationChecklist(c.orderId);
      if (checklist && checklist.items && checklist.items.length > 0) {
        this.cartonScanItems = checklist.items.map(item => {
          const isCartonVerified = c.visionStatus === 'Verified';
          const qty = item.packedQty && item.packedQty > 0 ? item.packedQty : (isCartonVerified ? item.targetQty : 0);
          return {
            id: item.id,
            skuCode: item.skuCode,
            skuDescription: item.skuDescription,
            targetQty: item.targetQty,
            scannedQty: qty,
            unitWeightKg: item.unitWeightKg || 1.5,
            status: (qty >= item.targetQty && item.targetQty > 0) ? 'PACKED' : (qty > 0 ? 'IN_PACKING' : 'PENDING')
          };
        });
      } else {
        const isCartonVerified = c.visionStatus === 'Verified';
        this.cartonScanItems = [
          { id: '1', skuCode: 'SKU-FZ-MEAT-01', skuDescription: 'Frozen Meat Cut A1 (20kg Box)', targetQty: 1, scannedQty: isCartonVerified ? 1 : 0, unitWeightKg: 18.8, status: isCartonVerified ? 'PACKED' : 'PENDING' }
        ];
      }
    } catch {
      const isCartonVerified = c.visionStatus === 'Verified';
      this.cartonScanItems = [
        { id: '1', skuCode: 'SKU-FZ-MEAT-01', skuDescription: 'Frozen Meat Cut A1 (20kg Box)', targetQty: 1, scannedQty: isCartonVerified ? 1 : 0, unitWeightKg: 18.8, status: isCartonVerified ? 'PACKED' : 'PENDING' }
      ];
    }

    // Inspect pre-pack QC status from PickTasks to prevent packing damaged lines!
    this.cartonScanItems.forEach(item => {
      const matchingPick = this.wmsService.pickTasks.find(p =>
        (p.orderId === c.orderId || p.waveId === c.orderId || !p.orderId) &&
        p.skuCode.toUpperCase() === item.skuCode.toUpperCase()
      );
      if (matchingPick) {
        item.qcStatus = matchingPick.prePackQcStatus || 'PENDING';
        item.damageReason = matchingPick.prePackQcDamageReason;
        item.damagedQty = matchingPick.prePackQcDamagedQty;
      } else {
        item.qcStatus = 'PASSED';
      }
    });

    // Sync IoT scale weight to match theoretical weight of packed contents + tare
    this.scaleGrossWeightKg = Number(this.theoreticalWeightKg.toFixed(2));

    if (this.hasCartonDamagedHold) {
      this.scanFeedback = {
        type: 'error',
        message: '🚨 PRE-PACK QC ALERT: Damaged item detected in this order! Damaged units are locked on HOLD and cannot be packed.'
      };
    } else {
      this.scanFeedback = null;
    }
  }

  onResetCartonToEmpty(): void {
    this.cartonScanItems.forEach(i => {
      i.scannedQty = 0;
      i.status = 'PENDING';
    });
    this.scaleGrossWeightKg = Number((this.scaleTareWeightKg || 1.20).toFixed(2));
    this.playAudioBeep(600, 100);
    this.scanFeedback = {
      type: 'warn',
      message: 'Carton contents cleared. Box tared to 1.20 kg. Ready for scan-to-box item induction.'
    };
  }

  onPackSingleUnit(item: CartonScanItem): void {
    if (item.qcStatus === 'DAMAGED_HOLD') {
      this.playAudioBuzz();
      this.scanFeedback = {
        type: 'error',
        message: `🚨 CANNOT PACK: ${item.skuCode} is on DAMAGED_HOLD in Pre-Pack QC!`
      };
      return;
    }
    if (item.scannedQty < item.targetQty) {
      item.scannedQty++;
      item.status = item.scannedQty >= item.targetQty ? 'PACKED' : 'IN_PACKING';
      this.scaleGrossWeightKg = Number(this.theoreticalWeightKg.toFixed(2));
      this.playAudioBeep(880, 100);
      this.scanFeedback = {
        type: 'success',
        message: `Packed: ${item.skuCode} (+1 unit into box). [${item.scannedQty}/${item.targetQty}]`
      };
    }
  }

  onUnpackSingleUnit(item: CartonScanItem): void {
    if (item.scannedQty > 0) {
      item.scannedQty--;
      item.status = item.scannedQty === 0 ? 'PENDING' : 'IN_PACKING';
      this.scaleGrossWeightKg = Number(this.theoreticalWeightKg.toFixed(2));
      this.playAudioBeep(650, 80);
      this.scanFeedback = {
        type: 'warn',
        message: `Removed: ${item.skuCode} (-1 unit from box). [${item.scannedQty}/${item.targetQty}]`
      };
    }
  }

  onScanItemBarcode(): void {
    const rawCode = this.scanItemBarcode.trim();
    if (!rawCode) return;
    const code = rawCode.toUpperCase();

    // Match by exact SKU, substring, item ID, or description
    const matched = this.cartonScanItems.find(i =>
      i.skuCode.toUpperCase() === code ||
      code.includes(i.skuCode.toUpperCase()) ||
      i.skuCode.toUpperCase().includes(code) ||
      (i.id && i.id.toUpperCase() === code)
    );

    if (matched) {
      if (matched.qcStatus === 'DAMAGED_HOLD') {
        this.playAudioBuzz();
        this.scanFeedback = {
          type: 'error',
          message: `🚨 CANNOT PACK DAMAGED ITEM: ${matched.skuCode} is on DAMAGED_HOLD in Pre-Pack QC (${matched.damageReason || 'Quarantined'}). Item is locked from packing!`
        };
        this.scanItemBarcode = '';
        return;
      }

      if (matched.scannedQty < matched.targetQty) {
        matched.scannedQty++;
        matched.status = matched.scannedQty >= matched.targetQty ? 'PACKED' : 'IN_PACKING';
        this.scaleGrossWeightKg = Number(this.theoreticalWeightKg.toFixed(2));
        this.playAudioBeep(880, 100);
        this.scanFeedback = {
          type: 'success',
          message: `Verified: ${matched.skuCode} (+1 unit packed). [${matched.scannedQty}/${matched.targetQty}]`
        };
      } else {
        this.playAudioBeep(440, 150);
        this.scanFeedback = {
          type: 'warn',
          message: `${matched.skuCode} is already fully packed for this container (${matched.scannedQty}/${matched.targetQty})!`
        };
      }
    } else {
      this.playAudioBuzz();
      this.scanFeedback = {
        type: 'error',
        message: `Mismatched Item Barcode: "${rawCode}" does not belong to carton ${this.selectedCartonForPacking?.cartonId}! (Order: ${this.selectedCartonForPacking?.orderId})`
      };
    }
    this.scanItemBarcode = '';
  }

  onAutoPackAllItems(): void {
    const damaged = this.cartonScanItems.filter(i => i.qcStatus === 'DAMAGED_HOLD');
    const packable = this.cartonScanItems.filter(i => i.qcStatus !== 'DAMAGED_HOLD');

    packable.forEach(i => {
      i.scannedQty = i.targetQty;
      i.status = 'PACKED';
    });
    this.scaleGrossWeightKg = Number(this.theoreticalWeightKg.toFixed(2));

    if (damaged.length > 0) {
      this.playAudioBuzz();
      this.scanFeedback = {
        type: 'warn',
        message: `Auto-packed ${packable.length} verified item(s). Skipped ${damaged.length} DAMAGED line(s) held in quarantine!`
      };
    } else {
      this.playAudioSuccessFanfare();
      this.scanFeedback = {
        type: 'success',
        message: 'All carton SKU lines successfully scanned, verified, and sealed!'
      };
    }
  }

  openComplianceLabelModal(carton: CartonItem): void {
    this.selectedCartonForPacking = carton;
    this.generatedSscc18 = `(00) 008901234567${Math.floor(100000 + Math.random() * 900000)}`;
    this.showComplianceLabelModal = true;
  }

  onTareScale(): void {
    this.scaleTareWeightKg = this.selectedBoxMaster?.tareWeightKg || 1.20;
    this.isScaleTared = true;
    this.playAudioBeep(700, 80);
  }

  async onWeighAndPackCarton(cartonId: string): Promise<void> {
    if (this.hasCartonDamagedHold) {
      this.playAudioBuzz();
      alert('🚨 PACKING BLOCKED: Cannot seal carton! One or more lines failed Pre-Pack QC and are flagged DAMAGED_HOLD. Remove or replace damaged units first.');
      return;
    }
    await this.wmsService.packCarton(cartonId, this.scaleGrossWeightKg, this.packOperator);
    this.playAudioSuccessFanfare();
  }

  async printShippingCartonLabel(carton: CartonItem): Promise<void> {
    this.isPrintingLabel = true;
    this.printFeedbackMessage = '';
    try {
      // 1. Dynamic Customer Compliance Label Format Routing
      const compliance = await this.apiService.renderComplianceLabel({
        customerTier: this.selectedCustomerTierForLabel,
        customerId: carton.clientName,
        carrier: 'Apex Cold Logistics',
        orderId: carton.orderId,
        cartonId: carton.cartonId,
        sscc18: this.generatedSscc18 || `(00)0085000${Math.floor(10000000000 + Math.random() * 90000000000)}`,
        destinationZip: '421302',
        skuCode: carton.cartonType,
        lotNumber: 'LOT-2026-X'
      });

      this.complianceLabelResult = compliance;

      // 2. Dispatch to IoT Zebra socket / device spooler
      const result = await this.apiService.executeDevicePrint({
        businessMilestone: 'CARTON_PACKING',
        site: this.currentSite,
        rawZplTemplate: compliance?.renderedZpl,
        variableData: {
          CARTON_ID: carton.cartonId,
          ORDER_ID: carton.orderId,
          CLIENT_NAME: carton.clientName,
          WEIGHT_KG: String(this.scaleGrossWeightKg || carton.actualWeightKg || carton.expectedWeightKg),
          BOX_TYPE: carton.cartonType,
          STAGING_LOC: 'STAGE-LANE-01',
          DATE: new Date().toISOString().substring(0, 10),
        },
      });

      // 3. Trigger Browser / Thermal Print Window for physical output or PDF save
      await printBoxCartonQrLabel({
        boxId: carton.cartonId,
        boxType: carton.cartonType,
        orderNumber: carton.orderId,
        carrier: 'Apex Cold Logistics',
        trackingNumber: `TRK-EXP-${Math.floor(10000000 + Math.random() * 90000000)}`,
        scaleWeightKg: this.scaleGrossWeightKg || carton.actualWeightKg,
        expectedWeightKg: this.theoreticalWeightKg || carton.expectedWeightKg,
        variancePass: this.isWeightWithinTolerance,
        destinationCity: 'Thane CFS (Stop 1)',
      });

      if (result && result.success) {
        this.printFeedbackMessage = `Dispatched ${compliance?.formatType || 'GS1'} Compliance Label to ${result.printerIp || 'Outbound Packing Zebra Printer'}`;
        this.playAudioBeep(880, 150);
      } else {
        this.printFeedbackMessage = compliance?.message || result?.message || 'Print dispatch simulation completed & browser print opened.';
      }
      this.wmsService.taskConfirmationService.taskDone('Label Printed', `Compliant shipping label printed for ${carton.cartonId}`);
    } catch (err: any) {
      this.printFeedbackMessage = err?.message || 'Print error.';
    } finally {
      this.isPrintingLabel = false;
      setTimeout(() => (this.printFeedbackMessage = ''), 7000);
    }
  }

  onScanCartonLpnDetected(code: string): void {
    const parsed = parseQRCodeData(code);
    const lpn = (parsed['BOX'] || parsed['LPN'] || parsed['RAW'] || code).trim();
    this.cartonSearchLpn = lpn;
    this.onSearchAndLoadCartonLpn();
  }

  onSearchAndLoadCartonLpn(): void {
    const term = this.cartonSearchLpn.trim().toUpperCase();
    if (!term) return;

    const found = this.cartons.find(c =>
      c.cartonId.toUpperCase() === term ||
      c.cartonId.toUpperCase().includes(term) ||
      (c.orderId && c.orderId.toUpperCase() === term)
    );

    if (found) {
      this.onSelectCarton(found);
      this.playAudioBeep(880, 120);
      this.scanFeedback = {
        type: 'success',
        message: `Camera scan recognized Carton LPN: Loaded ${found.cartonId} (${found.orderId})`
      };
    } else {
      this.playAudioBuzz();
      alert(`Carton LPN "${term}" not found in packing queue!`);
    }
    this.cartonSearchLpn = '';
  }

  onScanSkuQrDetected(code: string): void {
    const parsed = parseQRCodeData(code);
    const scannedVal = (parsed['SKU'] || parsed['RAW'] || code).trim();

    // Check if the scanned barcode is actually a Carton LPN instead of an item SKU
    const matchingCarton = this.cartons.find(c =>
      c.cartonId.toUpperCase() === scannedVal.toUpperCase()
    );

    if (matchingCarton) {
      this.onSelectCarton(matchingCarton);
      this.playAudioBeep(880, 150);
      this.scanFeedback = {
        type: 'success',
        message: `Camera scan recognized Carton LPN: Loaded ${matchingCarton.cartonId}`
      };
      return;
    }

    // Otherwise, treat as Item SKU barcode to pack into the box
    this.scanItemBarcode = scannedVal;
    this.onScanItemBarcode();
  }

  onRfQrScanDetected(code: string): void {
    const parsed = parseQRCodeData(code);
    this.rfInput = parsed['LPN'] || parsed['LOC'] || parsed['SKU'] || parsed['RAW'] || code.trim();
    this.submitRfInput();
  }

  onPrintSkuBarcode(item: CartonScanItem): void {
    const matchingSku = this.wmsService.skus.find(s => (s.code || '').toUpperCase() === item.skuCode.toUpperCase());
    printSkuBarcodeLabel({
      skuCode: item.skuCode,
      skuDescription: item.skuDescription,
      ean13Barcode: matchingSku?.ean13Barcode,
      category: matchingSku?.category,
      clientName: matchingSku?.clientName || 'Annapurna Frozen Foods',
      unitWeightKg: item.unitWeightKg,
      tempClass: matchingSku?.tempClass || matchingSku?.tempRequirement || 'FROZEN',
      mrp: matchingSku?.unitPrice || matchingSku?.unitPriceInr
    });
    this.wmsService.taskConfirmationService.taskDone('SKU Barcode Printed', `Product barcode label generated for ${item.skuCode}`);
  }

  onPrintBoxCartonQr(carton: CartonItem): void {
    printBoxCartonQrLabel({
      boxId: carton.cartonId,
      boxType: carton.cartonType,
      orderNumber: carton.orderId,
      carrier: 'Apex Cold Logistics',
      trackingNumber: `TRK-EXP-${Math.floor(10000000 + Math.random() * 90000000)}`,
      scaleWeightKg: this.scaleGrossWeightKg || carton.actualWeightKg,
      expectedWeightKg: this.theoreticalWeightKg || carton.expectedWeightKg,
      variancePass: this.isWeightWithinTolerance,
      destinationCity: 'Thane CFS (Stop 1)',
    });
    this.wmsService.taskConfirmationService.taskDone('Carton QR Printed', `Box / Carton QR label generated for ${carton.cartonId}`);
  }

  onPrintPickLpnQr(pt: PickTask): void {
    printLpnQrLabel({
      lpnNumber: pt.allocatedFuaId || `LPN-${pt.taskId}`,
      skuCode: pt.skuCode,
      skuDescription: pt.skuDescription,
      quantity: pt.qty,
      location: pt.fromLocation,
      status: pt.status === 'Complete' ? 'Picked' : 'Allocated'
    });
    this.wmsService.taskConfirmationService.taskDone('LPN QR Printed', `Pallet/LPN QR label generated for task ${pt.taskId}`);
  }

  onPrintPickBinQr(pt: PickTask): void {
    printBinIndicatorQrLabel({
      locatorCode: pt.fromLocation,
      zone: pt.zone || 'Outbound Pick Zone',
      subinventory: 'MAIN-STORAGE'
    });
    this.wmsService.taskConfirmationService.taskDone('Bin QR Printed', `Bin Indicator QR label generated for ${pt.fromLocation}`);
  }



}
