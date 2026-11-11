import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SkuItem } from '../../core/models/wms.types';
import { isValidHsnCode, isValidGstRate, isValidRslPercentage, isValidShelfLifeDays, isValidEan13 } from '../../core/utils/validation.utils';
import { printSkuBarcodeLabel } from '../../core/utils/qr-label-printer';
import { IconComponent } from '../../core/components/icon/icon.component';

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-sku-master',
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
    TooltipModule,
  ],
  templateUrl: './sku-master.component.html',
  styleUrl: './sku-master.component.css',
})
export class SkuMasterComponent implements OnInit {
  skus: SkuItem[] = [];

  // Filter & Search State (Synchronized with Item-Wise Inventory pattern)
  searchQuery = '';
  statusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  categoryFilter = 'ALL';
  tempClassFilter = 'ALL';
  abcFilter = 'ALL';
  showFilterPopover = false;

  // Filter Dropdown Options
  categories: string[] = ['ALL'];
  thermalOptions: string[] = ['ALL', 'FROZEN', 'CHILL', 'DRY', 'DEEP_FREEZE', 'CONTROLLED_AMBIENT'];
  abcOptions: string[] = ['ALL', 'A', 'B', 'C'];

  // Modal State
  showModal = false;
  isEditMode = false;
  validationError: string = '';
  selectedSku: SkuItem | null = null;
  activeModalTab: 'general' | 'packaging' | 'thermal' | 'quality' | 'inventory' = 'general';

  // 35 Standard Regulatory SKU Fields Model
  formModel = {
    code: '',
    description: '',
    clientId: 'cli-01',
    clientName: 'Annapurna Frozen Foods',
    category: 'Frozen Foods',
    hsnCode: '02023000',
    gstPct: 12.0,
    baseUoM: 'CS (Case)',
    unitNetWtKg: 20.0,
    unitsPerCase: 1,
    casesPerPallet: 48,
    unitsPerPallet: 48,
    caseGrossWtKg: 21.2,
    caseDimsLxWxHCm: '40 × 30 × 25 cm',
    tempClass: 'FROZEN',
    storageMinC: -22.0,
    storageMaxC: -18.0,
    allowedZones: 'A1, FRZ-01',
    shelfLifeDays: 365,
    minRslAtReceiptPct: 75.0,
    rotationRule: 'FEFO',
    lotTracked: true,
    serialTracked: false,
    hazmatClass: 'Non-Hazmat',
    unNumber: '',
    fragile: false,
    ean13Barcode: '8901234567890',
    rfidTagEnabled: true,
    abcClass: 'A',
    minQty: 100,
    maxQty: 1500,
    reorderQty: 300,
    unitPriceInr: 4500.0,
    stockedAt: 'WH-BHW',
    status: 'Active' as 'Active' | 'Inactive',
    isContainer: false,
    cartonGroup: 'STANDARD_CARTONS',
    containerType: 'CTN',
    interiorVolumeM3: 0.05,
    maxWeightCapacityKg: 25.0,
  };

  uomOptions = [
    'EA (Each)',
    'CS (Case)',
    'BOX (Box)',
    'CTN (Carton)',
    'PLT (Pallet)',
    'KG (Kilogram)',
    'G (Gram)',
    'L (Liter)',
    'ML (Milliliter)',
    'MT (Metric Tonne)',
    'DRUM (Drum/Barrel)',
    'BAG (Bag/Sack)',
    'CRATE (Plastic Crate)',
  ];

  categoryOptions = [
    'Frozen Foods',
    'Dairy Frozen',
    'Chilled Dairy',
    'Ambient Dry',
    'Frozen Fruits',
    'Pharmaceutical Cold-Chain',
    'Chemicals',
    'Raw Materials',
  ];

  tempClassOptions = ['FROZEN', 'CHILL', 'DRY', 'DEEP_FREEZE', 'CONTROLLED_AMBIENT'];
  rotationRuleOptions = ['FEFO', 'FIFO', 'FMFO', 'LEFO'];
  abcClassOptions = ['A', 'B', 'C'];
  hazmatOptions = [
    'Non-Hazmat',
    'Class 8 (Corrosive)',
    'Class 2.1 (Flammable Gas)',
    'Biological Specimen (Cat B)',
    'Class 9 (Misc)',
  ];

  clientOptions = [
    { id: 'cli-01', name: 'Annapurna Frozen Foods' },
    { id: 'cli-02', name: 'Cargo Industries Ltd' },
    { id: 'cli-03', name: 'Apex BioLogistics' },
    { id: 'cli-04', name: 'FreshFarm Organics' },
  ];

