import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { AsnNotice, AsnLineItem, AsnRevisionLog, SiteName, PurchaseOrder, ClientCompany, WarehouseGate } from '../../core/models/wms.types';

@Component({
  selector: 'app-asn-management',
  standalone: false,
  templateUrl: './asn-management.component.html',
  styleUrl: './asn-management.component.css',
})
export class AsnManagementComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  asns: AsnNotice[] = [];
  siteAsns: AsnNotice[] = [];
  filteredAsns: AsnNotice[] = [];
  approvedPos: PurchaseOrder[] = [];
  clients: ClientCompany[] = [];

  // Summary Metrics
  totalInTransit = 0;
  totalArrived = 0;
  totalReceived = 0;
  totalShippedPackages = 0;

  // Search & Filters
  searchQuery = '';
  statusFilter = 'All';

  // Expandable Manifest Row
  expandedAsnId: string | null = null;

  // Modals
  showCreateModal = false;
  selectedAsnDetails: AsnNotice | null = null;

  // Manager Approval Modal State
  showApprovalModal = false;
  targetAsnForApproval: AsnNotice | null = null;
  approvalRemarks = 'Delivery schedule verified. Reschedule expected arrival if required.';

  // Creator Edit & Resubmit Modal State
  showEditModal = false;
  targetAsnForEdit: AsnNotice | null = null;
  editExpectedArrivalDate = '';
  editExpectedArrivalTime = '';
  editCarrierName = '';
  editTruckPlateNumber = '';
  editDriverName = '';
  editDriverPhone = '';
  editNotes = '';

  // Dock Arrival & Decoupled Entry Dock Selection Modal State
  showGateArrivalModal = false;
  targetAsnForGateArrival: AsnNotice | null = null;
  selectedGateId = 'gate-02'; // Default to a free dock
  selectedOccupiedDockId = '';
  dockFilterMode: 'Free' | 'Occupied' = 'Free';

  // Decoupled Warehouse Physical Unloading Docks Master
  warehouseGates: WarehouseGate[] = [
    {
      id: 'gate-01',
      name: 'Dock 01 (North Unloading Dock)',
      status: 'Occupied',
      currentTruckPlate: 'MH-04-JK-8899',
      currentAsnNumber: 'ASN-2026-0901',
      unloadingTaskInfo: 'Active Unloading: 200 Boxes Frozen Meat Cut A1',
    },
    {
      id: 'gate-02',
      name: 'Dock 02 (South Unloading Dock)',
      status: 'Free',
    },
    {
      id: 'gate-03',
      name: 'Dock 03 (East Cargo Dock)',
      status: 'Free',
    },
    {
      id: 'gate-04',
      name: 'Dock 04 (Express Ramp Dock)',
      status: 'Free',
    },
  ];

  // Form State for Creating New Multi-PO ASN
  asnNumber = 'ASN-2026-0903';
  selectedPoId = ''; // Backward compatibility
  selectedPoIds: string[] = []; // Multi-PO selection support
  poSearchQuery = ''; // Searchable PO input
  selectedSupplierId = '';
  supplierName = 'Annapurna Frozen Foods';
  carrierName = 'ColdTrans India Fleet';
  truckPlateNumber = 'MH-04-AB-9012';
  containerNumber = 'CONT-REEFER-8802';
  sealNumber = 'SEAL-SEC-99011';
  shippedDate = '2026-08-27';
  expectedArrivalDate = '2026-08-28';
  expectedArrivalTime = '14:30';
  originCity = 'Nashik Processing Facility';
  driverName = 'Suresh Patil';
  driverPhone = '+91 98222 33445';
  reeferTempTargetC = -18.0;
  notes = 'GPS live tracking enabled. Multi-PO consolidated shipment.';

  lineItems: AsnLineItem[] = [];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((s) => {
      this.currentSite = s;
      this.updateData();
    });
    this.wmsService.asns$.subscribe(() => this.updateData());
    this.wmsService.purchaseOrders$.subscribe((pos) => {
      this.approvedPos = pos.filter(
        (p) => p.site === this.currentSite && (p.status === 'Approved' || p.status === 'Issued')
      );
      if (this.approvedPos.length > 0 && this.selectedPoIds.length === 0) {
        const availablePo = this.approvedPos.find((p) => !this.isPoFullyAssigned(p)) || this.approvedPos[0];
        this.selectedPoIds = [availablePo.id];
        this.selectedPoId = availablePo.id;
        this.onPoSelect();
      }
    });
    this.wmsService.clients$.subscribe((c) => (this.clients = c));
  }

  get availablePos(): PurchaseOrder[] {
    return this.approvedPos;
  }

  get filteredApprovedPos(): PurchaseOrder[] {
    const q = this.poSearchQuery.toLowerCase().trim();
    if (!q) return this.approvedPos;
    return this.approvedPos.filter(
      (p) =>
        p.poNumber.toLowerCase().includes(q) ||
        p.supplierName.toLowerCase().includes(q)
    );
  }

  getSelectedPosObjects(): PurchaseOrder[] {
    return this.approvedPos.filter((p) => this.selectedPoIds.includes(p.id));
  }

  removeSelectedPo(poId: string): void {
    this.selectedPoIds = this.selectedPoIds.filter((id) => id !== poId);
    this.onPoSelect();
  }

  get freeDocks(): WarehouseGate[] {
    return this.warehouseGates.filter((g) => g.status === 'Free');
  }

  get occupiedDocks(): WarehouseGate[] {
    return this.warehouseGates.filter((g) => g.status === 'Occupied');
  }

  getAssignedQtyForPoItem(poNumber: string, skuCode: string): number {
    return this.asns.reduce((sum, asn) => {
      if (asn.status === 'Cancelled') return sum;
      if (!asn.poNumber.includes(poNumber)) return sum;
      const matchingItem = asn.items.find(
        (i) => (i.poNumber ? i.poNumber === poNumber : true) && i.skuCode === skuCode
      );
      return sum + (matchingItem ? matchingItem.shippedQty || 0 : 0);
    }, 0);
  }

  getRemainingQtyForPoItem(poNumber: string, item: any): number {
    const assigned = this.getAssignedQtyForPoItem(poNumber, item.skuCode);
    return Math.max(0, item.orderedQty - assigned);
  }

  isPoFullyAssigned(po: PurchaseOrder): boolean {
    return po.lineItems.every((item) => this.getRemainingQtyForPoItem(po.poNumber, item) <= 0);
  }

  getUnassignedItemsCount(po: PurchaseOrder): number {
    return po.lineItems.filter((item) => this.getRemainingQtyForPoItem(po.poNumber, item) > 0).length;
  }

  onDockFilterChange(): void {
    if (this.dockFilterMode === 'Free') {
      if (this.freeDocks.length > 0) {
        this.selectedGateId = this.freeDocks[0].id;
      }
    } else {
      if (this.occupiedDocks.length > 0) {
        this.selectedGateId = this.occupiedDocks[0].id;
      }
    }
  }

  getSelectedOccupiedDockObj(): WarehouseGate | undefined {
    return this.warehouseGates.find((g) => g.id === this.selectedOccupiedDockId);
  }

  releaseSelectedOccupiedDock(): void {
    const dock = this.getSelectedOccupiedDockObj();
    if (dock) {
      this.onFreeGate(dock);
      this.selectedOccupiedDockId = '';
    }
  }

  updateData(): void {
    this.asns = this.wmsService.asns;
    this.siteAsns = this.asns.filter((a) => a.destinationSite === this.currentSite);

    this.totalInTransit = this.siteAsns.filter((a) => a.status === 'In Transit' || a.status === 'Pending Approval' || a.status === 'Revision Requested').length;
    this.totalArrived = this.siteAsns.filter((a) => a.status === 'Arrived at Gate').length;
    this.totalReceived = this.siteAsns.filter((a) => a.status === 'Received & Docked').length;
    this.totalShippedPackages = this.siteAsns.reduce((sum, a) => sum + a.totalPackagesCount, 0);

    this.applyFilters();
  }

  applyFilters(): void {
    const query = this.searchQuery.toLowerCase().trim();
    this.filteredAsns = this.siteAsns.filter((asn) => {
      const matchSearch =
        !query ||
        asn.asnNumber.toLowerCase().includes(query) ||
        asn.poNumber.toLowerCase().includes(query) ||
        asn.supplierName.toLowerCase().includes(query) ||
        asn.carrierName.toLowerCase().includes(query) ||
        asn.truckPlateNumber.toLowerCase().includes(query) ||
        (asn.containerNumber && asn.containerNumber.toLowerCase().includes(query)) ||
        (asn.sealNumber && asn.sealNumber.toLowerCase().includes(query)) ||
        (asn.assignedGateNumber && asn.assignedGateNumber.toLowerCase().includes(query));

      const matchStatus = this.statusFilter === 'All' || asn.status === this.statusFilter;

      return matchSearch && matchStatus;
    });
  }

  toggleExpandAsn(id: string): void {
    this.expandedAsnId = this.expandedAsnId === id ? null : id;
  }

  toggleExpandRow(id: string): void {
    this.toggleExpandAsn(id);
  }

  openDetailsModal(asn: AsnNotice): void {
    this.selectedAsnDetails = asn;
  }

  openPoModule(): void {
    this.wmsService.setActiveModuleId(25);
  }

  openInboundGrnModule(): void {
    this.wmsService.setActiveModuleId(3);
  }

  getStatusBadgeClass(status: string): string {
    if (status === 'Pending Approval') return 'badge-purple';
    if (status === 'Revision Requested') return 'badge-amber';
    if (status === 'In Transit') return 'badge-blue';
    if (status === 'Arrived at Gate') return 'badge-navy-outline';
    if (status === 'Received & Docked') return 'badge-green';
    return 'badge-gray';
  }

  getSelectedGateObj(): WarehouseGate | undefined {
    return this.warehouseGates.find((g) => g.id === this.selectedGateId);
  }

  isPoSelected(poId: string): boolean {
    return this.selectedPoIds.includes(poId);
  }

  togglePoSelection(poId: string): void {
    if (this.selectedPoIds.includes(poId)) {
      this.selectedPoIds = this.selectedPoIds.filter((id) => id !== poId);
    } else {
      this.selectedPoIds.push(poId);
    }
    this.onPoSelect();
  }

  onPoSelect(): void {
    const selectedPos = this.approvedPos.filter((p) => this.selectedPoIds.includes(p.id));
    if (selectedPos.length > 0) {
      this.supplierName = Array.from(new Set(selectedPos.map((p) => p.supplierName))).join(', ');
      this.selectedSupplierId = selectedPos[0].supplierClientId;

      const items: AsnLineItem[] = [];
      selectedPos.forEach((po) => {
        po.lineItems.forEach((item, idx) => {
          const remainingQty = this.getRemainingQtyForPoItem(po.poNumber, item);
          if (remainingQty > 0) {
            items.push({
              id: `asni-${po.id}-${item.id}-${idx}`,
              poNumber: po.poNumber,
              skuCode: item.skuCode,
              skuDescription: item.skuDescription,
              uom: item.uom,
              shippedQty: remainingQty,
              lotNumber: `LOT-20260827-${po.poNumber.slice(-3)}-0${idx + 1}`,
              expiryDate: '2026-12-31',
              unitPrice: item.unitPrice,
              totalAmount: item.unitPrice ? item.unitPrice * remainingQty : item.totalAmount,
              selected: true,
            });
          }
        });
      });
      this.lineItems = items;
    } else {
      this.lineItems = [];
    }
  }

  isAllItemsSelected(): boolean {
    return this.lineItems.length > 0 && this.lineItems.every((item) => item.selected !== false);
  }

  toggleSelectAllItems(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.lineItems.forEach((item) => (item.selected = checked));
  }

  getSelectedItemsCount(): number {
    return this.lineItems.filter((item) => item.selected !== false).length;
  }

  getSelectedItemsTotalQty(): number {
    return this.lineItems
      .filter((item) => item.selected !== false)
      .reduce((sum, item) => sum + (item.shippedQty || 0), 0);
  }

  openCreateModal(): void {
    this.asnNumber = `ASN-2026-090${this.siteAsns.length + 3}`;
    this.poSearchQuery = '';
    if (this.approvedPos.length > 0) {
      const availablePo = this.approvedPos.find((p) => !this.isPoFullyAssigned(p)) || this.approvedPos[0];
      this.selectedPoIds = [availablePo.id];
      this.selectedPoId = availablePo.id;
      this.onPoSelect();
    }
    this.showCreateModal = true;
  }

  onCreateAsn(): void {
    if (!this.asnNumber || !this.truckPlateNumber) {
      alert('Please enter ASN Number and Truck Plate Number.');
      return;
    }

    const selectedItems = this.lineItems.filter((item) => item.selected !== false);
    if (selectedItems.length === 0) {
      alert('Please select at least one item with remaining quantity to include in the Advance Shipping Notice.');
      return;
    }

    const poNumbersList = Array.from(
      new Set(selectedItems.map((item) => item.poNumber || 'PO-2026-0801'))
    ).join(', ');

    const totalQty = selectedItems.reduce((sum, item) => sum + (item.shippedQty || 0), 0);

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const initialHistory: AsnRevisionLog[] = [
      {
        revisionNumber: 0,
        requestedAt: now,
        managerComment: `ASN Registered & Submitted for Inbound Manager Approval (${this.notes || 'Carrier pre-dispatch'})`,
      }
    ];

    const newAsn: Omit<AsnNotice, 'id'> = {
      asnNumber: this.asnNumber,
      poNumber: poNumbersList,
      supplierClientId: this.selectedSupplierId || 'cli-01',
      supplierName: this.supplierName,
      carrierName: this.carrierName,
      truckPlateNumber: this.truckPlateNumber,
      containerNumber: this.containerNumber,
      sealNumber: this.sealNumber,
      shippedDate: this.shippedDate,
      expectedArrivalDate: this.expectedArrivalDate,
      expectedArrivalTime: this.expectedArrivalTime,
      originCity: this.originCity,
      destinationSite: this.currentSite,
      driverName: this.driverName,
      driverPhone: this.driverPhone,
      reeferTempTargetC: this.reeferTempTargetC,
      status: 'Pending Approval', // Initially created as Pending Approval
      revisionCount: 0,
      revisionHistory: initialHistory,
      totalPackagesCount: totalQty,
      totalWeightKg: totalQty * 20,
      notes: this.notes,
      items: selectedItems,
    };

    this.wmsService.addAsn(newAsn);
    this.showCreateModal = false;
    alert(`ASN ${this.asnNumber} registered successfully! Sent to Inbound Manager for approval before dock arrival.`);
  }

  // Manager Approval Modal Handlers
  openApprovalModal(asn: AsnNotice): void {
    this.targetAsnForApproval = asn;
    this.approvalRemarks = 'Please reschedule expected arrival date/time to tomorrow 10:00 AM as dock schedule is full today.';
    this.showApprovalModal = true;
  }

  onApproveAsn(): void {
    if (!this.targetAsnForApproval) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const history: AsnRevisionLog[] = this.targetAsnForApproval.revisionHistory ? [...this.targetAsnForApproval.revisionHistory] : [];
    history.push({
      revisionNumber: (this.targetAsnForApproval.revisionCount || 0) + 1,
      requestedAt: now,
      managerComment: `Approved by Inbound Logistics Manager — ${this.approvalRemarks || 'Dock schedule cleared'}`,
    });

    this.wmsService.updateAsn({
      ...this.targetAsnForApproval,
      status: 'In Transit',
      revisionHistory: history,
      notes: (this.targetAsnForApproval.notes || '') + ` | Manager Approved: ${this.approvalRemarks}`,
    });
    this.showApprovalModal = false;
    this.targetAsnForApproval = null;
  }

  // Manager requests revision/date reschedule
  onRejectAsn(): void {
    if (!this.targetAsnForApproval) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newCount = (this.targetAsnForApproval.revisionCount || 0) + 1;
    const history = this.targetAsnForApproval.revisionHistory ? [...this.targetAsnForApproval.revisionHistory] : [];

    history.push({
      revisionNumber: newCount,
      requestedAt: now,
      managerComment: this.approvalRemarks,
    });

    this.wmsService.updateAsn({
      ...this.targetAsnForApproval,
      revisionCount: newCount,
      revisionHistory: history,
      status: 'Revision Requested',
      managerRejectionComment: this.approvalRemarks,
    });
    this.showApprovalModal = false;
    alert(`Revision #${newCount} requested for ASN ${this.targetAsnForApproval.asnNumber}. Creator can now update details and resubmit.`);
    this.targetAsnForApproval = null;
  }

  // Creator Edit & Resubmit Modal Handlers
  openEditModal(asn: AsnNotice): void {
    this.targetAsnForEdit = asn;
    this.editExpectedArrivalDate = asn.expectedArrivalDate;
    this.editExpectedArrivalTime = asn.expectedArrivalTime;
    this.editCarrierName = asn.carrierName;
    this.editTruckPlateNumber = asn.truckPlateNumber;
    this.editDriverName = asn.driverName;
    this.editDriverPhone = asn.driverPhone;
    this.editNotes = asn.notes || '';
    this.showEditModal = true;
  }

  onResubmitAsn(): void {
    if (!this.targetAsnForEdit) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const history = this.targetAsnForEdit.revisionHistory ? [...this.targetAsnForEdit.revisionHistory] : [];
    if (history.length > 0) {
      history[history.length - 1].resubmittedAt = now;
      history[history.length - 1].resubmittedNotes = this.editNotes;
    }

    this.wmsService.updateAsn({
      ...this.targetAsnForEdit,
      expectedArrivalDate: this.editExpectedArrivalDate,
      expectedArrivalTime: this.editExpectedArrivalTime,
      carrierName: this.editCarrierName,
      truckPlateNumber: this.editTruckPlateNumber,
      driverName: this.editDriverName,
      driverPhone: this.editDriverPhone,
      notes: this.editNotes,
      revisionHistory: history,
      status: 'Pending Approval', // Resubmit back to Manager for approval!
    });
    this.showEditModal = false;
    alert(`ASN ${this.targetAsnForEdit.asnNumber} (Revision #${this.targetAsnForEdit.revisionCount || 1}) updated and resubmitted for Manager Approval!`);
    this.targetAsnForEdit = null;
  }

  // Open Decoupled Warehouse Dock Selection Modal
  openGateArrivalModal(asn: AsnNotice): void {
    if (asn.status === 'Pending Approval' || asn.status === 'Revision Requested') {
      alert('This ASN must be approved by Inbound Manager before selecting dock arrival.');
      return;
    }
    this.targetAsnForGateArrival = asn;
    this.dockFilterMode = 'Free';
    const firstFreeGate = this.freeDocks[0];
    this.selectedGateId = firstFreeGate ? firstFreeGate.id : this.warehouseGates[0].id;
    this.showGateArrivalModal = true;
  }

  onConfirmGateArrival(): void {
    if (!this.targetAsnForGateArrival) return;
    const gateObj = this.getSelectedGateObj();
    const gateNameStr = gateObj ? gateObj.name : 'Dock 02 (South Unloading Dock)';
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    // Update Dock Status to Occupied
    if (gateObj) {
      gateObj.status = 'Occupied';
      gateObj.currentTruckPlate = this.targetAsnForGateArrival.truckPlateNumber;
      gateObj.currentAsnNumber = this.targetAsnForGateArrival.asnNumber;
      gateObj.unloadingTaskInfo = `Arrived for unloading: ${this.targetAsnForGateArrival.poNumber}`;
    }

    this.wmsService.updateAsn({
      ...this.targetAsnForGateArrival,
      status: 'Arrived at Gate',
      assignedGateNumber: gateNameStr,
      gateArrivalTimestamp: now,
    });

    this.showGateArrivalModal = false;
    this.targetAsnForGateArrival = null;
  }

  onFreeGate(gate: WarehouseGate): void {
    gate.status = 'Free';
    gate.currentTruckPlate = undefined;
    gate.currentAsnNumber = undefined;
    gate.unloadingTaskInfo = undefined;
  }

  onDeleteAsn(id: string): void {
    if (confirm('Are you sure you want to delete this Advance Shipping Notice?')) {
      this.wmsService.deleteAsn(id);
      this.selectedAsnDetails = null;
    }
  }
}
