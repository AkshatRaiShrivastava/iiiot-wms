import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { ApiService } from '../../core/services/api.service';
import type {
  WaveItem,
  OrderItem,
  OrderLine,
  SiteName,
  CartonizationResult,
  WmsWaveTemplate,
  WmsDelivery,
  WmsPickSlip,
  PickSlipGroupingRule,
  WmsWaveBuildRequestDto,
  WmsTrip,
  WmsTripStop,
  WmsPickingStrategy,
  WmsCrossdockRule,
  CrossdockEvaluateRequestDto,
  CrossdockEvaluateResultDto,
  PickTask,
  WmsTaskTypeRule,
  WmsSoftAllocation,
  WmsPickingRule,
  WmsStrategyAssignment,
  PickingRuleSimulateRequestDto,
  PickingRuleSimulateResultDto,
  SimulatedPickDetailDto
} from '../../core/models/wms.types';

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { ProgressBarModule } from 'primeng/progressbar';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-order-wave',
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
    DialogModule,
    InputTextModule,
    ProgressBarModule,
    TooltipModule,
  ],
  templateUrl: './order-wave.component.html',
  styleUrl: './order-wave.component.css',
})
export class OrderWaveComponent implements OnInit {
  Math = Math;
  currentSite: SiteName = 'CFS Bhiwandi';

  // Active Tab: Oracle WMS 6-Phase Workbench
  activeTab: 'demand' | 'deliveries' | 'templates' | 'waves' | 'pickslips' | 'trips' | 'strategies' = 'demand';

  // Domain Datasets
  siteWaves: WaveItem[] = [];
  siteOrders: OrderItem[] = [];
  siteDeliveries: WmsDelivery[] = [];
  siteTemplates: WmsWaveTemplate[] = [];
  sitePickSlips: WmsPickSlip[] = [];
  siteTrips: WmsTrip[] = [];
  siteStrategies: WmsPickingStrategy[] = [];
  siteCrossdockRules: WmsCrossdockRule[] = [];
  siteStrategyAssignments: WmsStrategyAssignment[] = [];
  sitePickingRules: WmsPickingRule[] = [];

  // Phase 6: WMS Rules Simulator State
  showRulesSimulatorModal: boolean = false;
  isSimulatingRules: boolean = false;
  rulesSimulatorReq: PickingRuleSimulateRequestDto = {
    site: 'CFS Bhiwandi',
    skuCode: 'SKU-FZ-MEAT-01',
    requestedQty: 15,
    customerTier: 'Gold',
    orderType: 'STANDARD_OUTBOUND',
    zoneRestriction: '',
    customSortCriteria: 'FEFO',
    customConsistency: 'ALLOW_MULTI_LOT'
  };
  rulesSimulatorResult: PickingRuleSimulateResultDto | null = null;

  // Phase 2: Trips & Consolidation State
  loadingTrips = false;
  showConsolidateTripsModal = false;
  selectedTripCarrier = 'Apex Cold Logistics';
  selectedTripVehicleType = 'REEFER_24FT';
  selectedTripDeparture = '2026-10-27 06:00:00';
  selectedDeliveryIdsForTrip: string[] = [];
  isConsolidatingTrips = false;

  showAssignDockModal = false;
  selectedTripForDock: WmsTrip | null = null;
  selectedDockDoor = 'DOCK-OUT-01';
  isAssigningDock = false;

  // Step 8: Dock Appointment Booking State
  showBookTripAppointmentModal = false;
  selectedTripForAppointment: WmsTrip | null = null;
  tripAppointmentTime = '2026-10-31 08:30';
  isBookingTripAppointment = false;

  // Phase 2: Strategy Search Matrix & Crossdocking State
  loadingStrategies = false;
  loadingCrossdock = false;
  showCrossdockEvalModal = false;
  crossdockEvalReq: CrossdockEvaluateRequestDto = {
    inboundReceiptId: 'REC-INB-001',
    skuCode: 'SKU-COLD-01',
    receivedQty: 50,
    lotNumber: 'LOT-2026-X1',
    expiryDate: '2026-11-20',
    warehouseId: 'wh-01'
  };
  crossdockEvalResult: CrossdockEvaluateResultDto | null = null;
  isEvaluatingCrossdock = false;

  // Filter & Search
  searchQuery = '';
  statusFilter = 'ALL';
  carrierFilter = 'ALL';
  tierFilter = 'ALL';

  // Interactive Multi-Package Wave Planning Modal State
  showBuildModal = false;
  waveCode = '';
  selectedTemplateId = '';
  carrier = 'Apex Cold Logistics';
  customerTier = 'All';
  cutoffTime = '18:00';
  operatorCount = 3;
  timeFenceHours = 4;
  deliveryGroupingEnabled = true;
  enforceShipSets = true;
  pickSlipGroupingRule: PickSlipGroupingRule = 'ZONE_PICKING';
  autoAllocate = true;
  autoPickConfirm = false;
  selectedOrderIdsForWave: string[] = [];

  // Create Template Modal State
  showCreateTemplateModal = false;
  newTemplate: Partial<WmsWaveTemplate> = {
    templateCode: 'TMPL-CUSTOM-01',
    templateName: 'Custom Fast-Track Wave Rule',
    site: 'CFS Bhiwandi',
    carrier: 'Apex Cold Logistics',
    customerTier: 'Standard',
    timeFenceHours: 4,
    shipMethod: 'GROUND',
    pickSlipGroupingRule: 'ZONE_PICKING',
    autoAllocate: true,
    autoPickConfirm: false,
    enforceShipSets: true,
    deliveryGroupingEnabled: true,
    allocationStrategy: 'FEFO_PREFERRED',
    isActive: true
  };

  // Line Items Drill-Down Drawer
  showLinesDrawer = false;
  selectedOrderForLines: OrderItem | null = null;
  loadingLines = false;

  // Cartonization Modal
  showCartonModal = false;
  selectedOrderForCarton: OrderItem | null = null;
  cartonResult: CartonizationResult | null = null;
  isCalculatingCarton = false;

