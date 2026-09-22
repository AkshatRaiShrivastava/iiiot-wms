import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SiteName, UserRole, UserProfile } from '../../core/models/wms.types';

export interface SubModuleConfig {
  id: string;
  name: string;
  icon?: string;
}

export interface ModuleConfig {
  id: number;
  name: string;
  icon: string;
  submodules?: SubModuleConfig[];
}

export interface CategoryConfig {
  name: string;
  modules: ModuleConfig[];
}

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent implements OnInit {
  currentSite: SiteName = 'CFS Bhiwandi';
  currentUserRole: UserRole = 'Warehouse Manager';
  currentUser: UserProfile | null = null;
  activeModuleId = 1;
  activeRbacTab: 'directory' | 'groups' | 'matrix' | 'skills' = 'directory';
  activeQcTab: 'inbound-qc' | 'quarantine' | 'disposition' | 'audit-logs' = 'inbound-qc';

  // Search & Collapsible State
  searchQuery = '';
  isSidebarCollapsed = false;
  collapsedCategories: { [catName: string]: boolean } = {};
  collapsedModules: { [modId: number]: boolean } = {};

  sites: SiteName[] = ['CFS Bhiwandi', 'Noida Sec-15'];
  availableRoles: UserRole[] = [
    'Administrator',
    'Corporate',
    'Warehouse Manager',
    'Warehouse Supervisor',
    'Receptionist',
    'Pick Operator',
    'Safety Officer',
    'Driver',
  ];

  categories: CategoryConfig[] = [
    {
      name: 'Operations Command',
      modules: [
        { id: 1, name: 'Control Tower Dashboard', icon: 'truck' },
        { id: 2, name: 'Dock Appointments & Calendar', icon: 'calendar' },
        { id: 3, name: 'Inbound GRN & Receiving', icon: 'boxes' },
        { id: 25, name: 'Purchase Orders & PO Creation', icon: 'file-text' },
        { id: 27, name: 'Advance Shipping Notice (ASN)', icon: 'truck' },
        { id: 4, name: 'Receiving & Putaway', icon: 'boxes' },
        { id: 5, name: 'Storage Units (FUA)', icon: 'layers' },
        { id: 6, name: 'Dispatch Gate & Yard Ops', icon: 'truck' },
        { id: 7, name: 'Inventory & Bin Lookup', icon: 'search' },
      ],
    },
    {
      name: 'Quality & Compliance (QC)',
      modules: [
        {
          id: 26,
          name: 'Quality Control & Inspection Hub',
          icon: 'shield',
          submodules: [
            { id: 'inbound-qc', name: 'Inbound QC Inspection Queue', icon: 'boxes' },
            { id: 'quarantine', name: 'Quarantine & Isolation Zone', icon: 'alert-triangle' },
            { id: 'disposition', name: 'Scrap & RTV Disposition', icon: 'trash-2' },
            { id: 'audit-logs', name: 'QC Audit Logs & COA Records', icon: 'file-text' },
          ],
        },
      ],
    },
    {
      name: 'Fulfillment & Warehouse Ops',
      modules: [
        { id: 8, name: 'Order Pipeline & Waves', icon: 'layers' },
        { id: 9, name: 'Picking & Pack Verify', icon: 'boxes' },
        { id: 10, name: 'Cycle Counting & Audits', icon: 'search' },
        { id: 11, name: 'IoT Telemetry Network', icon: 'cpu' },
        { id: 28, name: 'Warehouse Heatmap Analytics', icon: 'layers' },
        { id: 12, name: 'Video Analytics & ANPR', icon: 'video' },
        { id: 13, name: 'AI Predictive Insights', icon: 'cpu' },
        { id: 14, name: 'Alerts & Escalations', icon: 'alert-triangle' },
      ],
    },
    {
      name: 'Master Data & Admin',
      modules: [
        { id: 15, name: 'Client Companies', icon: 'building-2' },
        { id: 16, name: 'Products / SKU Master', icon: 'boxes' },
        { id: 17, name: 'Locations Hierarchy', icon: 'map-pin' },
        { id: 18, name: 'Carriers & Drivers', icon: 'truck' },
        { id: 19, name: 'System Reports & Export', icon: 'file-text' },
        {
          id: 20,
          name: 'Users, Groups & Role Master (RBAC)',
          icon: 'users',
          submodules: [
            { id: 'directory', name: 'User Management', icon: 'users' },
            { id: 'groups', name: 'User Groups & Group-RBAC', icon: 'shield' },
            { id: 'matrix', name: 'Role & Module Matrix', icon: 'lock' },
            { id: 'skills', name: 'Operator Skills & Certs', icon: 'award' },
          ],
        },
        { id: 21, name: 'System Configuration', icon: 'sliders' },
        { id: 22, name: 'Integration Hub & APIs', icon: 'network' },
        { id: 23, name: 'Master Setup Engine', icon: 'settings' },
        { id: 24, name: 'Warehouse Control Board', icon: 'cpu' },
        { id: 29, name: 'Superuser & Parent Companies', icon: 'shield' },
      ],
    },
  ];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.currentSite$.subscribe((site) => (this.currentSite = site));
    this.wmsService.currentUser$.subscribe((user) => {
      this.currentUser = user;
      this.currentUserRole = user.role;
      if (this.isModuleRestricted(this.activeModuleId)) {
        const firstAccessible = this.getFirstAccessibleModuleId();
        if (firstAccessible) {
          this.wmsService.setActiveModuleId(firstAccessible);
        }
      }
    });
    this.wmsService.activeModuleId$.subscribe((id) => (this.activeModuleId = id));
    this.wmsService.rbacActiveTab$.subscribe((tab) => (this.activeRbacTab = tab));
    this.wmsService.qcActiveTab$.subscribe((tab) => (this.activeQcTab = tab));
  }

  getFirstAccessibleModuleId(): number {
    for (const cat of this.categories) {
      for (const mod of cat.modules) {
        if (!this.isModuleRestricted(mod.id)) {
          return mod.id;
        }
      }
    }
    return 1;
  }

  // --- Searchable Menu Logic ---
  get filteredCategories(): CategoryConfig[] {
    const q = this.searchQuery.toLowerCase().trim();
    return this.categories
      .map((cat) => {
        const accessibleModules = cat.modules.filter((mod) => {
          // Hide module completely if restricted for the current user's role / group
          if (this.isModuleRestricted(mod.id)) {
            return false;
          }
          if (!q) return true;
          const nameMatch = mod.name.toLowerCase().includes(q);
          const subMatch = mod.submodules?.some((sub) => sub.name.toLowerCase().includes(q));
          return nameMatch || subMatch;
        });
        return {
          ...cat,
          modules: accessibleModules,
        };
      })
      .filter((cat) => cat.modules.length > 0);
  }

  clearSearch(): void {
    this.searchQuery = '';
  }

  // --- Collapsible Menu Logic ---
  toggleSidebarCollapse(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  toggleCategoryCollapse(catName: string, event?: Event): void {
    if (event) event.stopPropagation();
    this.collapsedCategories[catName] = !this.collapsedCategories[catName];
  }

  isCategoryCollapsed(catName: string): boolean {
    if (this.searchQuery.trim()) return false;
    return !!this.collapsedCategories[catName];
  }

  toggleModuleCollapse(modId: number, event?: Event): void {
    if (event) event.stopPropagation();
    this.collapsedModules[modId] = !this.collapsedModules[modId];
  }

  isModuleCollapsed(modId: number): boolean {
    if (this.searchQuery.trim()) return false;
    return !!this.collapsedModules[modId];
  }

  // --- Navigation & Role Permissions ---
  onSiteChange(site: SiteName): void {
    this.wmsService.setCurrentSite(site);
  }

  onRoleChange(role: UserRole): void {
    this.wmsService.setCurrentRole(role);
  }

  onLogoClick(): void {
    this.onSelectModule(1);
  }

  get isEnterpriseSetupCompleted(): boolean {
    return this.wmsService.isEnterpriseSetupCompleted;
  }

  get currentSetupStage(): number {
    return this.wmsService.currentSetupStage;
  }

  resetToDayZero(): void {
    this.wmsService.resetToDayZeroOnboarding();
  }

  loadDemoData(): void {
    this.wmsService.loadDemoEnterpriseData();
  }

  onSelectModule(id: number): void {
    if (!this.wmsService.isEnterpriseSetupCompleted) {
      if (id !== 29 && (id !== 23 || !this.wmsService.isStep2Complete) && (id !== 20 || !this.wmsService.isStep2Complete)) {
        alert(`🔒 Step ${this.wmsService.currentSetupStage} in Progress: Please complete the Enterprise Governance & Master Setup pipeline (Module #29) before accessing operational modules.`);
        return;
      }
    }

    const perm = this.wmsService.getModulePermission(id, this.currentUserRole);
    if (perm.access === 'none') {
      alert(`🔒 Access Restricted: Module #${id} is locked for your role [${this.currentUserRole}].`);
      return;
    }
    this.wmsService.setActiveModuleId(id);
  }

  onSelectSubmodule(moduleId: number, tabId: string, event?: Event): void {
    if (event) event.stopPropagation();
    this.onSelectModule(moduleId);
    if (moduleId === 20 && (tabId === 'directory' || tabId === 'groups' || tabId === 'matrix' || tabId === 'skills')) {
      this.wmsService.setRbacActiveTab(tabId);
    } else if (moduleId === 26 && (tabId === 'inbound-qc' || tabId === 'quarantine' || tabId === 'disposition' || tabId === 'audit-logs')) {
      this.wmsService.setQcActiveTab(tabId);
    }
  }

  isModuleRestricted(moduleId: number): boolean {
    // If enterprise setup pipeline is in progress:
    if (!this.wmsService.isEnterpriseSetupCompleted) {
      if (moduleId === 29) return false;
      if (moduleId === 23 && this.wmsService.isStep2Complete) return false;
      if (moduleId === 20 && this.wmsService.isStep2Complete) return false;
      return true;
    }

    const perm = this.wmsService.getModulePermission(moduleId, this.currentUserRole);
    return perm.access === 'none';
  }

  getModuleAccessIcon(moduleId: number): string {
    if (!this.wmsService.isEnterpriseSetupCompleted && this.isModuleRestricted(moduleId)) {
      return '🔒';
    }
    const perm = this.wmsService.getModulePermission(moduleId, this.currentUserRole);
    if (perm.access === 'none') return '🔒';
    if (perm.access === 'read') return '👁️';
    if (perm.access === 'execute') return '⚡';
    return '';
  }

  onLogout(): void {
    this.wmsService.logout();
  }
}
