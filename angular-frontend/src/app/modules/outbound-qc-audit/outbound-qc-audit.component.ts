import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { BadgeModule } from 'primeng/badge';

import { WmsService } from '../../core/services/wms.service';
import { ApiService } from '../../core/services/api.service';
import type { PickTask, SiteName, FuaItem, UserProfile } from '../../core/models/wms.types';

export interface PrePackDamageLogRecord {
  id: string;
  taskId: string;
  orderId: string;
  skuCode: string;
  skuDescription: string;
  pickedQty: number;
  damagedQty: number;
  damageCategory: string;
  severity: 'CRITICAL' | 'MAJOR' | 'MINOR';
  notes: string;
  inspectedBy: string;
  timestamp: string;
  stagingLocation: string;
  status: 'QUARANTINED' | 'RESOLVED';
  site: SiteName;
}

@Component({
  selector: 'app-outbound-qc-audit',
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
  ],
  templateUrl: './outbound-qc-audit.component.html',
  styleUrl: './outbound-qc-audit.component.css'
})
export class OutboundQcAuditComponent implements OnInit, OnDestroy {
  currentSite: SiteName = 'CFS Bhiwandi';
  currentUser: UserProfile | null = null;
  private subs: Subscription = new Subscription();

  // Navigation Sub-tabs: 'queue' (Picked Items Pre-Pack QC) | 'damage' (Damaged & Quarantined Items) | 'history' (Inspection Audit Log)
  activeTab: 'queue' | 'damage' | 'history' = 'queue';

  // Picked Tasks Data
  pickedTasks: PickTask[] = [];
  searchQuery: string = '';
  statusFilter: 'ALL' | 'PENDING' | 'PASSED' | 'DAMAGED' = 'ALL';

  // Damage Inspection Modal State
  showDamageModal: boolean = false;
  selectedTaskForDamage: PickTask | null = null;
  damagedQty: number = 1;
  damageCategory: string = 'CRUSHED_DENTED_BOX';
  damageSeverity: 'CRITICAL' | 'MAJOR' | 'MINOR' = 'MAJOR';
  damageRemarks: string = 'Outer carton crushed and torn during transit from pick location. Seal compromised.';
  actionTaken: 'QUARANTINE_REWORK' | 'SCRAP_DISPOSAL' | 'REPLACE_PICK' = 'QUARANTINE_REWORK';

  // Quick Inspection Modal State
  showInspectionModal: boolean = false;
  selectedTaskForInspection: PickTask | null = null;
  probeTemperature: number = -21.4;
  packagingClean: boolean = true;
  barcodeReadable: boolean = true;
  sealIntact: boolean = true;
  inspectionNotes: string = 'All units clean, undamaged, cold-chain compliant. Cleared for Pack Station boxing.';

  // Damage Log Records
  damageLogs: PrePackDamageLogRecord[] = [
    {
      id: 'DMG-2026-001',
      taskId: 'TASK-F7AFEAF6-EA05-43D1-A4E1-39886D62381F',
      orderId: 'ORD-2026-002',
      skuCode: 'SKU-FZ-MEAT-01',
      skuDescription: 'Premium Wagyu Beef Cut',
      pickedQty: 9,
      damagedQty: 1,
      damageCategory: 'PUNCTURED_LEAKING',
      severity: 'CRITICAL',
      notes: 'Vacuum seal breached with fluid leakage. Segregated to Quarantine QZ-01.',
      inspectedBy: 'Rajesh Sharma (QA Officer)',
      timestamp: '2026-11-03 10:15 AM',
      stagingLocation: 'STAGING-OUT-01',
      status: 'QUARANTINED',
      site: 'CFS Bhiwandi'
    }
  ];

  constructor(
    public wmsService: WmsService,
    public apiService: ApiService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.route.queryParams.subscribe((params) => {
        if (params['tab'] && ['queue', 'damage', 'history'].includes(params['tab'])) {
          this.activeTab = params['tab'] as 'queue' | 'damage' | 'history';
        }
      })
    );

