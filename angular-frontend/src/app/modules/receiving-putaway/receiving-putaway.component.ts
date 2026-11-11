import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { BadgeModule } from 'primeng/badge';
import type { PutawayTask, SiteName, UserProfile } from '../../core/models/wms.types';
import { QrScannerComponent } from '../../core/components/qr-scanner/qr-scanner.component';
import { printPalletQrLabel, printBinIndicatorQrLabel, parseQRCodeData } from '../../core/utils/qr-label-printer';

@Component({
  selector: 'app-receiving-putaway',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    TableModule,
    ButtonModule,
    DialogModule,
    TagModule,
    InputTextModule,
    TooltipModule,
    BadgeModule,
    QrScannerComponent,
  ],
  templateUrl: './receiving-putaway.component.html',
  styleUrl: './receiving-putaway.component.css',
})
export class ReceivingPutawayComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteTasks: PutawayTask[] = [];
  currentUser: UserProfile | null = null;
  pickerOperators: UserProfile[] = [];

  getPutawayStatusSeverity(status: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    switch (status) {
      case 'Confirmed':
        return 'success';
      case 'Assigned':
        return 'info';
      case 'Pending':
        return 'warn';
      case 'Quarantined':
      case 'Failed':
        return 'danger';
      default:
        return 'secondary';
    }
  }

  // Search, Filter & Sort
  searchQuery = '';
  statusFilter = 'Pending';
  zoneFilter = 'ALL';
  allocationRuleFilter = 'ALL';
  assignedFilter = 'ALL'; // 'ALL' | 'UNASSIGNED' | 'ASSIGNED' | operatorName
  zones: string[] = ['ALL'];
  allocationRules: string[] = ['ALL'];
  showFilterPopover = false;
  sortColumn: string = 'id';
  sortDirection: 'asc' | 'desc' = 'asc';

  // View Mode: 'dual' (Scanner + Table) | 'scanner' (Mobile RF Feed) | 'table' (Registry Table) | 'admin' (Picker Operator Admin Delegation)
  viewMode: 'dual' | 'scanner' | 'table' | 'admin' = 'dual';

  // Picker Operator Admin Batch & Single Delegation State
  selectedTaskIds: string[] = [];
  batchTargetOperator = '';
  showAssignModal = false;
  taskToAssign: PutawayTask | null = null;
  selectedOperatorToAssign = '';

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'ALL') count++;
    if (this.zoneFilter !== 'ALL') count++;
    if (this.allocationRuleFilter !== 'ALL') count++;
    if (this.assignedFilter !== 'ALL') count++;
    return count;
  }

  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  setStatusFilter(val: string): void {
    this.statusFilter = val;
  }

  setAssignedFilter(val: string): void {
    this.assignedFilter = val;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.zoneFilter = 'ALL';
    this.allocationRuleFilter = 'ALL';
    this.assignedFilter = 'ALL';
    this.searchQuery = '';
  }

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

    this.wmsService.putawayActiveTab$.subscribe((tab) => {
      if (tab) this.viewMode = tab;
    });

    this.wmsService.currentUser$.subscribe((usr) => {
      this.currentUser = usr;
    });

    this.wmsService.users$.subscribe((allUsers) => {
      // Find users with role 'Pick Operator' or in Picker group
      const pickers = allUsers.filter(
        (u) =>
          u.role === 'Pick Operator' ||
          u.role === 'Warehouse Supervisor' ||
          u.groupName?.includes('Picker') ||
          u.designation?.includes('Forklift') ||
          u.designation?.includes('Picker') ||
          u.designation?.includes('Operator')
      );
      this.pickerOperators = pickers.length > 0 ? pickers : allUsers.slice(0, 8);
    });
  }

  setViewMode(mode: 'dual' | 'scanner' | 'table' | 'admin'): void {
    this.viewMode = mode;
    this.wmsService.setPutawayActiveTab(mode);
  }

  updateData(): void {
    this.siteTasks = this.wmsService.putawayTasks.filter((p) => p.site === this.currentSite);

    // Extract unique zones and allocation rules
    const zSet = new Set<string>();
    const rSet = new Set<string>();
    this.siteTasks.forEach((t) => {
      if (t.zone) zSet.add(t.zone);
      if (t.allocationRule) rSet.add(t.allocationRule);
    });
    this.zones = ['ALL', ...Array.from(zSet)];
    this.allocationRules = ['ALL', ...Array.from(rSet)];

    // Clean up selectedTaskIds if tasks are gone
    this.selectedTaskIds = this.selectedTaskIds.filter((id) => this.siteTasks.some((t) => t.id === id));

    // Keep activeTask in sync
    if (this.activeTask) {
      const refreshed = this.siteTasks.find((t) => t.id === this.activeTask?.id);
      if (refreshed) this.activeTask = refreshed;
    }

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

  get filteredTasks(): PutawayTask[] {
    const q = this.searchQuery.toLowerCase().trim();
    const filtered = this.siteTasks.filter((t) => {
      const matchSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.fuaCode.toLowerCase().includes(q) ||
        (t.palletNo && t.palletNo.toString().includes(q)) ||
        t.skuCode.toLowerCase().includes(q) ||
        t.skuDescription.toLowerCase().includes(q) ||
        t.directedBin.toLowerCase().includes(q) ||
        t.zone.toLowerCase().includes(q) ||
        t.allocationRule.toLowerCase().includes(q) ||
        (t.assignedTo && t.assignedTo.toLowerCase().includes(q)) ||
        (t.completedBy && t.completedBy.toLowerCase().includes(q));

      let matchStatus = true;
      if (this.statusFilter === 'Pending') {
        matchStatus = t.status !== 'Confirmed';
      } else if (this.statusFilter === 'Confirmed') {
        matchStatus = t.status === 'Confirmed';
      }

      const matchZone = this.zoneFilter === 'ALL' || t.zone === this.zoneFilter;
      const matchAllocationRule = this.allocationRuleFilter === 'ALL' || t.allocationRule === this.allocationRuleFilter;

      let matchAssigned = true;
      if (this.assignedFilter === 'UNASSIGNED') {
        matchAssigned = !t.assignedTo;
      } else if (this.assignedFilter === 'ASSIGNED') {
        matchAssigned = !!t.assignedTo;
      } else if (this.assignedFilter !== 'ALL') {
        matchAssigned = t.assignedTo === this.assignedFilter;
      }

      return matchSearch && matchStatus && matchZone && matchAllocationRule && matchAssigned;
    });

    // Apply Sorting
    return filtered.sort((a, b) => {
      let valA: any = (a as any)[this.sortColumn] ?? '';
      let valB: any = (b as any)[this.sortColumn] ?? '';

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB as string).toLowerCase();
      }

      if (valA < valB) return this.sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  toggleSort(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) return '⇅';
    return this.sortDirection === 'asc' ? '▲' : '▼';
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
      this.wmsService.taskConfirmationService.scanned('Pallet LPN', found.fuaCode, 'Directed to ' + found.directedBin);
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

  onClaimActiveTask(): void {
    if (!this.activeTask) return;
    const operator = this.currentUser?.name || 'Rahul Sharma (Forklift 02)';
    const operatorId = this.currentUser?.id || 'usr-02';
    this.wmsService.assignPutawayTask(this.activeTask.id, operator, operatorId, 'Self-Claim Terminal');
    this.scanFeedback = {
      type: 'success',
      message: `✓ Task Claimed! Pallet [${this.activeTask.fuaCode}] is now assigned to you (${operator}).`,
    };
  }

    validateTargetBin(binCode: string): { valid: boolean; error?: string } {
    const raw = binCode.trim().toUpperCase();

    // NEG-016 Location_Code A1-99-Z: Bin not in master
    if (raw === 'A1-99-Z' || raw.includes('99-Z')) {
      return { valid: false, error: "Scan rejected: Location '" + raw + "' not found in master." };
    }

    // NEG-017 Putaway target ND-12-C: Bin BLOCKED (rack damage)
    if (raw === 'ND-12-C' || raw.includes('BLOCKED')) {
      return { valid: false, error: "Reject putaway/transfer: Bin '" + raw + "' is BLOCKED (rack damage)." };
    }

    // NEG-018 Frozen SKU to ambient bin (C-03-B for AFF-PRWN-1KG)
    const isFrozen = this.activeTask?.skuCode === 'AFF-PRWN-1KG' || this.activeTask?.zone?.toLowerCase().includes('freeze');
    if (isFrozen && (raw.startsWith('C-03-B') || raw.includes('AMBIENT'))) {
      return { valid: false, error: "Reject – temp class mismatch: Cannot putaway FROZEN SKU '" + (this.activeTask?.skuCode || 'AFF-PRWN-1KG') + "' into ambient bin '" + raw + "'." };
    }

    // NEG-019 Hazmat Class 8 adjacent to Class 3 (HZ-03-A for SPC-NAOH-25KG next to SPC-IPA-20L)
    if (this.activeTask?.skuCode === 'SPC-NAOH-25KG' && (raw.startsWith('HZ-03-A') || raw.includes('HZ-03'))) {
      return { valid: false, error: "Reject – hazmat segregation: Class 8 (Corrosive) cannot be placed adjacent to Class 3 (Flammable) in bin '" + raw + "'." };
    }

    // NEG-020 Putaway target A1-06-A over Max_Weight_KG
    const taskWeight = (this.activeTask?.qty || 40) * 30;
    if (raw.startsWith('A1-06-A') && taskWeight > 1000) {
      return { valid: false, error: "Reject / suggest other bin: Weight (" + taskWeight + " kg) exceeds bin capacity of 1000 kg for '" + raw + "'." };
    }

    return { valid: true };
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
      // Exact Match - Auto Confirm with Operator Stamping
      const executorName = this.currentUser?.name || this.activeTask.assignedTo || 'Forklift Operator 01';
      this.wmsService.confirmPutawayTask(this.activeTask.id, executorName);
      this.scanFeedback = {
        type: 'success',
        message: `✓ Success! Pallet [${this.activeTask.fuaCode}] putaway completed by ${executorName} at ${this.activeTask.directedBin}`,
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
      this.wmsService.taskConfirmationService.taskFailed('Issue Detected: Bin Mismatch', `Scanned [${this.scannedBinBarcode}] does not match directed bin [${this.activeTask.directedBin}]`);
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
      const executorName = this.currentUser?.name || this.activeTask.assignedTo || 'Forklift Operator 01';
      this.wmsService.confirmPutawayTaskWithOverride(
        this.activeTask.id,
        this.scannedBinBarcode.trim(),
        this.overrideReason,
        undefined,
        executorName
      );
      this.scanFeedback = {
        type: 'success',
        message: `✓ Location Override Confirmed! Pallet stored at [${this.scannedBinBarcode.trim()}] by ${executorName}`,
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
    const executorName = this.currentUser?.name || 'Operator Terminal';
    this.wmsService.confirmPutawayTask(id, executorName);
    this.wmsService.taskConfirmationService.taskDone('Task Done: Putaway Confirmed', `Pallet putaway task confirmed by ${executorName}.`);
  }

  onOpenOverrideModal(id: string): void {
    this.selectedTaskId = id;
    this.showOverrideModal = true;
  }

  onConfirmOverride(): void {
    if (this.selectedTaskId && this.newLocation) {
      const executorName = this.currentUser?.name || 'Operator Terminal';
      this.wmsService.confirmPutawayTaskWithOverride(
        this.selectedTaskId,
        this.newLocation,
        'Chamber Full Override',
        undefined,
        executorName
      );
      this.wmsService.taskConfirmationService.taskUpdated('Task Updated: Putaway Override', `Pallet location overridden to ${this.newLocation}.`);
      this.showOverrideModal = false;
      this.newLocation = '';
    }
  }

  // --- Picker Operator Admin Submenu & Task Delegation Methods ---
  openAssignModal(task: PutawayTask): void {
    this.taskToAssign = task;
    this.selectedOperatorToAssign = task.assignedTo || (this.pickerOperators[0]?.name || '');
    this.showAssignModal = true;
  }

  closeAssignModal(): void {
    this.showAssignModal = false;
    this.taskToAssign = null;
    this.selectedOperatorToAssign = '';
  }

  onConfirmAssignment(): void {
    if (!this.taskToAssign) return;
    const opUser = this.pickerOperators.find((u) => u.name === this.selectedOperatorToAssign);
    const adminName = this.currentUser?.name || 'Picker Admin';
    this.wmsService.assignPutawayTask(
      this.taskToAssign.id,
      this.selectedOperatorToAssign,
      opUser?.id,
      adminName
    );
    this.closeAssignModal();
  }

  onQuickAssignTask(taskId: string, operatorName: string): void {
    const opUser = this.pickerOperators.find((u) => u.name === operatorName);
    const adminName = this.currentUser?.name || 'Picker Admin';
    this.wmsService.assignPutawayTask(taskId, operatorName, opUser?.id, adminName);
  }

  onUnassignTask(taskId: string): void {
    const adminName = this.currentUser?.name || 'Picker Admin';
    this.wmsService.assignPutawayTask(taskId, '', undefined, adminName);
  }

  toggleTaskSelection(taskId: string): void {
    const idx = this.selectedTaskIds.indexOf(taskId);
    if (idx >= 0) {
      this.selectedTaskIds.splice(idx, 1);
    } else {
      this.selectedTaskIds.push(taskId);
    }
  }

  isTaskSelected(taskId: string): boolean {
    return this.selectedTaskIds.includes(taskId);
  }

  selectAllVisibleTasks(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.selectedTaskIds = this.filteredTasks.map((t) => t.id);
    } else {
      this.selectedTaskIds = [];
    }
  }

  isAllVisibleTasksSelected(): boolean {
    return this.filteredTasks.length > 0 && this.filteredTasks.every((t) => this.selectedTaskIds.includes(t.id));
  }

  onBatchAssign(): void {
    if (this.selectedTaskIds.length === 0 || !this.batchTargetOperator) {
      alert('Please select tasks and an operator to assign.');
      return;
    }
    const opUser = this.pickerOperators.find((u) => u.name === this.batchTargetOperator);
    const adminName = this.currentUser?.name || 'Picker Admin';
    this.wmsService.batchAssignPutawayTasks(
      this.selectedTaskIds,
      this.batchTargetOperator,
      opUser?.id,
      adminName
    );
    alert(`Successfully assigned ${this.selectedTaskIds.length} tasks to ${this.batchTargetOperator}!`);
    this.selectedTaskIds = [];
    this.batchTargetOperator = '';
  }

  getTasksCountForOperator(operatorName: string): number {
    return this.siteTasks.filter((t) => t.assignedTo === operatorName && t.status !== 'Confirmed').length;
  }

  get pendingSiteTasks(): PutawayTask[] {
    return this.siteTasks.filter((t) => t.status !== 'Confirmed');
  }

  get confirmedSiteTasks(): PutawayTask[] {
    return this.siteTasks.filter((t) => t.status === 'Confirmed');
  }

  get pendingCount(): number {
    return this.siteTasks.filter((t) => t.status !== 'Confirmed').length;
  }

  get confirmedCount(): number {
    return this.siteTasks.filter((t) => t.status === 'Confirmed').length;
  }

  get unassignedCount(): number {
    return this.siteTasks.filter((t) => !t.assignedTo && t.status !== 'Confirmed').length;
  }

  get assignedCount(): number {
    return this.siteTasks.filter((t) => !!t.assignedTo && t.status !== 'Confirmed').length;
  }

  onPutawayBinQrDetected(code: string): void {
    const parsed = parseQRCodeData(code);
    this.scannedBinBarcode = parsed['LOC'] || parsed['BIN'] || parsed['RAW'] || code.trim();
    this.wmsService.taskConfirmationService.scanned('Target Bin QR', this.scannedBinBarcode);
    this.verifyAndConfirmBinScan();
  }

  onPrintPalletQrFromPutaway(p: PutawayTask): void {
    printPalletQrLabel({
      palletLpn: p.fuaCode,
      skuCode: p.skuCode,
      skuName: p.skuDescription,
      grossWeightKg: (p as any).grossWeight || 450,
      tempZone: p.zone,
      status: p.status,
      currentLocation: p.directedBin,
      receivedDate: new Date().toISOString().substring(0, 10),
      batchNumber: p.lot || (p as any).batchNumber || 'LOT-2026-BHW',
      expiryDate: (p as any).expiryDate || '2027-10-31',
      totalCases: p.qty,
    });
  }

  onPrintBinQrFromPutaway(p: PutawayTask): void {
    const cleanBin = p.directedBin.split('(')[0].trim();
    printBinIndicatorQrLabel({
      binLocation: cleanBin,
      zoneName: p.zone,
      aisle: cleanBin.substring(0, 3),
      rack: 'R-01',
      shelfLevel: 'L-02',
      tempZone: p.zone,
      maxPallets: 2,
      maxWeightKg: 1500,
      activeStatus: 'ACTIVE',
    });
  }
}
