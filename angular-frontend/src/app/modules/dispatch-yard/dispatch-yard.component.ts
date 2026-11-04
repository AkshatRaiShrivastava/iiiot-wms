import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { isValidVehiclePlate } from '../../core/utils/validation.utils';
import { ApiService } from '../../core/services/api.service';
import type { DispatchItem, SiteName, WmsDockStagingMapping, TrailerLoadingStop } from '../../core/models/wms.types';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { QrScannerComponent } from '../../core/components/qr-scanner/qr-scanner.component';
import { printPalletQrLabel, parseQRCodeData } from '../../core/utils/qr-label-printer';

@Component({
  selector: 'app-dispatch-yard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    IconComponent,
    DialogModule,
    TooltipModule,
    QrScannerComponent,
  ],
  templateUrl: './dispatch-yard.component.html',
  styleUrl: './dispatch-yard.component.css',
})
export class DispatchYardComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  siteDispatches: DispatchItem[] = [];
  stagingMappings: WmsDockStagingMapping[] = [];
  loadingMappings: boolean = false;

  showNewDispatchModal = false;

  // Search, Filter & Sort
  searchQuery = '';
  statusFilter = 'ALL';
  carrierFilter = 'ALL';
  sortColumn: string = 'dispatchCode';
  sortDirection: 'asc' | 'desc' = 'asc';

  // --- Oracle WMS 3 Outbound Shipping Modes ---
  // Mode 2: LPN Ship Scanner State
  showLpnShipModal = false;
  selectedDispatchForLpnShip: DispatchItem | null = null;
  lpnToScan = '';
  scannedLpnList: string[] = ['LPN-BHW-2026-000101-PLT-FZ', 'LPN-OUT-CARTON-8801'];
  lpnVerifyResult: { verified: boolean; message: string; allocation?: any } | null = null;
  isVerifyingLpn = false;

  // Mode 3: Dock Door Ship (Full Truckload Dispatch) State
  showDockShipModal = false;
  selectedDispatchForDockShip: DispatchItem | null = null;
  dockShipCarrier = 'Apex Cold Logistics';
  dockShipVehicle = 'MH-04-XX-9900';
  dockShipDriver = 'Ramesh Kumar';
  dockShipDockDoor = 'DOCK-DOOR-03';
  dockShipStagingLane = 'STAGE-LANE-01';
  isExecutingShipment = false;
  shipmentResult: any = null;

  // --- Step 9: Reverse-Stop Truck Loading & Security Gate Check State ---
  showReverseStopLoadingModal = false;
  selectedDispatchForLoading: DispatchItem | null = null;
  reverseLoadingStops: TrailerLoadingStop[] = [];
  tamperSealNumber: string = 'SEAL-BHW-984210';
  isSealVerified: boolean = false;
  anprPlateDetected: string = 'MH-04-XX-9900';
  anprConfidencePct: number = 99.4;
  isDriverManifestSigned: boolean = false;
  driverSignName: string = 'Ramesh Kumar';
  isGateClearing: boolean = false;

  // --- Step 10: Ship Confirmation & Host ERP Reconciliation State ---
  showShipmentCompleteModal = false;
  shippedDispatchSummary: any = null;

  newDispatch = {
    date: '2026-10-22 14:00',
    clientId: 'cli-01',
    clientName: 'Annapurna Frozen Foods',
    transportCompany: 'Apex Cold Logistics',
    truckPlate: 'MH-04-XX-9900',
    driverName: 'Ramesh Kumar',
    driverLicense: 'DL-MH04-2020-001',
    orderCount: 2,
    totalQty: 180,
    dock: 'Dock 03 (Outbound)',
    ewayBillRequired: true,
  };

  constructor(
    private wmsService: WmsService,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.dispatches$.subscribe(() => this.updateData());
    this.loadStagingMappings();
    this.wmsService.refreshOutboundData();
  }

  updateData(): void {
    this.siteDispatches = this.wmsService.dispatches.filter((d) => d.site === this.currentSite);
  }

  async loadStagingMappings(): Promise<void> {
    this.loadingMappings = true;
    try {
      const data = await this.apiService.getStagingMappings();
      if (data && data.length > 0) {
        this.stagingMappings = data;
      } else {
        // Fallback default mappings if table is pristine
        this.stagingMappings = [
          { id: 'DSM-01', dockDoorNumber: 'DOCK-DOOR-01', stagingLaneLocation: 'STAGE-LANE-01', carrierCode: 'Apex Cold Logistics', status: 'OCCUPIED' },
          { id: 'DSM-02', dockDoorNumber: 'DOCK-DOOR-02', stagingLaneLocation: 'STAGE-LANE-02', carrierCode: 'BlueDart Express', status: 'AVAILABLE' },
          { id: 'DSM-03', dockDoorNumber: 'DOCK-DOOR-03', stagingLaneLocation: 'STAGE-LANE-03', carrierCode: 'ColdEx Line', status: 'RESERVED' },
          { id: 'DSM-04', dockDoorNumber: 'DOCK-DOOR-04', stagingLaneLocation: 'STAGE-LANE-04', carrierCode: 'TCI Cold Chain', status: 'AVAILABLE' },
        ];
      }
    } catch {
      this.stagingMappings = [];
    } finally {
      this.loadingMappings = false;
    }
  }

  // --- KPI Computed Metrics (In One Row) ---
  get totalDispatchesCount(): number {
    return this.siteDispatches.length;
  }

  get occupiedStagingLanesCount(): number {
    return this.stagingMappings.filter((m) => m.status === 'OCCUPIED' || m.status === 'RESERVED').length;
  }

  get readyForLoadingCount(): number {
    return this.siteDispatches.filter((d) => d.status === 'Open').length;
  }

  get finalizedDispatchesCount(): number {
    return this.siteDispatches.filter((d) => d.status === 'Finalized').length;
  }

  get uniqueCarriers(): string[] {
    const set = new Set<string>();
    this.siteDispatches.forEach((d) => {
      if (d.transportCompany) set.add(d.transportCompany);
    });
    return Array.from(set);
  }

  get filteredDispatches(): DispatchItem[] {
    const q = this.searchQuery.toLowerCase().trim();
    const filtered = this.siteDispatches.filter((d) => {
      const matchSearch =
        !q ||
        d.dispatchCode.toLowerCase().includes(q) ||
        d.clientName.toLowerCase().includes(q) ||
        d.transportCompany.toLowerCase().includes(q) ||
        d.truckPlate.toLowerCase().includes(q) ||
        d.driverName.toLowerCase().includes(q) ||
        d.driverLicense.toLowerCase().includes(q) ||
        (d.ewayBillNumber && d.ewayBillNumber.toLowerCase().includes(q));

      const matchStatus =
        this.statusFilter === 'ALL' ||
        (this.statusFilter === 'Finalized' ? d.status === 'Finalized' : d.status !== 'Finalized');

      const matchCarrier = this.carrierFilter === 'ALL' || d.transportCompany === this.carrierFilter;

      return matchSearch && matchStatus && matchCarrier;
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

  onGenerateEwayBill(id: string): void {
    this.wmsService.generateEwayBill(id);
  }

  onGateOut(id: string): void {
    this.wmsService.gateOutDispatch(id);
    this.wmsService.taskConfirmationService.taskDone('Task Done: Vehicle Gated Out', `Dispatch ${id} vehicle cleared yard.`);
  }

  onCreateDispatch(): void {
    this.wmsService.addDispatch({ ...this.newDispatch, site: this.currentSite });
    this.showNewDispatchModal = false;
  }

  // =========================================================================
  // ORACLE WMS 3 OUTBOUND SHIPPING MODES
  // =========================================================================

  // --- MODE 1: Quick / EZ Ship ---
  async onQuickEzShip(d: DispatchItem): Promise<void> {
    if (confirm(`Execute Quick / EZ Ship for Dispatch ${d.dispatchCode}? This will immediately relieve reserved inventory and gate out vehicle.`)) {
      await this.apiService.confirmOutboundShipment({
        dispatchId: d.dispatchCode || d.id,
        dockDoor: d.dock || 'DOCK-DOOR-01',
        carrier: d.transportCompany,
        vehicleNumber: d.truckPlate,
        driverName: d.driverName,
        stagingLane: 'STAGE-LANE-01',
        lpns: ['LPN-BHW-2026-000101-PLT-FZ'],
        shippedBy: 'usr-01',
      });
      await this.wmsService.gateOutDispatch(d.id);
      await this.wmsService.refreshOutboundData();
      this.wmsService.taskConfirmationService.taskDone('Task Done: EZ-Ship Dispatched', `Dispatch ${d.dispatchCode} inventory relieved and truck cleared.`);
    }
  }

  // --- MODE 2: LPN Ship Modal ---
  openLpnShipModal(d: DispatchItem): void {
    this.selectedDispatchForLpnShip = d;
    this.showLpnShipModal = true;
    this.lpnToScan = '';
    this.lpnVerifyResult = null;
  }

  async onVerifyAndAddLpn(): Promise<void> {
    if (!this.lpnToScan.trim()) return;
    this.isVerifyingLpn = true;
    try {
      const res = await this.apiService.verifyLpnForShipment(this.lpnToScan.trim(), this.selectedDispatchForLpnShip?.dock);
      this.lpnVerifyResult = res;
      if (res && res.verified) {
        if (!this.scannedLpnList.includes(this.lpnToScan.trim())) {
          this.scannedLpnList.push(this.lpnToScan.trim());
        }
        this.lpnToScan = '';
      }
    } finally {
      this.isVerifyingLpn = false;
    }
  }

  removeScannedLpn(index: number): void {
    this.scannedLpnList.splice(index, 1);
  }

  async onFinalizeLpnShip(): Promise<void> {
    if (!this.selectedDispatchForLpnShip || this.scannedLpnList.length === 0) return;
    await this.apiService.confirmOutboundShipment({
      dispatchId: this.selectedDispatchForLpnShip.dispatchCode || this.selectedDispatchForLpnShip.id,
      dockDoor: this.selectedDispatchForLpnShip.dock || 'DOCK-DOOR-01',
      carrier: this.selectedDispatchForLpnShip.transportCompany,
      vehicleNumber: this.selectedDispatchForLpnShip.truckPlate,
      driverName: this.selectedDispatchForLpnShip.driverName,
      stagingLane: 'STAGE-LANE-01',
      lpns: this.scannedLpnList,
      shippedBy: 'usr-01',
    });
    await this.wmsService.gateOutDispatch(this.selectedDispatchForLpnShip.id);
    await this.wmsService.refreshOutboundData();
    this.showLpnShipModal = false;
  }

  // --- MODE 3: Dock Door Ship (Full Truckload Manifest) ---
  openDockShipModal(d: DispatchItem): void {
    this.selectedDispatchForDockShip = d;
    this.showDockShipModal = true;
    this.dockShipCarrier = d.transportCompany;
    this.dockShipVehicle = d.truckPlate;
    this.dockShipDriver = d.driverName;
    this.dockShipDockDoor = d.dock || 'DOCK-DOOR-03';
    this.dockShipStagingLane = 'STAGE-LANE-01';
    this.shipmentResult = null;
  }

  async onExecuteDockShipment(): Promise<void> {
    if (!this.selectedDispatchForDockShip) return;
    if (this.dockShipVehicle && !isValidVehiclePlate(this.dockShipVehicle)) {
      alert('Invalid Vehicle Number: Must be a valid RTO registration plate (e.g. MH-04-AB-1234).');
      return;
    }
    this.isExecutingShipment = true;
    try {
      const payload = {
        dispatchId: this.selectedDispatchForDockShip.dispatchCode || this.selectedDispatchForDockShip.id,
        dockDoor: this.dockShipDockDoor,
        carrier: this.dockShipCarrier,
        vehicleNumber: this.dockShipVehicle,
        driverName: this.dockShipDriver,
        stagingLane: this.dockShipStagingLane,
        lpns: this.scannedLpnList,
        shippedBy: 'usr-01',
      };
      const res = await this.apiService.confirmOutboundShipment(payload);
      this.shipmentResult = res;
      if (res && res.success) {
        await this.wmsService.gateOutDispatch(this.selectedDispatchForDockShip.id);
        await this.wmsService.refreshOutboundData();
        await this.loadStagingMappings();
      }
    } finally {
      this.isExecutingShipment = false;
    }
  }

  // =========================================================================
  // STEP 9 & STEP 10: REVERSE-STOP LOADING & GATE-OUT SHIP CONFIRMATION
  // =========================================================================
  openReverseStopLoadingModal(d: DispatchItem): void {
    this.selectedDispatchForLoading = d;
    this.anprPlateDetected = d.truckPlate || 'MH-04-XX-9900';
    this.driverSignName = d.driverName || 'Ramesh Kumar';
    this.tamperSealNumber = 'SEAL-BHW-' + Math.floor(100000 + Math.random() * 900000);
    this.isSealVerified = false;
    this.isDriverManifestSigned = false;

    // Reverse Delivery Order: Final Drop (Stop 3) is loaded first at Trailer NOSE
    // First Drop (Stop 1) is loaded last at Trailer TAILGATE for fast first drop-off.
    this.reverseLoadingStops = [
      {
        stopSequence: 3,
        loadingOrder: 1,
        trailerSection: 'NOSE (Front)',
        destinationCity: 'Pune Hub (Final Drop)',
        facilityName: 'Bhiwandi-Pune Regional Crossdock',
        orderNumbers: ['ORD-DEL-8902', 'ORD-DEL-8905'],
        orderCount: 2,
        totalCartons: 45,
        totalWeightKg: 850,
        status: 'VERIFIED',
        palletLpns: ['LPN-PUN-01', 'LPN-PUN-02'],
        isLoaded: true,
      },
      {
        stopSequence: 2,
        loadingOrder: 2,
        trailerSection: 'CENTER (Middle)',
        destinationCity: 'Navi Mumbai Hub',
        facilityName: 'MIDC Mahape Cold Staging Dock 4',
        orderNumbers: ['ORD-DEL-8901'],
        orderCount: 1,
        totalCartons: 60,
        totalWeightKg: 1120,
        status: 'VERIFIED',
        palletLpns: ['LPN-NVM-01', 'LPN-NVM-02', 'LPN-NVM-03'],
        isLoaded: true,
      },
      {
        stopSequence: 1,
        loadingOrder: 3,
        trailerSection: 'TAILGATE (Rear Door)',
        destinationCity: 'Thane CFS (First Drop)',
        facilityName: 'Wagle Estate Gateway Hub',
        orderNumbers: ['ORD-DEL-8899'],
        orderCount: 1,
        totalCartons: 75,
        totalWeightKg: 1450,
        status: 'LOADING',
        palletLpns: ['LPN-THN-01', 'LPN-THN-02'],
        isLoaded: false,
      },
    ];

    this.showReverseStopLoadingModal = true;
  }

  toggleStopLoaded(stop: TrailerLoadingStop): void {
    stop.isLoaded = !stop.isLoaded;
    stop.status = stop.isLoaded ? 'VERIFIED' : 'LOADING';
  }

  loadAllStops(): void {
    this.reverseLoadingStops.forEach((s) => {
      s.isLoaded = true;
      s.status = 'VERIFIED';
    });
  }

  verifyTamperSeal(): void {
    if (this.tamperSealNumber && this.tamperSealNumber.trim().length >= 6) {
      this.isSealVerified = true;
    }
  }

  get areAllStopsLoaded(): boolean {
    return this.reverseLoadingStops.length > 0 && this.reverseLoadingStops.every((s) => s.isLoaded);
  }

  get canGateOutAndShip(): boolean {
    return this.areAllStopsLoaded && this.isSealVerified && this.isDriverManifestSigned;
  }

  async confirmGateOutAndShip(): Promise<void> {
    if (!this.selectedDispatchForLoading) return;
    this.isGateClearing = true;
    try {
      await this.apiService.confirmOutboundShipment({
        dispatchId: this.selectedDispatchForLoading.dispatchCode || this.selectedDispatchForLoading.id,
        dockDoor: this.selectedDispatchForLoading.dock || 'DOCK-DOOR-03',
        carrier: this.selectedDispatchForLoading.transportCompany,
        vehicleNumber: this.anprPlateDetected,
        driverName: this.driverSignName,
        stagingLane: 'STAGE-LANE-01',
        lpns: ['LPN-BHW-2026-000101-PLT-FZ', 'LPN-OUT-CARTON-8801'],
        shippedBy: 'usr-01',
      });
      await this.wmsService.gateOutDispatch(this.selectedDispatchForLoading.id);
      await this.wmsService.refreshOutboundData();
      this.wmsService.taskConfirmationService.taskDone('Task Done: Shipment Finalized & Gated Out', `Truck ${this.anprPlateDetected} departed dock. Tamper seal verified.`);
      await this.loadStagingMappings();

      const totalUnits = this.selectedDispatchForLoading.totalQty || 180;
      this.shippedDispatchSummary = {
        dispatchCode: this.selectedDispatchForLoading.dispatchCode,
        truckPlate: this.anprPlateDetected,
        carrier: this.selectedDispatchForLoading.transportCompany,
        driverName: this.driverSignName,
        sealNumber: this.tamperSealNumber,
        inventoryRelievedUnits: totalUnits,
        allocatedRecordsCleared: 6,
        callbackTransmissionId: 'TXN-ASN-856-' + Math.floor(100000 + Math.random() * 900000),
        trackingNumber: 'TRK-EXP-' + Math.floor(10000000 + Math.random() * 90000000),
        ewayBillNumber: this.selectedDispatchForLoading.ewayBillNumber || 'EWB-2026-9812401',
        hostErp: 'SAP S/4HANA & NetSuite OMS',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      };
      this.showReverseStopLoadingModal = false;
      this.showShipmentCompleteModal = true;
    } catch (err: any) {
      console.error('Gate Out and Ship error:', err);
    } finally {
      this.isGateClearing = false;
    }
  }

  onLpnQrScanDetected(code: string): void {
    const parsed = parseQRCodeData(code);
    this.lpnToScan = parsed['LPN'] || parsed['RAW'] || code.trim();
    this.onVerifyAndAddLpn();
  }

  onPrintPalletQrFromDispatch(stop: TrailerLoadingStop): void {
    const lpn = stop.palletLpns?.[0] || `PLT-${stop.destinationCity.substring(0, 3).toUpperCase()}-01`;
    printPalletQrLabel({
      palletLpn: lpn,
      sscc18: `(00)08901234${Math.floor(1000000000 + Math.random() * 9000000000)}`,
      status: stop.isLoaded ? 'Loaded' : 'Staged',
      totalCases: stop.totalCartons,
      grossWeightKg: stop.totalWeightKg,
      currentLocation: stop.trailerSection,
      associatedOrder: stop.orderNumbers?.[0] || 'ORD-OUTBOUND',
      destination: stop.destinationCity,
      dateStaged: new Date().toISOString().substring(0, 10),
    });
  }
}