  warehouseOptions = ['WH-BHW', 'WH-NOD', 'WH-KOL', 'WH-BLR'];

  constructor(public wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.skus$.subscribe((s) => {
      this.skus = s.map((item) => this.normalizeSku(item));
      this.refreshCategories();
    });
  }

  refreshCategories(): void {
    const catSet = new Set<string>();
    this.skus.forEach((item) => {
      if (item.category) catSet.add(item.category);
    });
    this.categories = ['ALL', ...Array.from(catSet)];
  }

  normalizeSku(item: SkuItem): SkuItem {
    return {
      ...item,
      baseUoM: item.baseUoM || item.uom || 'CS (Case)',
      hsnCode: item.hsnCode || '02023000',
      gstPct: item.gstPct !== undefined ? item.gstPct : 12,
      unitNetWtKg: item.unitNetWtKg ?? item.weightKg ?? 10.0,
      unitsPerCase: item.unitsPerCase ?? item.caseQty ?? 1,
      casesPerPallet: item.casesPerPallet ?? 48,
      unitsPerPallet: item.unitsPerPallet ?? item.palletQty ?? 48,
      caseGrossWtKg: item.caseGrossWtKg ?? item.grossWeightKg ?? 11.0,
      caseDimsLxWxHCm: item.caseDimsLxWxHCm || '40 × 30 × 25 cm',
      tempClass:
        item.tempClass ||
        (item.tempRequirement?.includes('Freezer')
          ? 'FROZEN'
          : item.tempRequirement?.includes('Cold')
          ? 'CHILL'
          : 'DRY'),
      storageMinC: item.storageMinC ?? -22,
      storageMaxC: item.storageMaxC ?? -18,
      allowedZones: item.allowedZones || 'A1, FRZ-01',
      shelfLifeDays: item.shelfLifeDays ?? 365,
      minRslAtReceiptPct: item.minRslAtReceiptPct ?? 75,
      rotationRule: item.rotationRule || (item.fefoEnabled ? 'FEFO' : 'FIFO'),
      lotTracked: item.lotTracked ?? true,
      serialTracked: item.serialTracked ?? false,
      hazmatClass: item.hazmatClass || 'Non-Hazmat',
      unNumber: item.unNumber ?? null,
      fragile: item.fragile ?? false,
      ean13Barcode: item.ean13Barcode || '8901234567890',
      rfidTagEnabled: item.rfidTagEnabled ?? true,
      abcClass: item.abcClass || 'A',
      minQty: item.minQty ?? 100,
      maxQty: item.maxQty ?? 1500,
      reorderQty: item.reorderQty ?? 300,
      unitPriceInr: item.unitPriceInr ?? item.unitPrice ?? 4500,
      stockedAt: item.stockedAt || 'WH-BHW',
      status: item.status || 'Active',
      createdBy: item.createdBy || 'usr-01',
      createdAt: item.createdAt || '02 Nov 2026, 02:29 pm',
      updatedBy: item.updatedBy || 'usr-01',
      updatedAt: item.updatedAt || '02 Nov 2026, 02:29 pm',
    };
  }

  // Filter Popover Handlers
  toggleFilterPopover(): void {
    this.showFilterPopover = !this.showFilterPopover;
  }

  setStatusFilter(status: 'ALL' | 'Active' | 'Inactive'): void {
    this.statusFilter = status;
  }

  setCategoryFilter(cat: string): void {
    this.categoryFilter = cat;
  }

  setTempClassFilter(t: string): void {
    this.tempClassFilter = t;
  }

  setAbcFilter(abc: string): void {
    this.abcFilter = abc;
  }

  resetFilters(): void {
    this.statusFilter = 'ALL';
    this.categoryFilter = 'ALL';
    this.tempClassFilter = 'ALL';
    this.abcFilter = 'ALL';
    this.searchQuery = '';
  }

  get activeFiltersCount(): number {
    let count = 0;
    if (this.statusFilter !== 'ALL') count++;
    if (this.categoryFilter !== 'ALL') count++;
    if (this.tempClassFilter !== 'ALL') count++;
    if (this.abcFilter !== 'ALL') count++;
    return count;
  }

  // Summary Metrics (Scorecards)
  get totalSkusCount(): number {
    return this.skus.length;
  }

  get activeSkusCount(): number {
    return this.skus.filter((s) => s.status === 'Active').length;
  }

  get inactiveSkusCount(): number {
    return this.skus.filter((s) => s.status === 'Inactive').length;
  }

  get coldChainCount(): number {
    return this.skus.filter(
      (s) =>
        s.tempClass === 'FROZEN' ||
        s.tempClass === 'DEEP_FREEZE' ||
        s.tempClass === 'CHILL'
    ).length;
  }