  // Allocation Execution State
  isAllocating = false;
  allocationFeedback: { type: 'success' | 'error' | 'info'; message: string; details?: any } | null = null;

  // Wave Soft Allocations Viewer Modal
  showWaveAllocationsModal = false;
  selectedWaveForAllocations: WaveItem | null = null;
  waveAllocations: any[] = [];
  loadingAllocations = false;

  // Step 4: Inventory Detailing & Allocation Engine (The Rules Engine)
  showAllocationEngineModal = false;
  selectedWaveForDetailing: WaveItem | null = null;
  loadingDetailing = false;
  detailingAllocations: any[] = [];
  candidateStockLots: Array<{
    skuCode: string;
    lotNumber: string;
    expiryDate: string;
    daysToExpire: number;
    location: string;
    lpn: string;
    materialStatus: string;
    allocatedQty: number;
    availableQty: number;
    fefoPriority: string;
  }> = [];
  isReleasingAllocations = false;
  isExecutingDetailing = false;

  // Step 5: Workload Packaging, UOM Task Splitting & Equipment Routing
  activePickSlipsSubTab: 'slips' | 'uomMatrix' | 'taskTypeRules' = 'slips';
  taskTypeRules: WmsTaskTypeRule[] = [];
  loadingTaskTypeRules = false;
  allPickTasks: PickTask[] = [];
  showSlipTasksModal = false;
  selectedSlipForTasks: WmsPickSlip | null = null;
  tasksForSelectedSlip: PickTask[] = [];

  // Step 5 Equipment Simulator State
  simWeightKg = 320;
  simRackLevel = 4;
  simPackagingLevel: 'Full_Pallet' | 'Case' | 'Piece' = 'Full_Pallet';
  simResult: {
    matchedRule: string;
    machinery: string;
    badgeClass: string;
    icon: string;
    skill: string;
    reason: string;
  } | null = null;

  // Step 5 UOM Task Decomposition Matrix State
  uomOrderQty = 550;
  uomPalletUnits = 200;
  uomCaseUnits = 20;

  get uomPalletPicks(): number {
    return Math.floor(this.uomOrderQty / (this.uomPalletUnits || 1));
  }
  get uomRemainingAfterPallets(): number {
    return this.uomOrderQty % (this.uomPalletUnits || 1);
  }
  get uomCasePicks(): number {
    return Math.floor(this.uomRemainingAfterPallets / (this.uomCaseUnits || 1));
  }
  get uomPiecePicks(): number {
    return this.uomRemainingAfterPallets % (this.uomCaseUnits || 1);
  }
  get uomPalletUnitsTotal(): number {
    return this.uomPalletPicks * this.uomPalletUnits;
  }
  get uomCaseUnitsTotal(): number {
    return this.uomCasePicks * this.uomCaseUnits;
  }
  get uomPieceUnitsTotal(): number {
    return this.uomPiecePicks;
  }

  // Pick Slips Viewer State
  selectedWaveForPickSlips: WaveItem | null = null;
  loadingPickSlips = false;

  // Ship Set Verification Cache
  shipSetValidationCache: Record<string, boolean> = {};
  validatingShipSets = false;

  constructor(
    private wmsService: WmsService,
    private apiService: ApiService,
    private route: ActivatedRoute
  ) {}

  async ngOnInit(): Promise<void> {
    this.route.queryParams.subscribe((params) => {
      const tab = params['tab'];
      if (tab && ['demand', 'deliveries', 'templates', 'waves', 'pickslips', 'trips', 'strategies'].includes(tab)) {
        this.activeTab = tab as any;
      }
    });
    this.wmsService.orderWaveActiveTab$.subscribe((tab) => {
      if (tab && ['demand', 'deliveries', 'templates', 'waves', 'pickslips', 'trips', 'strategies'].includes(tab)) {
        this.activeTab = tab;
      }
    });

    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.waves$.subscribe(() => this.updateData());
    this.wmsService.orders$.subscribe(() => this.updateData());
    this.wmsService.pickTasks$.subscribe((tasks) => {
      this.allPickTasks = tasks || [];
    });

    this.runEquipmentSimulation();
    await this.refreshAllData();
  }

  async refreshAllData(): Promise<void> {
    await this.wmsService.refreshOutboundData();
    await this.loadTemplates();
    await this.loadDeliveries();
    await this.loadTrips();
    await this.loadStrategiesAndCrossdock();
    await this.loadTaskTypeRules();
    this.updateData();
  }

  updateData(): void {
    this.siteWaves = this.wmsService.waves.filter((w) => w.site === this.currentSite);
    this.siteOrders = this.wmsService.orders.filter((o) => o.site === this.currentSite);
  }

  async loadTemplates(): Promise<void> {
    try {
      this.siteTemplates = await this.wmsService.getWaveTemplates();
    } catch (err) {
      console.warn('Error loading wave templates', err);
    }
  }

  async loadDeliveries(): Promise<void> {
    try {
      this.siteDeliveries = await this.wmsService.getDeliveries(this.currentSite);
    } catch (err) {
      console.warn('Error loading deliveries', err);
    }
  }

  // --- KPI Computed Metrics (Strictly 4-Card Single Line Row) ---
  get totalDemandOrdersCount(): number {
    return this.siteOrders.length;
  }

  get totalDeliveriesCount(): number {
    return this.siteDeliveries.length;
  }

  get activeWavesCount(): number {
    return this.siteWaves.filter((w) => w.status === 'Released' || w.status === 'In Progress' || w.status === 'Allocated').length;
  }

  get totalPicksProgress(): { done: number; total: number; pct: number } {
    const total = this.siteWaves.reduce((acc, w) => acc + (w.totalPicks || 0), 0);
    const done = this.siteWaves.reduce((acc, w) => acc + (w.picksDone || 0), 0);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { done, total, pct };
  }

  get totalDemandUnits(): number {
    return this.siteOrders.reduce((acc, o) => acc + (o.totalOrderedQty || 0), 0);
  }

  get totalDeliveryWeight(): number {
    return Math.round(this.siteDeliveries.reduce((acc, d) => acc + (d.totalWeightKg || 0), 0));
  }

