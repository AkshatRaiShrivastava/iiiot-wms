import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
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
import { QrScannerComponent } from '../../core/components/qr-scanner/qr-scanner.component';
import { printBoxCartonQrLabel, printLpnQrLabel, printBinIndicatorQrLabel, parseQRCodeData } from '../../core/utils/qr-label-printer';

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

  constructor(
    private wmsService: WmsService,
    private apiService: ApiService
  ) { }

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.pickTasks$.subscribe(() => this.updateData());
    this.wmsService.cartons$.subscribe((c) => (this.cartons = c));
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
  onSelectCarton(c: CartonItem): void {
    this.selectedCartonForPacking = c;
    this.scaleGrossWeightKg = c.expectedWeightKg || 24.50;

    // Populate carton scan checklist items
    this.cartonScanItems = [
      { id: '1', skuCode: 'SKU-COLD-01', skuDescription: 'Cold-Chain Vaccine Vial Batch', targetQty: 4, scannedQty: 4, unitWeightKg: 2.50, status: 'PACKED' },
      { id: '2', skuCode: 'SKU-FROZEN-02', skuDescription: 'Sterile Syringe Packs (Box 50)', targetQty: 5, scannedQty: 3, unitWeightKg: 1.80, status: 'IN_PACKING' },
      { id: '3', skuCode: 'SKU-DRY-03', skuDescription: 'Saline Infusion Solution 500ml', targetQty: 2, scannedQty: 0, unitWeightKg: 2.10, status: 'PENDING' }
    ];
    this.scanFeedback = null;
  }

  onScanItemBarcode(): void {
    const code = this.scanItemBarcode.trim().toUpperCase();
    if (!code) return;

    const matched = this.cartonScanItems.find(i =>
      i.skuCode.toUpperCase() === code ||
      code.includes(i.skuCode.toUpperCase())
    );

    if (matched) {
      if (matched.scannedQty < matched.targetQty) {
        matched.scannedQty++;
        matched.status = matched.scannedQty >= matched.targetQty ? 'PACKED' : 'IN_PACKING';
        this.scaleGrossWeightKg = Number((this.theoreticalWeightKg + 0.1).toFixed(2));
        this.playAudioBeep(880, 100);
        this.scanFeedback = {
          type: 'success',
          message: `Verified: ${matched.skuCode} (+1 unit packed). [${matched.scannedQty}/${matched.targetQty}]`
        };
      } else {
        this.playAudioBeep(440, 150);
        this.scanFeedback = {
          type: 'warn',
          message: `${matched.skuCode} is already fully packed for this container!`
        };
      }
    } else {
      this.playAudioBuzz();
      this.scanFeedback = {
        type: 'error',
        message: `Mismatched Item Barcode: "${code}" does not belong to carton ${this.selectedCartonForPacking?.cartonId}!`
      };
    }
    this.scanItemBarcode = '';
  }

  onAutoPackAllItems(): void {
    this.cartonScanItems.forEach(i => {
      i.scannedQty = i.targetQty;
      i.status = 'PACKED';
    });
    this.scaleGrossWeightKg = Number(this.theoreticalWeightKg.toFixed(2));
    this.playAudioSuccessFanfare();
    this.scanFeedback = {
      type: 'success',
      message: 'All carton SKU lines successfully scanned, verified, and sealed!'
    };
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
        sscc18: `(00)0085000${Math.floor(10000000000 + Math.random() * 90000000000)}`,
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
          WEIGHT_KG: String(carton.actualWeightKg || carton.expectedWeightKg),
          BOX_TYPE: carton.cartonType,
          STAGING_LOC: 'STAGE-LANE-01',
          DATE: new Date().toISOString().substring(0, 10),
        },
      });

      if (result && result.success) {
        this.printFeedbackMessage = `Dispatched ${compliance?.formatType || 'GS1'} Compliance Label to ${result.printerIp || 'Outbound Packing Zebra Printer'}`;
        this.playAudioBeep(880, 150);
      } else {
        this.printFeedbackMessage = compliance?.message || result?.message || 'Print dispatch simulation completed.';
      }
    } catch (err: any) {
      this.printFeedbackMessage = err?.message || 'Print error.';
    } finally {
      this.isPrintingLabel = false;
      setTimeout(() => (this.printFeedbackMessage = ''), 7000);
    }
  }

  onScanSkuQrDetected(code: string): void {
    const parsed = parseQRCodeData(code);
    this.scanItemBarcode = parsed['SKU'] || parsed['RAW'] || code.trim();
    this.onScanItemBarcode();
  }

  onRfQrScanDetected(code: string): void {
    const parsed = parseQRCodeData(code);
    this.rfInput = parsed['LPN'] || parsed['LOC'] || parsed['SKU'] || parsed['RAW'] || code.trim();
    this.submitRfInput();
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