    this.subs.add(
      this.wmsService.outboundQcActiveTab$.subscribe((tab) => {
        if (tab && ['queue', 'damage', 'history'].includes(tab)) {
          this.activeTab = tab;
        }
      })
    );

    this.subs.add(
      this.wmsService.currentSite$.subscribe((s) => {
        this.currentSite = s;
        this.refreshData();
      })
    );

    this.subs.add(
      this.wmsService.currentUser$.subscribe((u) => {
        this.currentUser = u;
      })
    );

    this.subs.add(
      this.wmsService.pickTasks$.subscribe(() => {
        this.refreshData();
      })
    );

    this.refreshData();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  refreshData(): void {
    // Filter completed or picked tasks at this site that need pre-pack verification
    const sitePicks = this.wmsService.pickTasks.filter((pt) => pt.site === this.currentSite);
    
    // Ensure all completed picks default to PENDING if not yet audited
    sitePicks.forEach((p) => {
      if (!p.prePackQcStatus) {
        if (p.status === 'Complete' || p.status === 'ShortComplete') {
          p.prePackQcStatus = 'PENDING';
        }
      }
    });

    this.pickedTasks = sitePicks;
  }

  // --- KPI Metrics ---
  get totalPickedCount(): number {
    return this.pickedTasks.filter(p => p.status === 'Complete' || p.status === 'ShortComplete').length;
  }

  get pendingQcCount(): number {
    return this.pickedTasks.filter(p => (p.status === 'Complete' || p.status === 'ShortComplete') && (!p.prePackQcStatus || p.prePackQcStatus === 'PENDING')).length;
  }

  get passedQcCount(): number {
    return this.pickedTasks.filter(p => p.prePackQcStatus === 'PASSED').length;
  }

  get damagedHoldCount(): number {
    return this.pickedTasks.filter(p => p.prePackQcStatus === 'DAMAGED_HOLD').length + this.damageLogs.filter(d => d.status === 'QUARANTINED').length;
  }

  // --- Filtered Pick Tasks ---
  get filteredTasks(): PickTask[] {
    let list = this.pickedTasks.filter(p => p.status === 'Complete' || p.status === 'ShortComplete');

    if (this.statusFilter === 'PENDING') {
      list = list.filter(p => !p.prePackQcStatus || p.prePackQcStatus === 'PENDING');
    } else if (this.statusFilter === 'PASSED') {
      list = list.filter(p => p.prePackQcStatus === 'PASSED');
    } else if (this.statusFilter === 'DAMAGED') {
      list = list.filter(p => p.prePackQcStatus === 'DAMAGED_HOLD');
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(
        p =>
          p.taskId.toLowerCase().includes(q) ||
          p.skuCode.toLowerCase().includes(q) ||
          p.skuDescription.toLowerCase().includes(q) ||
          (p.orderId && p.orderId.toLowerCase().includes(q)) ||
          (p.fromLocation && p.fromLocation.toLowerCase().includes(q)) ||
          (p.toLocation && p.toLocation.toLowerCase().includes(q)) ||
          (p.operatorName && p.operatorName.toLowerCase().includes(q))
      );
    }

    return list;
  }

  // --- Modals ---
  openInspectionModal(task: PickTask): void {
    this.selectedTaskForInspection = task;
    this.probeTemperature = -21.4;
    this.packagingClean = true;
    this.barcodeReadable = true;
    this.sealIntact = true;
    this.inspectionNotes = `Inspected ${task.qty} units of ${task.skuCode} at staging ${task.toLocation || 'STAGE-LANE-01'}. No physical damage, barcode scannable, temperature compliant.`;
    this.showInspectionModal = true;
  }

  openDamageModal(task: PickTask): void {
    this.selectedTaskForDamage = task;
    this.damagedQty = 1;
    this.damageCategory = 'CRUSHED_DENTED_BOX';
    this.damageSeverity = 'MAJOR';
    this.damageRemarks = `Physical damage detected on ${task.skuCode} before packing. Packaging deformed.`;
    this.actionTaken = 'QUARANTINE_REWORK';
    this.showDamageModal = true;
  }