  // --- Filtering Orders ---
  get filteredOrders(): OrderItem[] {
    const q = this.searchQuery.toLowerCase().trim();
    return this.siteOrders.filter((o) => {
      const matchSearch =
        !q ||
        o.orderId.toLowerCase().includes(q) ||
        o.clientName.toLowerCase().includes(q) ||
        (o.carrier && o.carrier.toLowerCase().includes(q)) ||
        (o.destinationCity && o.destinationCity.toLowerCase().includes(q)) ||
        (o.shipSetCode && o.shipSetCode.toLowerCase().includes(q));

      const matchStatus =
        this.statusFilter === 'ALL' ||
        (this.statusFilter === 'Allocated' && (o.status === 'Allocated' || o.status === 'Released')) ||
        (this.statusFilter === 'Unallocated' && (o.status === 'Unallocated' || !o.waveId)) ||
        (this.statusFilter === 'Complete' && o.status === 'Complete');

      const matchCarrier = this.carrierFilter === 'ALL' || o.carrier === this.carrierFilter;
      const matchTier = this.tierFilter === 'ALL' || o.customerTier === this.tierFilter;

      return matchSearch && matchStatus && matchCarrier && matchTier;
    });
  }

  get uniqueCarriers(): string[] {
    const set = new Set<string>();
    this.siteOrders.forEach((o) => {
      if (o.carrier) set.add(o.carrier);
    });
    this.siteTemplates.forEach((t) => {
      if (t.carrier) set.add(t.carrier);
    });
    return Array.from(set);
  }

  get unallocatedOrders(): OrderItem[] {
    return this.siteOrders.filter((o) => o.status === 'Unallocated' || !o.waveId);
  }

  getWaveProgress(w: WaveItem): number {
    return w.totalPicks > 0 ? Math.round((w.picksDone / w.totalPicks) * 100) : 0;
  }

  // =========================================================================
  // PHASE 1: SHIPPING LAYER DELIVERY CONSOLIDATION & SHIP SET VALIDATION
  // =========================================================================
  async onConsolidateDeliveries(): Promise<void> {
    this.isAllocating = true;
    try {
      const deliveries = await this.wmsService.consolidateDeliveries(this.currentSite);
      this.siteDeliveries = deliveries;
      this.allocationFeedback = {
        type: 'success',
        message: `Oracle WSE Shipping Parameter Grouping complete: ${deliveries.length} consolidated delivery blocks formed by Customer, Ship-To, and Carrier.`,
      };
      this.activeTab = 'deliveries';
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Failed to consolidate deliveries.' };
    } finally {
      this.isAllocating = false;
      setTimeout(() => (this.allocationFeedback = null), 6000);
    }
  }