  // Filtered List for Table
  get filteredSkus(): SkuItem[] {
    const q = this.searchQuery.trim().toLowerCase();
    return this.skus.filter((s) => {
      // 1. Lifecycle Status Filter
      if (this.statusFilter !== 'ALL' && s.status !== this.statusFilter) {
        return false;
      }
      // 2. Category Filter
      if (this.categoryFilter !== 'ALL' && s.category !== this.categoryFilter) {
        return false;
      }
      // 3. Thermal Regime Filter
      if (this.tempClassFilter !== 'ALL' && s.tempClass !== this.tempClassFilter) {
        return false;
      }
      // 4. ABC Class Filter
      if (this.abcFilter !== 'ALL' && s.abcClass !== this.abcFilter) {
        return false;
      }

      // 5. Search Text Match across code, description, client, HSN, barcode, category, zone, warehouse
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        (s.clientName && s.clientName.toLowerCase().includes(q)) ||
        (s.hsnCode && s.hsnCode.toLowerCase().includes(q)) ||
        (s.ean13Barcode && s.ean13Barcode.toLowerCase().includes(q)) ||
        (s.category && s.category.toLowerCase().includes(q)) ||
        (s.allowedZones && s.allowedZones.toLowerCase().includes(q)) ||
        (s.stockedAt && s.stockedAt.toLowerCase().includes(q))
      );
    });
  }

  openAddModal(): void {
    this.validationError = '';
    this.isEditMode = false;
    this.selectedSku = null;
    this.activeModalTab = 'general';
    const nextIdx = this.skus.length + 1;
    this.formModel = {
      code: `SKU-NEW-${nextIdx.toString().padStart(2, '0')}`,
      description: `New High-Velocity Product Item ${nextIdx}`,
      clientId: 'cli-01',
      clientName: 'Annapurna Frozen Foods',
      category: 'Frozen Foods',
      hsnCode: '02023000',
      gstPct: 12.0,
      baseUoM: 'CS (Case)',
      unitNetWtKg: 10.0,
      unitsPerCase: 10,
      casesPerPallet: 50,
      unitsPerPallet: 500,
      caseGrossWtKg: 10.8,
      caseDimsLxWxHCm: '40 × 30 × 20 cm',
      tempClass: 'FROZEN',
      storageMinC: -22.0,
      storageMaxC: -18.0,
      allowedZones: 'A1, FRZ-01',
      shelfLifeDays: 365,
      minRslAtReceiptPct: 75.0,
      rotationRule: 'FEFO',
      lotTracked: true,
      serialTracked: false,
      hazmatClass: 'Non-Hazmat',
      unNumber: '',
      fragile: false,
      ean13Barcode: `89012345${Math.floor(10000 + Math.random() * 90000)}`,
      rfidTagEnabled: true,
      abcClass: 'A',
      minQty: 100,
      maxQty: 2000,
      reorderQty: 400,
      unitPriceInr: 2500.0,
      stockedAt: 'WH-BHW',
      status: 'Active',
      isContainer: false,
      cartonGroup: 'STANDARD_CARTONS',
      containerType: 'CTN',
      interiorVolumeM3: 0.05,
      maxWeightCapacityKg: 25.0,
    };
    this.showModal = true;
  }


  onPrintSkuBarcode(sku: SkuItem): void {
    printSkuBarcodeLabel({
      skuCode: sku.code,
      skuDescription: sku.description,
      ean13Barcode: sku.ean13Barcode,
      category: sku.category,
      clientName: sku.clientName,
      unitWeightKg: sku.unitNetWtKg ?? sku.weightKg,
      tempClass: sku.tempClass || sku.tempRequirement,
      mrp: sku.unitPrice || sku.unitPriceInr
    });
    this.wmsService.taskConfirmationService.taskDone('SKU Barcode Printed', `Barcode label generated for ${sku.code}`);
  }

  openEditModal(sku: SkuItem): void {
    this.validationError = '';
    this.isEditMode = true;
    this.selectedSku = sku;
    this.activeModalTab = 'general';
    this.formModel = {
      code: sku.code,
      description: sku.description,
      clientId: sku.clientId,
      clientName: sku.clientName,
      category: sku.category || 'Frozen Foods',
      hsnCode: sku.hsnCode || '02023000',
      gstPct: sku.gstPct ?? 12.0,
      baseUoM: sku.baseUoM || sku.uom || 'CS (Case)',
      unitNetWtKg: sku.unitNetWtKg ?? sku.weightKg ?? 10.0,
      unitsPerCase: sku.unitsPerCase ?? sku.caseQty ?? 1,
      casesPerPallet: sku.casesPerPallet ?? 48,
      unitsPerPallet: sku.unitsPerPallet ?? sku.palletQty ?? 48,
      caseGrossWtKg: sku.caseGrossWtKg ?? sku.grossWeightKg ?? 11.0,
      caseDimsLxWxHCm: sku.caseDimsLxWxHCm || '40 × 30 × 25 cm',
      tempClass: sku.tempClass || 'FROZEN',
      storageMinC: sku.storageMinC ?? -22.0,
      storageMaxC: sku.storageMaxC ?? -18.0,
      allowedZones: sku.allowedZones || 'A1, FRZ-01',
      shelfLifeDays: sku.shelfLifeDays ?? 365,
      minRslAtReceiptPct: sku.minRslAtReceiptPct ?? 75.0,
      rotationRule: sku.rotationRule || 'FEFO',
      lotTracked: sku.lotTracked ?? true,
      serialTracked: sku.serialTracked ?? false,
      hazmatClass: sku.hazmatClass || 'Non-Hazmat',
      unNumber: sku.unNumber || '',
      fragile: sku.fragile ?? false,
      ean13Barcode: sku.ean13Barcode || '8901234567890',
      rfidTagEnabled: sku.rfidTagEnabled ?? true,
      abcClass: sku.abcClass || 'A',
      minQty: sku.minQty ?? 100,
      maxQty: sku.maxQty ?? 1500,
      reorderQty: sku.reorderQty ?? 300,
      unitPriceInr: sku.unitPriceInr ?? sku.unitPrice ?? 4500.0,
      stockedAt: sku.stockedAt || 'WH-BHW',
      status: sku.status || 'Active',
      isContainer: sku.isContainer || false,
      cartonGroup: sku.cartonGroup || 'STANDARD_CARTONS',
      containerType: sku.containerType || 'CTN',
      interiorVolumeM3: sku.interiorVolumeM3 != null ? sku.interiorVolumeM3 : 0.05,
      maxWeightCapacityKg: sku.maxWeightCapacityKg != null ? sku.maxWeightCapacityKg : 25.0,
    };
    this.showModal = true;
  }

  onClientSelect(): void {
    const found = this.clientOptions.find((c) => c.id === this.formModel.clientId);
    if (found) {
      this.formModel.clientName = found.name;
    }
  }

  onSave(): void {
    this.validationError = '';
    if (!this.formModel.code?.trim() || !this.formModel.description?.trim()) {
      this.validationError = 'Please provide SKU Code and Description.';
      return;
    }
    if (this.formModel.hsnCode && this.formModel.hsnCode.trim()) {
      if (!isValidHsnCode(this.formModel.hsnCode)) {
        this.validationError = 'Invalid HSN/SAC Code: Must be 4, 6, or 8 numeric digits (e.g. 0201, 020130, 02013000).';
        return;
      }
    }

    if (this.formModel.gstPct !== null && this.formModel.gstPct !== undefined) {
      if (!isValidGstRate(this.formModel.gstPct)) {
        this.validationError = 'Invalid GST %: Must match official statutory Indian GST rate slabs (0%, 0.25%, 3%, 5%, 12%, 18%, or 28%).';
        return;
      }
    }

    if (this.formModel.shelfLifeDays !== null && this.formModel.shelfLifeDays !== undefined) {
      if (!isValidShelfLifeDays(this.formModel.shelfLifeDays)) {
        this.validationError = 'Invalid Shelf Life Days: Must be a positive integer (>= 1 day).';
        return;
      }
    }

    if (this.formModel.unitsPerCase !== null && this.formModel.unitsPerCase !== undefined) {
      if (Number(this.formModel.unitsPerCase) <= 0) {
        this.validationError = "Reject: 'Units per Case must be greater than zero'";
        return;
      }
    }

    const minC = Number(this.formModel.storageMinC);
    const maxC = Number(this.formModel.storageMaxC);
    if (!isNaN(minC) && !isNaN(maxC) && minC > maxC) {
      this.validationError = "Reject: 'Inconsistent temperature range: Min temp cannot exceed Max temp'";
      return;
    }
    if (this.formModel.tempClass === 'FROZEN' && !isNaN(maxC) && maxC > 0) {
      this.validationError = "Reject: 'Inconsistent temperature range: FROZEN SKU cannot have Storage Max > 0°C'";
      return;
    }

    if (this.formModel.ean13Barcode && this.formModel.ean13Barcode.trim()) {
      if (!isValidEan13(this.formModel.ean13Barcode)) {
        this.validationError = "Reject: 'Invalid EAN-13 check digit'";
        return;
      }
    }

    if (this.formModel.minRslAtReceiptPct !== null && this.formModel.minRslAtReceiptPct !== undefined) {
      if (!isValidRslPercentage(this.formModel.minRslAtReceiptPct)) {
        this.validationError = 'Invalid Minimum RSL (%): Must be a percentage between 0% and 100%.';
        return;
      }
    }

    const currentTimestamp =
      new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }) +
      ', ' +
      new Date()
        .toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
        .toLowerCase();

    const currentUser = this.wmsService.currentUser?.username || 'usr-01';

    const payload: Partial<SkuItem> = {
      code: this.formModel.code.trim().toUpperCase(),
      description: this.formModel.description.trim(),
      clientId: this.formModel.clientId,
      clientName: this.formModel.clientName,
      category: this.formModel.category,
      hsnCode: this.formModel.hsnCode.trim(),
      gstPct: Number(this.formModel.gstPct),
      baseUoM: this.formModel.baseUoM,
      uom: this.formModel.baseUoM,
      unitNetWtKg: Number(this.formModel.unitNetWtKg),
      weightKg: Number(this.formModel.unitNetWtKg),
      unitsPerCase: Number(this.formModel.unitsPerCase),
      casesPerPallet: Number(this.formModel.casesPerPallet),
      unitsPerPallet: Number(this.formModel.unitsPerPallet),
      caseGrossWtKg: Number(this.formModel.caseGrossWtKg),
      grossWeightKg: Number(this.formModel.caseGrossWtKg),
      caseDimsLxWxHCm: this.formModel.caseDimsLxWxHCm.trim(),
      tempClass: this.formModel.tempClass,
      storageMinC: Number(this.formModel.storageMinC),
      storageMaxC: Number(this.formModel.storageMaxC),
      allowedZones: this.formModel.allowedZones.trim(),
      shelfLifeDays: Number(this.formModel.shelfLifeDays),
      minRslAtReceiptPct: Number(this.formModel.minRslAtReceiptPct),
      rotationRule: this.formModel.rotationRule,
      fefoEnabled: this.formModel.rotationRule === 'FEFO',
      lotTracked: this.formModel.lotTracked,
      serialTracked: this.formModel.serialTracked,
      hazmatClass: this.formModel.hazmatClass,
      unNumber: this.formModel.unNumber ? this.formModel.unNumber.trim() : null,
      fragile: this.formModel.fragile,
      ean13Barcode: this.formModel.ean13Barcode.trim(),
      rfidTagEnabled: this.formModel.rfidTagEnabled,
      abcClass: this.formModel.abcClass,
      minQty: Number(this.formModel.minQty),
      maxQty: Number(this.formModel.maxQty),
      reorderQty: Number(this.formModel.reorderQty),
      unitPriceInr: Number(this.formModel.unitPriceInr),
      unitPrice: Number(this.formModel.unitPriceInr),
      stockedAt: this.formModel.stockedAt,
      status: this.formModel.status,
      isContainer: this.formModel.isContainer,
      cartonGroup: this.formModel.cartonGroup,
      containerType: this.formModel.containerType,
      interiorVolumeM3: Number(this.formModel.interiorVolumeM3) || 0,
      maxWeightCapacityKg: Number(this.formModel.maxWeightCapacityKg) || 0,
      updatedBy: currentUser,
      updatedAt: currentTimestamp,
    };

    if (this.isEditMode && this.selectedSku) {
      this.wmsService.updateSku({
        ...this.selectedSku,
        ...payload,
      } as SkuItem);
    } else {
      this.wmsService.addSku({
        ...payload,
        id: `sku-${Date.now()}`,
        createdBy: currentUser,
        createdAt: currentTimestamp,
      } as SkuItem);
    }

    this.showModal = false;
    this.selectedSku = null;
  }

  onDelete(id: string): void {
    if (confirm('Are you sure you want to delete this SKU Master record?')) {
      this.wmsService.deleteSku(id);
    }
  }

  getTempClassBadge(tempClass?: string): string {
    switch (tempClass) {
      case 'FROZEN':
      case 'DEEP_FREEZE':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800';
      case 'CHILL':
        return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800';
      case 'DRY':
      case 'CONTROLLED_AMBIENT':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';
    }
  }

  getAbcBadge(abcClass?: string): string {
    switch (abcClass) {
      case 'A':
        return 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300';
      case 'B':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300';
      case 'C':
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  }

  getStatusSeverity(status?: string): 'success' | 'danger' | 'info' | 'warning' {
    return status === 'Active' ? 'success' : 'danger';
  }
}