  // --- Actions ---
  passPrePackQc(task?: PickTask): void {
    const target = task || this.selectedTaskForInspection;
    if (!target) return;

    target.prePackQcStatus = 'PASSED';
    target.prePackQcAuditedBy = this.currentUser?.name || 'QA Inspector';
    target.prePackQcAuditedAt = new Date().toISOString().substring(0, 19).replace('T', ' ');
    target.prePackQcRemarks = this.inspectionNotes || 'Passed pre-pack damage and cold chain check.';

    // Synchronize to WmsService
    const match = this.wmsService.pickTasks.find(p => p.id === target.id);
    if (match) {
      match.prePackQcStatus = 'PASSED';
      match.prePackQcAuditedBy = target.prePackQcAuditedBy;
      match.prePackQcAuditedAt = target.prePackQcAuditedAt;
    }

    this.showInspectionModal = false;
    alert(`✓ PRE-PACK QC CLEARED!\nItem ${target.skuCode} (${target.qty} units) is verified undamaged and approved for Pack Station boxing.`);
  }

  confirmDamageAndQuarantine(): void {
    if (!this.selectedTaskForDamage) return;

    this.selectedTaskForDamage.prePackQcStatus = 'DAMAGED_HOLD';
    this.selectedTaskForDamage.prePackQcAuditedBy = this.currentUser?.name || 'QA Inspector';
    this.selectedTaskForDamage.prePackQcAuditedAt = new Date().toISOString().substring(0, 19).replace('T', ' ');
    this.selectedTaskForDamage.prePackQcDamageReason = this.damageCategory;
    this.selectedTaskForDamage.prePackQcDamagedQty = this.damagedQty;
    this.selectedTaskForDamage.prePackQcRemarks = this.damageRemarks;

    // Log the damage record
    const record: PrePackDamageLogRecord = {
      id: `DMG-${Date.now()}`,
      taskId: this.selectedTaskForDamage.taskId,
      orderId: this.selectedTaskForDamage.orderId || 'ORD-ADHOC',
      skuCode: this.selectedTaskForDamage.skuCode,
      skuDescription: this.selectedTaskForDamage.skuDescription,
      pickedQty: this.selectedTaskForDamage.qty,
      damagedQty: this.damagedQty,
      damageCategory: this.damageCategory,
      severity: this.damageSeverity,
      notes: this.damageRemarks,
      inspectedBy: this.currentUser?.name || 'QA Inspector',
      timestamp: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      stagingLocation: this.selectedTaskForDamage.toLocation || 'STAGE-LANE-01',
      status: 'QUARANTINED',
      site: this.currentSite
    };
    this.damageLogs.unshift(record);

    // Update WmsService
    const match = this.wmsService.pickTasks.find(p => p.id === this.selectedTaskForDamage?.id);
    if (match) {
      match.prePackQcStatus = 'DAMAGED_HOLD';
      match.prePackQcDamageReason = this.damageCategory;
      match.prePackQcDamagedQty = this.damagedQty;
    }

    this.showDamageModal = false;
    alert(`🚨 ITEM FLAGGED AS DAMAGED!\n${this.damagedQty} units of ${this.selectedTaskForDamage.skuCode} segregated to Quarantine. The Pack Station is blocked from packing this damaged line.`);
  }

  releaseQuarantinedItem(log: PrePackDamageLogRecord): void {
    log.status = 'RESOLVED';
    const match = this.pickedTasks.find(p => p.taskId === log.taskId);
    if (match) {
      match.prePackQcStatus = 'PASSED';
      match.prePackQcRemarks = `Damage resolved/repacked: ${log.notes}`;
    }
    alert(`Item ${log.skuCode} marked as resolved/repacked and released to Pack Station.`);
  }

  goToPackStation(): void {
    this.router.navigate(['/picking-packing']);
  }
}