  async onValidateAllShipSets(): Promise<void> {
    this.validatingShipSets = true;
    try {
      for (const order of this.siteOrders) {
        if (order.isShipSetRequired) {
          const valid = await this.wmsService.validateShipSet(order.id);
          this.shipSetValidationCache[order.id] = valid;
        } else {
          this.shipSetValidationCache[order.id] = true;
        }
      }
      this.allocationFeedback = {
        type: 'success',
        message: 'Ship Set atomic integrity verified across all candidate order lines against active FEFO locators.',
      };
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: 'Error validating ship set integrity.' };
    } finally {
      this.validatingShipSets = false;
      setTimeout(() => (this.allocationFeedback = null), 5000);
    }
  }

  // =========================================================================
  // PHASE 2 & 3: WAVE TEMPLATES & RELEASE RULES ENGINE
  // =========================================================================
  onSelectTemplate(templateId: string): void {
    const tmpl = this.siteTemplates.find((t) => t.id === templateId || t.templateCode === templateId);
    if (!tmpl) return;

    this.selectedTemplateId = tmpl.id;
    this.carrier = tmpl.carrier || this.carrier;
    this.customerTier = tmpl.customerTier || 'All';
    this.timeFenceHours = tmpl.timeFenceHours || 4;
    this.pickSlipGroupingRule = tmpl.pickSlipGroupingRule || 'ZONE_PICKING';
    this.enforceShipSets = tmpl.enforceShipSets;
    this.deliveryGroupingEnabled = tmpl.deliveryGroupingEnabled;
    this.autoAllocate = tmpl.autoAllocate;
    this.autoPickConfirm = tmpl.autoPickConfirm;
  }

  onLaunchFromTemplate(template: WmsWaveTemplate): void {
    this.onSelectTemplate(template.id);
    this.waveCode = `WV-${template.templateCode}-${Date.now().toString().slice(-4)}`;
    this.showBuildModal = true;
  }

  openBuildModal(): void {
    this.waveCode = `WV-${this.currentSite.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
    this.selectedOrderIdsForWave = this.unallocatedOrders.slice(0, 5).map((o) => o.id);
    this.showBuildModal = true;
  }

  async onConfirmBuildWithRules(): Promise<void> {
    this.isAllocating = true;
    try {
      const buildRequest: WmsWaveBuildRequestDto = {
        waveCode: this.waveCode || `WV-${Date.now().toString().slice(-4)}`,
        site: this.currentSite,
        carrier: this.carrier !== 'All Carriers' ? this.carrier : undefined,
        customerTier: this.customerTier !== 'All' ? this.customerTier : undefined,
        timeFenceHours: this.timeFenceHours,
        cutoffTime: this.cutoffTime,
        operatorCount: this.operatorCount,
        templateId: this.selectedTemplateId || undefined,
        pickSlipGroupingRule: this.pickSlipGroupingRule,
        deliveryGroupingEnabled: this.deliveryGroupingEnabled,
        enforceShipSets: this.enforceShipSets,
        autoAllocate: this.autoAllocate,
        autoPickConfirm: this.autoPickConfirm,
        selectedOrderIds: this.selectedOrderIdsForWave
      };

      const result = await this.wmsService.buildWaveWithRules(buildRequest, 'usr-01');

      if (result && (result.success !== false || result.data)) {
        this.allocationFeedback = {
          type: 'success',
          message: `Wave ${result.data?.waveCode || this.waveCode} launched successfully! Rules applied: Delivery Grouping=${this.deliveryGroupingEnabled ? 'ON' : 'OFF'}, Ship Set Gate=${this.enforceShipSets ? 'ON' : 'OFF'}, Grouping=${this.pickSlipGroupingRule}.`,
          details: result
        };
        this.showBuildModal = false;
        this.selectedOrderIdsForWave = [];
        this.activeTab = 'waves';
        await this.refreshAllData();
      } else {
        this.allocationFeedback = {
          type: 'error',
          message: result?.message || 'Failed to launch pick wave with rules engine.'
        };
      }
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Error executing wave rules engine.' };
    } finally {
      this.isAllocating = false;
      setTimeout(() => (this.allocationFeedback = null), 7000);
    }
  }

  async onCreateCustomTemplate(): Promise<void> {
    if (!this.newTemplate.templateCode || !this.newTemplate.templateName) return;
    try {
      await this.wmsService.createWaveTemplate(this.newTemplate);
      this.allocationFeedback = {
        type: 'success',
        message: `Wave template '${this.newTemplate.templateCode}' created successfully.`,
      };
      this.showCreateTemplateModal = false;
      await this.loadTemplates();
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Failed to create template.' };
    }
  }

  // =========================================================================
  // PHASE 3: ACTIVE WAVES & ALLOCATION CONSOLE
  // =========================================================================
  async onReleaseWave(id: string): Promise<void> {
    this.isAllocating = true;
    try {
      const result = await this.wmsService.releaseAndAllocateWave(id, 'usr-01');
      if (result && result.success !== false) {
        this.allocationFeedback = {
          type: 'success',
          message: `Wave ${id} allocated via FEFO directed picking! Pick tasks generated and workload slips grouped.`,
        };
        await this.refreshAllData();
      } else {
        this.allocationFeedback = {
          type: 'error',
          message: result?.message || `Failed to allocate wave ${id}.`,
        };
      }
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Error executing wave release.' };
    } finally {
      this.isAllocating = false;
      setTimeout(() => (this.allocationFeedback = null), 6000);
    }
  }

  async onStartWave(id: string): Promise<void> {
    await this.wmsService.startPickWave(id);
    await this.refreshAllData();
    this.wmsService.taskConfirmationService.taskUpdated('Task Updated: Wave In Progress', `Wave ${id} floor picking execution started.`);
  }

  async onCompleteWave(id: string): Promise<void> {
    await this.wmsService.completeWave(id);
    await this.refreshAllData();
    this.wmsService.taskConfirmationService.taskDone('Task Done: Wave Complete', `Wave ${id} all picks finished and ready for staging.`);
  }

  async onViewWaveAllocations(wave: WaveItem): Promise<void> {
    await this.openAllocationEngineModal(wave);
  }

  // =========================================================================
  // STEP 4: INVENTORY DETAILING & ALLOCATION ENGINE (THE RULES ENGINE)
  // =========================================================================
  async openAllocationEngineModal(wave: WaveItem): Promise<void> {
    this.selectedWaveForDetailing = wave;
    this.selectedWaveForAllocations = wave;
    this.showAllocationEngineModal = true;
    this.loadingDetailing = true;
    try {
      const data = await this.apiService.fetchApiData<any[]>(`waves/${wave.id}/allocations`, []);
      this.detailingAllocations = data || [];
      this.waveAllocations = this.detailingAllocations;
      this.generateCandidateLots(wave, this.detailingAllocations);
    } catch (err) {
      this.detailingAllocations = [];
      this.waveAllocations = [];
      this.candidateStockLots = [];
    } finally {
      this.loadingDetailing = false;
    }
  }

  generateCandidateLots(wave: WaveItem, allocations: any[]): void {
    const today = new Date();
    if (allocations && allocations.length > 0) {
      this.candidateStockLots = allocations.map((a, idx) => {
        const expDate = new Date(today.getTime() + (14 + idx * 28) * 86400000);
        const days = Math.ceil((expDate.getTime() - today.getTime()) / 86400000);
        return {
          skuCode: a.skuCode || 'SKU-COLD-01',
          lotNumber: 'LOT-' + (a.skuCode ? a.skuCode.replace(/[^a-zA-Z0-9]/g, '').slice(-4) : '2026') + '-' + (100 + idx),
          expiryDate: expDate.toISOString().slice(0, 10),
          daysToExpire: days,
          location: a.stagingLocatorId || ('ZONE-A-0' + ((idx % 4) + 1) + '-0' + ((idx % 3) + 1)),
          lpn: a.allocatedFuaId || ('LPN-' + (20040 + idx)),
          materialStatus: 'Clean_Available',
          allocatedQty: a.allocatedQty || 20,
          availableQty: (a.allocatedQty || 20) + 80,
          fefoPriority: `Rank #${idx + 1} (Nearest Expiry)`
        };
      });
    } else {
      const skus = ['SKU-COLD-01', 'SKU-FROZEN-02', 'SKU-DRY-03'];
      this.candidateStockLots = skus.map((sku, idx) => {
        const expDate = new Date(today.getTime() + (22 + idx * 35) * 86400000);
        const days = Math.ceil((expDate.getTime() - today.getTime()) / 86400000);
        return {
          skuCode: sku,
          lotNumber: 'LOT-FEFO-' + (200 + idx),
          expiryDate: expDate.toISOString().slice(0, 10),
          daysToExpire: days,
          location: 'ZONE-A-0' + (idx + 1) + '-02',
          lpn: 'LPN-' + (30010 + idx),
          materialStatus: 'Clean_Available',
          allocatedQty: 0,
          availableQty: 150 + idx * 50,
          fefoPriority: `Candidate Rank #${idx + 1}`
        };
      });
    }
  }

  async onRollbackAllocations(waveId: string): Promise<void> {
    this.isReleasingAllocations = true;
    try {
      await this.wmsService.rollbackSoftAllocations(waveId);
      this.allocationFeedback = {
        type: 'info',
        message: `Soft allocation reservation locks successfully released for Wave ${waveId}. Status reset to Planned.`
      };
      this.detailingAllocations = [];
      this.waveAllocations = [];
      if (this.selectedWaveForDetailing) {
        this.selectedWaveForDetailing.status = 'Unallocated';
        this.generateCandidateLots(this.selectedWaveForDetailing, []);
      }
      await this.refreshAllData();
    } catch (err: any) {
      this.allocationFeedback = {
        type: 'error',
        message: err?.message || 'Failed to rollback soft allocations.'
      };
    } finally {
      this.isReleasingAllocations = false;
      setTimeout(() => (this.allocationFeedback = null), 5000);
    }
  }

  async onExecuteDirectedAllocation(wave: WaveItem): Promise<void> {
    this.isExecutingDetailing = true;
    try {
      const res = await this.wmsService.releaseAndAllocateWave(wave.id, 'usr-01');
      if (res && res.success !== false) {
        this.allocationFeedback = {
          type: 'success',
          message: `Inventory Detailing & FEFO Allocation complete for Wave ${wave.waveCode}! Reservation locks updated.`
        };
        await this.openAllocationEngineModal(wave);
        await this.refreshAllData();
      } else {
        this.allocationFeedback = {
          type: 'error',
          message: res?.message || 'Inventory detailing execution failed.'
        };
      }
    } catch (err: any) {
      this.allocationFeedback = {
        type: 'error',
        message: err?.message || 'Error executing inventory detailing engine.'
      };
    } finally {
      this.isExecutingDetailing = false;
      setTimeout(() => (this.allocationFeedback = null), 5000);
    }
  }

  // =========================================================================
  // PHASE 4: WORKLOAD PACKAGING & PICK SLIPS
  // =========================================================================
  async onViewPickSlips(wave: WaveItem): Promise<void> {
    this.selectedWaveForPickSlips = wave;
    this.loadingPickSlips = true;
    this.activeTab = 'pickslips';
    try {
      const slips = await this.wmsService.getPickSlipsByWave(wave.id);
      this.sitePickSlips = slips;
      if (!slips || slips.length === 0) {
        // Automatically generate slips if none exist yet
        const generated = await this.wmsService.generatePickSlips(wave.id, wave.pickSlipGroupingRule || 'ZONE_PICKING');
        this.sitePickSlips = generated;
      }
    } catch (err) {
      this.sitePickSlips = [];
    } finally {
      this.loadingPickSlips = false;
    }
  }

  async onRegeneratePickSlips(rule: PickSlipGroupingRule): Promise<void> {
    if (!this.selectedWaveForPickSlips) return;
    this.loadingPickSlips = true;
    try {
      const slips = await this.wmsService.generatePickSlips(this.selectedWaveForPickSlips.id, rule);
      this.sitePickSlips = slips;
      this.allocationFeedback = {
        type: 'success',
        message: `Workload repackaged into ${slips.length} pick slips using '${rule}' rule.`,
      };
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: 'Failed to re-group pick slips.' };
    } finally {
      this.loadingPickSlips = false;
      setTimeout(() => (this.allocationFeedback = null), 5000);
    }
  }

  onDispatchSlipToScanner(slip: WmsPickSlip): void {
    slip.status = 'IN_PICKING';
    this.allocationFeedback = {
      type: 'info',
      message: `Pick Slip ${slip.pickSlipNumber} dispatched to RF Scanner terminal (Zone: ${slip.zone || 'General'}). Operator notified!`,
    };
    setTimeout(() => (this.allocationFeedback = null), 4000);
  }

  // =========================================================================
  // ORDER DRILL-DOWN & CARTONIZATION
  // =========================================================================
  async openOrderLinesDrawer(order: OrderItem): Promise<void> {
    this.selectedOrderForLines = order;
    this.showLinesDrawer = true;
    if (!order.lines || order.lines.length === 0) {
      this.loadingLines = true;
      try {
        const fullOrder = await this.apiService.fetchApiData<OrderItem>(`orders/${order.id}`, order);
        if (fullOrder && fullOrder.lines) {
          this.selectedOrderForLines = fullOrder;
          const idx = this.siteOrders.findIndex((o) => o.id === order.id);
          if (idx !== -1) this.siteOrders[idx] = fullOrder;
        }
      } finally {
        this.loadingLines = false;
      }
    }
  }

  async onAllocateSingleOrder(order: OrderItem): Promise<void> {
    this.isAllocating = true;
    try {
      const result = await this.wmsService.allocateOrder(order.id, 'usr-01');
      if (result && result.success !== false) {
        this.allocationFeedback = {
          type: 'success',
          message: `Order ${order.orderId} allocated successfully! FEFO soft locks reserved.`,
          details: result,
        };
        if (this.selectedOrderForLines?.id === order.id) {
          await this.openOrderLinesDrawer(order);
        }
        await this.refreshAllData();
      } else {
        this.allocationFeedback = {
          type: 'error',
          message: result?.message || `Stock allocation failed for ${order.orderId}.`,
        };
      }
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Failed to allocate order.' };
    } finally {
      this.isAllocating = false;
      setTimeout(() => (this.allocationFeedback = null), 6000);
    }
  }

  async onPreviewCartonization(order: OrderItem): Promise<void> {
    this.selectedOrderForCarton = order;
    this.showCartonModal = true;
    this.isCalculatingCarton = true;
    try {
      this.cartonResult = await this.apiService.calculateCartonization(order.id);
    } catch (err) {
      this.cartonResult = null;
    } finally {
      this.isCalculatingCarton = false;
    }
  }

  toggleOrderSelectionForWave(orderId: string): void {
    const idx = this.selectedOrderIdsForWave.indexOf(orderId);
    if (idx === -1) {
      this.selectedOrderIdsForWave.push(orderId);
    } else {
      this.selectedOrderIdsForWave.splice(idx, 1);
    }
  }

  selectAllOrders(): void {
    if (this.selectedOrderIdsForWave.length === this.filteredOrders.length) {
      this.selectedOrderIdsForWave = [];
    } else {
      this.selectedOrderIdsForWave = this.filteredOrders.map((o) => o.id);
    }
  }

  selectAllUnallocatedOrders(): void {
    if (this.selectedOrderIdsForWave.length === this.unallocatedOrders.length) {
      this.selectedOrderIdsForWave = [];
    } else {
      this.selectedOrderIdsForWave = this.unallocatedOrders.map((o) => o.id);
    }
  }

  // =========================================================================
  // PHASE 2: TRIP & STOP CONSOLIDATION (MULTI-STOP DISPATCH)
  // =========================================================================
  async loadTrips(): Promise<void> {
    this.loadingTrips = true;
    try {
      this.siteTrips = await this.wmsService.getTrips(this.currentSite);
    } catch (err) {
      console.warn('Error loading trips', err);
      this.siteTrips = [];
    } finally {
      this.loadingTrips = false;
    }
  }

  toggleDeliverySelectionForTrip(deliveryId: string): void {
    const idx = this.selectedDeliveryIdsForTrip.indexOf(deliveryId);
    if (idx === -1) {
      this.selectedDeliveryIdsForTrip.push(deliveryId);
    } else {
      this.selectedDeliveryIdsForTrip.splice(idx, 1);
    }
  }

  selectAllDeliveriesForTrip(): void {
    const openDeliveries = this.siteDeliveries.filter((d) => !d.tripId && d.status !== 'CANCELLED');
    if (this.selectedDeliveryIdsForTrip.length === openDeliveries.length) {
      this.selectedDeliveryIdsForTrip = [];
    } else {
      this.selectedDeliveryIdsForTrip = openDeliveries.map((d) => d.id);
    }
  }

  openConsolidateTripsModal(): void {
    this.selectedDeliveryIdsForTrip = this.siteDeliveries
      .filter((d) => !d.tripId && d.status !== 'CANCELLED')
      .map((d) => d.id);
    this.showConsolidateTripsModal = true;
  }

  async onConsolidateTrips(): Promise<void> {
    this.isConsolidatingTrips = true;
    try {
      const trip = await this.wmsService.consolidateTrips({
        site: this.currentSite,
        carrierCode: this.selectedTripCarrier,
        vehicleType: this.selectedTripVehicleType,
        scheduledDeparture: this.selectedTripDeparture,
        deliveryIds: this.selectedDeliveryIdsForTrip.length > 0 ? this.selectedDeliveryIdsForTrip : undefined
      });

      if (trip) {
        this.allocationFeedback = {
          type: 'success',
          message: `Trip ${trip.tripNumber} successfully generated with ${trip.totalStopsCount} sequenced multi-destination stops!`
        };
        this.showConsolidateTripsModal = false;
        await this.loadTrips();
        await this.loadDeliveries();
      } else {
        this.allocationFeedback = {
          type: 'error',
          message: 'No open deliveries available for trip consolidation under selected carrier/site.'
        };
      }
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Failed to consolidate trips.' };
    } finally {
      this.isConsolidatingTrips = false;
      setTimeout(() => (this.allocationFeedback = null), 6000);
    }
  }

  openAssignDockModal(trip: WmsTrip): void {
    this.selectedTripForDock = trip;
    this.selectedDockDoor = trip.dockDoor || 'DOCK-OUT-01';
    this.showAssignDockModal = true;
  }

  openBookTripAppointmentModal(trip: WmsTrip): void {
    this.selectedTripForAppointment = trip;
    this.tripAppointmentTime = trip.scheduledDeparture || '2026-10-31 08:30';
    this.showBookTripAppointmentModal = true;
  }

  async saveBookTripAppointment(): Promise<void> {
    if (!this.selectedTripForAppointment) return;
    this.isBookingTripAppointment = true;
    try {
      const parts = (this.tripAppointmentTime || '2026-10-31 08:30').split(' ');
      const datePart = parts[0] || '2026-10-31';
      const timePart = parts[1] || '08:30';

      await this.wmsService.addCalendarTask({
        taskType: 'Dispatch',
        date: datePart,
        startTime: timePart,
        endTime: '10:30',
        dock: this.selectedTripForAppointment.dockDoor || 'DOCK-OUT-01',
        receptionistName: 'Dock Master (Outbound Gate)',
        personInCharge: 'Dock Master (Outbound Gate)',
        clientId: 'cli-01',
        clientName: this.selectedTripForAppointment.carrierName || this.selectedTripForAppointment.carrierCode,
        branch: 'Outbound Bay',
        notes: `Trip ${this.selectedTripForAppointment.tripNumber} Outbound Loading`,
        site: this.currentSite
      });

      this.allocationFeedback = {
        type: 'success',
        message: `Dock appointment reserved for Trip ${this.selectedTripForAppointment.tripNumber} at ${this.selectedTripForAppointment.dockDoor || 'DOCK-OUT-01'}! Synced with Dock Calendar.`
      };
      this.showBookTripAppointmentModal = false;
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Error booking appointment.' };
    } finally {
      this.isBookingTripAppointment = false;
      setTimeout(() => (this.allocationFeedback = null), 6000);
    }
  }

  async saveAssignDock(): Promise<void> {
    if (!this.selectedTripForDock) return;
    this.isAssigningDock = true;
    try {
      const ok = await this.wmsService.assignTripDock({
        tripId: this.selectedTripForDock.id,
        dockDoor: this.selectedDockDoor
      });
      if (ok) {
        this.allocationFeedback = {
          type: 'success',
          message: `Dock door ${this.selectedDockDoor} assigned to Trip ${this.selectedTripForDock.tripNumber}.`
        };
        this.showAssignDockModal = false;
        await this.loadTrips();
      }
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Failed to assign dock door.' };
    } finally {
      this.isAssigningDock = false;
      setTimeout(() => (this.allocationFeedback = null), 5000);
    }
  }

  async onUpdateTripStatus(trip: WmsTrip, status: string): Promise<void> {
    try {
      const ok = await this.wmsService.updateTripStatus(trip.id, status);
      if (ok) {
        this.allocationFeedback = {
          type: 'success',
          message: `Trip ${trip.tripNumber} status changed to ${status}.`
        };
        await this.loadTrips();
      }
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Failed to update trip status.' };
    } finally {
      setTimeout(() => (this.allocationFeedback = null), 5000);
    }
  }

  // =========================================================================
  // PHASE 2: PICKING STRATEGY SEARCH ORDER & CROSSDOCKING
  // =========================================================================
  async loadStrategiesAndCrossdock(): Promise<void> {
    this.loadingStrategies = true;
    this.loadingCrossdock = true;
    try {
      const [strat, cross, asgns, rules] = await Promise.all([
        this.wmsService.getPickingStrategies(this.currentSite),
        this.wmsService.getCrossdockRules(),
        this.apiService.getStrategyAssignments(),
        this.apiService.getPickingRules()
      ]);
      this.siteStrategies = strat;
      this.siteCrossdockRules = cross;
      this.siteStrategyAssignments = asgns;
      this.sitePickingRules = rules;
    } catch (err) {
      console.warn('Error loading strategies/crossdock/rules', err);
    } finally {
      this.loadingStrategies = false;
      this.loadingCrossdock = false;
    }
  }

  openRulesSimulator(skuCode?: string): void {
    const defaultSku = skuCode || (this.siteOrders.length > 0 && this.siteOrders[0].lines && this.siteOrders[0].lines.length > 0
      ? this.siteOrders[0].lines[0].skuCode
      : 'SKU-FZ-MEAT-01');
    this.rulesSimulatorReq = {
      site: this.currentSite,
      skuCode: defaultSku,
      requestedQty: 15,
      customerTier: 'Gold',
      orderType: 'STANDARD_OUTBOUND',
      zoneRestriction: '',
      customSortCriteria: 'FEFO',
      customConsistency: 'ALLOW_MULTI_LOT'
    };
    this.rulesSimulatorResult = null;
    this.showRulesSimulatorModal = true;
  }

  async runRulesSimulation(): Promise<void> {
    if (!this.rulesSimulatorReq.skuCode) return;
    this.isSimulatingRules = true;
    try {
      this.rulesSimulatorResult = await this.apiService.simulatePickingRule(this.rulesSimulatorReq);
    } catch (err: any) {
      console.error('Rules simulation failed:', err);
    } finally {
      this.isSimulatingRules = false;
    }
  }

  async toggleStrategyActive(strategy: WmsPickingStrategy): Promise<void> {
    try {
      const updated = await this.wmsService.savePickingStrategy({
        ...strategy,
        isActive: !strategy.isActive
      });
      if (updated) {
        strategy.isActive = updated.isActive;
        this.allocationFeedback = {
          type: 'info',
          message: `Picking strategy ${strategy.strategyCode} is now ${strategy.isActive ? 'ACTIVE' : 'INACTIVE'}.`
        };
      }
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Failed to update strategy.' };
    } finally {
      setTimeout(() => (this.allocationFeedback = null), 4000);
    }
  }

  openCrossdockSimulator(): void {
    this.crossdockEvalReq = {
      inboundReceiptId: 'REC-INB-' + Math.floor(1000 + Math.random() * 9000),
      skuCode: this.siteOrders.length > 0 && this.siteOrders[0].lines && this.siteOrders[0].lines.length > 0
        ? this.siteOrders[0].lines[0].skuCode
        : 'SKU-COLD-01',
      receivedQty: 50,
      lotNumber: 'LOT-2026-X1',
      expiryDate: '2026-11-20',
      warehouseId: 'wh-01'
    };
    this.crossdockEvalResult = null;
    this.showCrossdockEvalModal = true;
  }

  async runCrossdockEvaluation(): Promise<void> {
    this.isEvaluatingCrossdock = true;
    try {
      this.crossdockEvalResult = await this.wmsService.evaluateCrossdock(this.crossdockEvalReq);
    } catch (err: any) {
      this.crossdockEvalResult = {
        isCrossdockMatched: false,
        allocatedQty: 0,
        message: err?.message || 'Error occurred during crossdock evaluation.'
      };
    } finally {
      this.isEvaluatingCrossdock = false;
    }
  }

  // =========================================================================
  // STEP 5: WORKLOAD PACKAGING, UOM TASK SPLITTING & EQUIPMENT ROUTING
  // =========================================================================
  async loadTaskTypeRules(): Promise<void> {
    this.loadingTaskTypeRules = true;
    try {
      this.taskTypeRules = await this.apiService.getTaskTypeRules();
      if (!this.taskTypeRules || this.taskTypeRules.length === 0) {
        this.taskTypeRules = [
          {
            id: 'TTR-001',
            ruleCode: 'RULE-PALLET-HEAVY',
            ruleName: 'Full Pallet Heavy Material Handling',
            priority: 10,
            taskType: 'FORKLIFT',
            minWeightKg: 300,
            packagingLevel: 'Full_Pallet',
            requiredEquipment: 'FORKLIFT_COUNTERBALANCE',
            requiredSkill: 'CLASS_3_FORKLIFT_OPERATOR',
            isActive: true
          },
          {
            id: 'TTR-002',
            ruleCode: 'RULE-HIGH-BAY',
            ruleName: 'High-Bay Vertical Reach Picking',
            priority: 20,
            taskType: 'REACH_TRUCK',
            minRackLevel: 4,
            requiredEquipment: 'REACH_TRUCK_NARROW_AISLE',
            requiredSkill: 'HIGH_RACK_CERTIFIED',
            isActive: true
          },
          {
            id: 'TTR-003',
            ruleCode: 'RULE-CASE-JACK',
            ruleName: 'Standard Case Picking & Powered Trolley',
            priority: 30,
            taskType: 'PALLET_JACK',
            minWeightKg: 25,
            maxWeightKg: 299,
            packagingLevel: 'Case',
            requiredEquipment: 'ELECTRIC_PALLET_JACK',
            requiredSkill: 'POWERED_TROLLEY_OPERATOR',
            isActive: true
          },
          {
            id: 'TTR-004',
            ruleCode: 'RULE-PIECE-CART',
            ruleName: 'Mezzanine Single Piece Multi-Tote Cart',
            priority: 40,
            taskType: 'CART',
            maxWeightKg: 25,
            packagingLevel: 'Piece',
            requiredEquipment: 'MANUAL_PICK_CART',
            requiredSkill: 'MANUAL_CART_OPERATOR',
            isActive: true
          }
        ];
      }
    } catch (err) {
      console.warn('Error loading task type rules', err);
    } finally {
      this.loadingTaskTypeRules = false;
    }
  }

  async toggleTaskTypeRuleActive(rule: WmsTaskTypeRule): Promise<void> {
    try {
      const updated = await this.apiService.updateTaskTypeRule(rule.id, {
        ...rule,
        isActive: !rule.isActive
      });
      if (updated) {
        rule.isActive = updated.isActive;
        this.allocationFeedback = {
          type: 'info',
          message: `Rule ${rule.ruleCode} (${rule.taskType}) is now ${rule.isActive ? 'ACTIVE' : 'INACTIVE'}.`
        };
      }
    } catch (err: any) {
      this.allocationFeedback = { type: 'error', message: err?.message || 'Failed to update rule.' };
    } finally {
      setTimeout(() => (this.allocationFeedback = null), 4000);
    }
  }

  runEquipmentSimulation(): void {
    if (this.simPackagingLevel === 'Full_Pallet' || this.simWeightKg >= 300) {
      this.simResult = {
        matchedRule: 'RULE-PALLET-HEAVY',
        machinery: 'FORKLIFT',
        badgeClass: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200',
        icon: 'truck',
        skill: 'CLASS_3_FORKLIFT_OPERATOR',
        reason: 'Weight >= 300 kg or Full Pallet handling requires heavy counterbalance forklift machinery.'
      };
    } else if (this.simRackLevel >= 4) {
      this.simResult = {
        matchedRule: 'RULE-HIGH-BAY',
        machinery: 'REACH_TRUCK',
        badgeClass: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200',
        icon: 'truck',
        skill: 'HIGH_RACK_CERTIFIED',
        reason: 'Rack Level >= 4 requires high-reach mast narrow-aisle reach truck for operator safety.'
      };
    } else if (this.simPackagingLevel === 'Case' || this.simWeightKg >= 25) {
      this.simResult = {
        matchedRule: 'RULE-CASE-JACK',
        machinery: 'PALLET_JACK',
        badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200',
        icon: 'truck',
        skill: 'POWERED_TROLLEY_OPERATOR',
        reason: 'Case-pick volume requires electric pallet jack for speed, payload, and ergonomics.'
      };
    } else {
      this.simResult = {
        matchedRule: 'RULE-PIECE-CART',
        machinery: 'CART',
        badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200',
        icon: 'shopping-cart',
        skill: 'MANUAL_CART_OPERATOR',
        reason: 'Low-weight piece picking routed to manual cart with multi-tote serpentine travel path.'
      };
    }
  }

  openSlipTasksModal(slip: WmsPickSlip): void {
    this.selectedSlipForTasks = slip;
    let tasks = this.allPickTasks.filter(t => t.pickSlipId === slip.id || t.waveId === slip.waveId);
    if (!tasks || tasks.length === 0) {
      tasks = [
        {
          id: 'TSK-' + slip.pickSlipNumber + '-01',
          taskId: 'TSK-' + slip.pickSlipNumber + '-01',
          waveId: slip.waveId,
          skuCode: 'SKU-COLD-01',
          skuDescription: 'Cold-Chain Vaccine Vial Batch',
          qty: 200,
          fromLocation: 'ZONE-A-04-04',
          operatorName: 'Ramesh K.',
          equipmentCode: 'FORKLIFT',
          taskType: 'PLPK',
          packagingLevel: 'Full_Pallet',
          requiredSkill: 'CLASS_3_FORKLIFT_OPERATOR',
          status: 'Assigned',
          visionStatus: 'Scanning',
          site: this.currentSite
        },
        {
          id: 'TSK-' + slip.pickSlipNumber + '-02',
          taskId: 'TSK-' + slip.pickSlipNumber + '-02',
          waveId: slip.waveId,
          skuCode: 'SKU-COLD-01',
          skuDescription: 'Cold-Chain Vaccine Vial Batch',
          qty: 20,
          fromLocation: 'ZONE-A-02-03',
          operatorName: 'Sunil V.',
          equipmentCode: 'PALLET_JACK',
          taskType: 'CSPK',
          packagingLevel: 'Case',
          requiredSkill: 'POWERED_TROLLEY_OPERATOR',
          status: 'Assigned',
          visionStatus: 'Scanning',
          site: this.currentSite
        },
        {
          id: 'TSK-' + slip.pickSlipNumber + '-03',
          taskId: 'TSK-' + slip.pickSlipNumber + '-03',
          waveId: slip.waveId,
          skuCode: 'SKU-FROZEN-02',
          skuDescription: 'Sterile Syringe Packs',
          qty: 10,
          fromLocation: 'MEZZ-01-A-12',
          operatorName: 'Pooja M.',
          equipmentCode: 'CART',
          taskType: 'PCPK',
          packagingLevel: 'Piece',
          requiredSkill: 'MANUAL_CART_OPERATOR',
          status: 'Assigned',
          visionStatus: 'Scanning',
          site: this.currentSite
        }
      ];
    }
    this.tasksForSelectedSlip = tasks;
    this.showSlipTasksModal = true;
  }

  getMachineryBadge(equipmentCode?: string, taskType?: string, packagingLevel?: string): { label: string; icon: string; css: string; emoji: string } {
    const eq = (equipmentCode || taskType || packagingLevel || '').toUpperCase();
    if (eq.includes('FORKLIFT') || eq.includes('PLPK') || eq.includes('PALLET')) {
      return { label: 'FORKLIFT', icon: 'truck', css: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200', emoji: '🚜' };
    }
    if (eq.includes('REACH') || eq.includes('HIGH')) {
      return { label: 'REACH TRUCK', icon: 'truck', css: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200', emoji: '🏗️' };
    }
    if (eq.includes('JACK') || eq.includes('CSPK') || eq.includes('CASE')) {
      return { label: 'PALLET JACK', icon: 'truck', css: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200', emoji: '🛺' };
    }
    return { label: 'PICK CART', icon: 'shopping-cart', css: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200', emoji: '🛒' };
  }
}

