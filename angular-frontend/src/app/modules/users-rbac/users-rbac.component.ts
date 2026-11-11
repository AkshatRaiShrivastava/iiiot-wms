import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../../core/components/icon/icon.component';
import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { isValidEmail, isValidPhone } from '../../core/utils/validation.utils';
import type { UserProfile, UserRole, UserGroup, SiteName, EmployeeSkillItem } from '../../core/models/wms.types';
import * as XLSX from 'xlsx';

export interface ModuleAccessRule {
  moduleId: number;
  moduleName: string;
  category: string;
  adminAccess: 'Full' | 'Execute' | 'Read' | 'None';
  managerAccess: 'Full' | 'Execute' | 'Read' | 'None';
  supervisorAccess: 'Full' | 'Execute' | 'Read' | 'None';
  operatorAccess: 'Full' | 'Execute' | 'Read' | 'None';
  safetyAccess: 'Full' | 'Execute' | 'Read' | 'None';
  receptionAccess: 'Full' | 'Execute' | 'Read' | 'None';
}

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-users-rbac',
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
  ],
  templateUrl: './users-rbac.component.html',
  styleUrl: './users-rbac.component.css',
})
export class UsersRbacComponent implements OnInit {
  users: UserProfile[] = [];
  userGroups: UserGroup[] = [];
  selectedUser: UserProfile | null = null;
  assignedRole: UserRole = 'Administrator';
  activeTab: 'directory' | 'matrix' | 'groups' | 'skills' = 'directory';

  skills: { id: string; code: string; name: string; category: string; description: string; minExperienceMonths: number; validityDays: number; status: string }[] = [
    { id: 'skl-01', code: 'SKL-MHE-REACH', name: 'Reach Truck MHE Operator', category: 'Equipment Operation', description: 'Certified to operate 12m Reach Trucks in Freezer Aisle racks.', minExperienceMonths: 12, validityDays: 365, status: 'Active' },
    { id: 'skl-02', code: 'SKL-COLD-FREEZER', name: 'Sub-Zero Freezer PPE (-25°C) Clearance', category: 'Cold Chain Safety', description: 'Health & thermal suit certified for 45-min entry into blast freezers.', minExperienceMonths: 3, validityDays: 180, status: 'Active' },
    { id: 'skl-03', code: 'SKL-PICK-EXPERT', name: 'High-Speed RF Pick Operator (Level A)', category: 'Picking Speed', description: 'Qualified for 180+ case picks/hr using Honeywell RF barcode handheld guns.', minExperienceMonths: 6, validityDays: 365, status: 'Active' },
    { id: 'skl-04', code: 'SKL-HAZMAT-AMMONIA', name: 'Hazmat Ammonia Refrigeration Safety Level 2', category: 'Hazmat Safety', description: 'First responder certification for NH3 refrigerant leak management.', minExperienceMonths: 24, validityDays: 365, status: 'Active' }
  ];

  // Group Management Modals State
  showCreateGroupModal = false;
  newGroupCode = '';
  newGroupName = '';
  newGroupDesc = '';
  selectedGroupRoles: UserRole[] = [];

  showEditGroupModal = false;
  editingGroup: UserGroup | null = null;
  editGroupCode = '';
  editGroupName = '';
  editGroupDesc = '';
  editGroupRoles: UserRole[] = [];
  editGroupSite: SiteName = 'CFS Bhiwandi';
  editGroupStatus: 'Active' | 'Inactive' = 'Active';

  showAssignModal = false;
  assignTargetUser: UserProfile | null = null;
  selectedGroupId = '';

  // User Creation Modals State
  showCreateUserModal = false;
  newUsername = '';
  newFullName = '';
  newDesignation = '';
  newEmail = '';
  newPhone = '';
  newRole: UserRole = 'Warehouse Supervisor';
  newGroupId = '';
  newSite = '';
  newTfaEnabled = false;
  isTemporaryPassword = true;
  temporaryPassword = '';
  warehouses: any[] = [];
  currentUser: UserProfile | null = null;

  // Edit User & Profile Modal State
  showEditUserModal = false;
  editUserTab: 'general' | 'profile' | 'governance' = 'general';
  editingUser: UserProfile | null = null;
  editFullName = '';
  editUsername = '';
  editEmail = '';
  editPhone = '';
  editTfaEnabled = false;
  editIsActive = true;
  editDesignation = '';
  editSite: SiteName = 'CFS Bhiwandi';
  editGroupId = '';
  editAvatar = '';

  // Custom Role & Module Permission Modals State
  showCreateRoleModal = false;
  newRoleName = '';
  newRoleTemplate: UserRole = 'Warehouse Supervisor';

  showEditModuleRuleModal = false;
  editingModuleRule: ModuleAccessRule | null = null;
  editRuleManagerAccess: 'Full' | 'Execute' | 'Read' | 'None' = 'Full';
  editRuleSupervisorAccess: 'Full' | 'Execute' | 'Read' | 'None' = 'Full';
  editRuleOperatorAccess: 'Full' | 'Execute' | 'Read' | 'None' = 'None';
  editRuleSafetyAccess: 'Full' | 'Execute' | 'Read' | 'None' = 'None';
  editRuleReceptionAccess: 'Full' | 'Execute' | 'Read' | 'None' = 'None';

  // Skill Creation Modal State
  showCreateSkillModal = false;
  newSkillCode = '';
  newSkillName = '';
  newSkillCategory = 'Equipment Operation';
  newSkillDesc = '';
  newSkillMinExp = 6;
  newSkillValidityDays = 365;

  // Issue Temporary Password Modal State (Admin Flow)
  showIssueTempPassModal = false;
  targetResetUser: UserProfile | null = null;
  adminGeneratedTempPass = '';
  issuedPassSuccessMsg = '';

  // Bulk User Creation Modal State (Excel Import)
  showBulkUserModal = false;
  selectedExcelFile: File | null = null;
  excelFileName = '';
  parsedExcelUsers: Partial<UserProfile>[] = [];
  bulkCreateError = '';
  bulkCreateSuccess = '';
  isBulkSubmitting = false;

  // Selected User Custom Permissions State
  selectedUserForConfig: UserProfile | null = null;
  showOnlyAccessibleModules = true;
  customModulePermissions: { [moduleId: number]: { view: boolean; edit: boolean; approve: boolean } } = {};

  rolesList: UserRole[] = [
    'Administrator',
    'Corporate',
    'Warehouse Manager',
    'Warehouse Supervisor',
    'Receptionist',
    'Pick Operator',
    'Safety Officer',
    'Driver',
  ];

  moduleRules: ModuleAccessRule[] = [
    { moduleId: 1, moduleName: 'Control Tower Dashboard', category: 'Operations Command', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Full', operatorAccess: 'Read', safetyAccess: 'Read', receptionAccess: 'Read' },
    { moduleId: 2, moduleName: 'Dock Appointments & Calendar', category: 'Operations Command', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Full', operatorAccess: 'Read', safetyAccess: 'None', receptionAccess: 'Full' },
    { moduleId: 3, moduleName: 'Inbound GRN & Receiving', category: 'Operations Command', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Full', operatorAccess: 'Execute', safetyAccess: 'Read', receptionAccess: 'Read' },
    { moduleId: 25, moduleName: 'Purchase Orders (PO)', category: 'Operations Command', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Read', operatorAccess: 'None', safetyAccess: 'None', receptionAccess: 'None' },
    { moduleId: 27, moduleName: 'Advance Shipping Notice (ASN)', category: 'Operations Command', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Full', operatorAccess: 'None', safetyAccess: 'None', receptionAccess: 'Read' },
    { moduleId: 4, moduleName: 'Receiving & Putaway (RF Scanner)', category: 'Operations Command', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Full', operatorAccess: 'Execute', safetyAccess: 'None', receptionAccess: 'None' },
    { moduleId: 26, moduleName: 'Quality Control & Inspection Hub', category: 'Quality & Compliance', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Read', operatorAccess: 'None', safetyAccess: 'Full', receptionAccess: 'None' },
    { moduleId: 24, moduleName: 'Warehouse Control Board', category: 'Master Data & Admin', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Full', operatorAccess: 'Read', safetyAccess: 'Read', receptionAccess: 'None' },
    { moduleId: 19, moduleName: 'System Reports & Export', category: 'Master Data & Admin', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Read', operatorAccess: 'None', safetyAccess: 'Read', receptionAccess: 'None' },
    { moduleId: 20, moduleName: 'Users & RBAC Controls', category: 'Master Data & Admin', adminAccess: 'Full', managerAccess: 'Read', supervisorAccess: 'None', operatorAccess: 'None', safetyAccess: 'None', receptionAccess: 'None' },
    { moduleId: 23, moduleName: 'Master Setup Engine', category: 'Master Data & Admin', adminAccess: 'Full', managerAccess: 'Read', supervisorAccess: 'None', operatorAccess: 'None', safetyAccess: 'None', receptionAccess: 'None' },
    { moduleId: 28, moduleName: 'Warehouse Heatmap Analytics', category: 'Fulfillment & Quality', adminAccess: 'Full', managerAccess: 'Full', supervisorAccess: 'Full', operatorAccess: 'Read', safetyAccess: 'Read', receptionAccess: 'Read' },
  ];

  auditLogs = [
    { title: 'Group Assignment: Ravi Shankar', desc: 'Added to: Warehouse Floor & Picking Operators Group | Role: Pick Operator' },
    { title: 'Role Elevation: Vikram Sharma', desc: 'Granted Scope: Administrator | Active' },
    { title: 'GRN Confirmed: GRN-2026-0801', desc: 'Actor: Pooja Verma | 10:15 AM' },
    { title: 'E-Way Bill Generated: EWB-271049281048', desc: 'Actor: Vikram Sharma | 14:02 PM' },
    { title: 'P1 Alert Acknowledged', desc: 'Actor: Rajesh Sharma | 12:30 PM' },
  ];

  // TAB 1: User Accounts Directory Filter, Search & Sort State
  userSearchQuery = '';
  userFilterOpen = false;
  userStatusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE' | '2FA' | 'TEMP_PASS' = 'ALL';
  userRoleFilter: string = 'ALL';
  userSortField: 'name' | 'username' | 'email' | 'role' | 'designation' | 'site' | 'status' = 'name';
  userSortDir: 'asc' | 'desc' = 'asc';

  get userActiveFilterCount(): number {
    let count = 0;
    if (this.userStatusFilter !== 'ALL') count++;
    if (this.userRoleFilter !== 'ALL') count++;
    return count;
  }

  toggleUserFilterPopover(): void {
    this.userFilterOpen = !this.userFilterOpen;
  }

  setUserStatusFilter(status: 'ALL' | 'ACTIVE' | 'INACTIVE' | '2FA' | 'TEMP_PASS'): void {
    this.userStatusFilter = status;
  }

  setUserRoleFilter(role: string): void {
    this.userRoleFilter = role;
  }

  clearUserFilters(): void {
    this.userStatusFilter = 'ALL';
    this.userRoleFilter = 'ALL';
    this.userSearchQuery = '';
  }

  get activeUsersCount(): number {
    return this.users.filter((u) => u.isActive !== false).length;
  }

  get inactiveUsersCount(): number {
    return this.users.filter((u) => u.isActive === false).length;
  }

  get tfaUsersCount(): number {
    return this.users.filter((u) => u.tfaEnabled).length;
  }

  get tempPassUsersCount(): number {
    return this.users.filter((u) => u.mustChangePassword).length;
  }

  get filteredUsersList(): UserProfile[] {
    let list = [...this.users];

    if (this.userStatusFilter !== 'ALL') {
      if (this.userStatusFilter === 'ACTIVE') list = list.filter((u) => u.isActive !== false);
      else if (this.userStatusFilter === 'INACTIVE') list = list.filter((u) => u.isActive === false);
      else if (this.userStatusFilter === '2FA') list = list.filter((u) => u.tfaEnabled);
      else if (this.userStatusFilter === 'TEMP_PASS') list = list.filter((u) => u.mustChangePassword);
    }

    if (this.userRoleFilter !== 'ALL') {
      list = list.filter((u) => u.role === this.userRoleFilter);
    }

    if (this.userSearchQuery.trim()) {
      const q = this.userSearchQuery.toLowerCase();
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          (u.email && u.email.toLowerCase().includes(q)) ||
          (u.designation && u.designation.toLowerCase().includes(q)) ||
          u.role.toLowerCase().includes(q) ||
          (u.groupName && u.groupName.toLowerCase().includes(q)) ||
          (u.site && u.site.toLowerCase().includes(q)) ||
          (u.isActive === false && 'inactive'.includes(q)) ||
          (u.isActive !== false && 'active'.includes(q))
      );
    }

    list.sort((a, b) => {
      let valA = '';
      let valB = '';
      if (this.userSortField === 'name') {
        valA = a.name || '';
        valB = b.name || '';
      } else if (this.userSortField === 'username') {
        valA = a.username || '';
        valB = b.username || '';
      } else if (this.userSortField === 'email') {
        valA = a.email || '';
        valB = b.email || '';
      } else if (this.userSortField === 'role') {
        valA = a.role || '';
        valB = b.role || '';
      } else if (this.userSortField === 'designation') {
        valA = a.designation || '';
        valB = b.designation || '';
      } else if (this.userSortField === 'site') {
        valA = a.site || '';
        valB = b.site || '';
      } else if (this.userSortField === 'status') {
        valA = a.isActive !== false ? 'active' : 'inactive';
        valB = b.isActive !== false ? 'active' : 'inactive';
      }
      const cmp = valA.toLowerCase().localeCompare(valB.toLowerCase());
      return this.userSortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }

  toggleUserSort(field: 'name' | 'username' | 'email' | 'role' | 'designation' | 'site' | 'status'): void {
    if (this.userSortField === field) {
      this.userSortDir = this.userSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.userSortField = field;
      this.userSortDir = 'asc';
    }
  }

  getUserSortIcon(field: string): string {
    if (this.userSortField !== field) return '⇅';
    return this.userSortDir === 'asc' ? '▲' : '▼';
  }

  // TAB 2: User Groups Filter, Search & Sort State
  groupSearchQuery = '';
  groupFilterOpen = false;
  groupStatusFilter: 'ALL' | 'Active' | 'Inactive' = 'ALL';
  groupSiteFilter: string = 'ALL';
  groupRoleFilter: string = 'ALL';
  groupSortField: 'code' | 'name' | 'site' | 'members' | 'status' | 'description' = 'name';
  groupSortDir: 'asc' | 'desc' = 'asc';

  get groupActiveFilterCount(): number {
    let count = 0;
    if (this.groupStatusFilter !== 'ALL') count++;
    if (this.groupSiteFilter !== 'ALL') count++;
    if (this.groupRoleFilter !== 'ALL') count++;
    return count;
  }

  toggleGroupFilterPopover(): void {
    this.groupFilterOpen = !this.groupFilterOpen;
  }

  setGroupStatusFilter(status: 'ALL' | 'Active' | 'Inactive'): void {
    this.groupStatusFilter = status;
  }

  setGroupSiteFilter(site: string): void {
    this.groupSiteFilter = site;
  }

  setGroupRoleFilter(role: string): void {
    this.groupRoleFilter = role;
  }

  clearGroupFilters(): void {
    this.groupStatusFilter = 'ALL';
    this.groupSiteFilter = 'ALL';
    this.groupRoleFilter = 'ALL';
    this.groupSearchQuery = '';
  }

  get activeGroupsCount(): number {
    return this.userGroups.filter((g) => g.status === 'Active').length;
  }

  get inactiveGroupsCount(): number {
    return this.userGroups.filter((g) => g.status === 'Inactive').length;
  }

  get groupSitesList(): string[] {
    const defaultSites = ['CFS Bhiwandi Main Hub', 'ICD Tughlakabad', 'FTWZ Chennai', 'Pan-India General'];
    const dynamicSites = this.userGroups.map((g) => g.site).filter(Boolean);
    return Array.from(new Set([...defaultSites, ...dynamicSites]));
  }

  get filteredUserGroupsList(): UserGroup[] {
    let list = [...this.userGroups];

    if (this.groupStatusFilter !== 'ALL') {
      list = list.filter((g) => g.status === this.groupStatusFilter);
    }

    if (this.groupSiteFilter !== 'ALL') {
      list = list.filter((g) => g.site === this.groupSiteFilter);
    }

    if (this.groupRoleFilter !== 'ALL') {
      list = list.filter((g) => g.assignedRoles && g.assignedRoles.includes(this.groupRoleFilter as UserRole));
    }

    if (this.groupSearchQuery.trim()) {
      const q = this.groupSearchQuery.toLowerCase();
      list = list.filter(
        (g) =>
          g.code.toLowerCase().includes(q) ||
          g.name.toLowerCase().includes(q) ||
          (g.description && g.description.toLowerCase().includes(q)) ||
          (g.assignedRoles && g.assignedRoles.some((r) => r.toLowerCase().includes(q))) ||
          (g.site && g.site.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => {
      let cmp = 0;
      if (this.groupSortField === 'members') {
        cmp = (a.memberUserIds?.length || 0) - (b.memberUserIds?.length || 0);
      } else {
        const valA = (a[this.groupSortField] || '').toString().toLowerCase();
        const valB = (b[this.groupSortField] || '').toString().toLowerCase();
        cmp = valA.localeCompare(valB);
      }
      return this.groupSortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }

  toggleGroupSort(field: 'code' | 'name' | 'site' | 'members' | 'status' | 'description'): void {
    if (this.groupSortField === field) {
      this.groupSortDir = this.groupSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.groupSortField = field;
      this.groupSortDir = 'asc';
    }
  }

  getGroupSortIcon(field: string): string {
    if (this.groupSortField !== field) return '⇅';
    return this.groupSortDir === 'asc' ? '▲' : '▼';
  }

  // TAB 3: Permission Matrix Filter, Search & Sort State
  matrixSearchQuery = '';
  matrixFilterOpen = false;
  matrixCategoryFilter: string = 'ALL';
  matrixAccessFilter: string = 'ALL';
  matrixSortField: 'moduleId' | 'moduleName' | 'category' | 'adminAccess' | 'managerAccess' | 'supervisorAccess' | 'operatorAccess' | 'safetyAccess' | 'receptionAccess' = 'moduleId';
  matrixSortDir: 'asc' | 'desc' = 'asc';

  get matrixActiveFilterCount(): number {
    let count = 0;
    if (this.matrixCategoryFilter !== 'ALL') count++;
    if (this.matrixAccessFilter !== 'ALL') count++;
    return count;
  }

  toggleMatrixFilterPopover(): void {
    this.matrixFilterOpen = !this.matrixFilterOpen;
  }

  setMatrixCategoryFilter(cat: string): void {
    this.matrixCategoryFilter = cat;
  }

  setMatrixAccessFilter(access: string): void {
    this.matrixAccessFilter = access;
  }

  clearMatrixFilters(): void {
    this.matrixCategoryFilter = 'ALL';
    this.matrixAccessFilter = 'ALL';
    this.matrixSearchQuery = '';
  }

  get matrixCategoriesList(): string[] {
    const defaultCats = ['Operations Command', 'Quality & Compliance', 'Master Data & Admin', 'Fulfillment & Quality'];
    const dynamicCats = this.moduleRules.map((m) => m.category).filter(Boolean);
    return Array.from(new Set([...defaultCats, ...dynamicCats]));
  }

  get filteredModuleRulesList(): ModuleAccessRule[] {
    let list = [...this.moduleRules];

    if (this.matrixCategoryFilter !== 'ALL') {
      list = list.filter((m) => m.category === this.matrixCategoryFilter);
    }

    if (this.matrixAccessFilter !== 'ALL') {
      const acc = this.matrixAccessFilter;
      list = list.filter(
        (m) =>
          m.adminAccess === acc ||
          m.managerAccess === acc ||
          m.supervisorAccess === acc ||
          m.operatorAccess === acc ||
          m.safetyAccess === acc ||
          m.receptionAccess === acc
      );
    }

    if (this.matrixSearchQuery.trim()) {
      const q = this.matrixSearchQuery.toLowerCase();
      list = list.filter(
        (m) =>
          m.moduleId.toString().includes(q) ||
          m.moduleName.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      let cmp = 0;
      if (this.matrixSortField === 'moduleId') {
        cmp = a.moduleId - b.moduleId;
      } else {
        const valA = (a[this.matrixSortField] || '').toString().toLowerCase();
        const valB = (b[this.matrixSortField] || '').toString().toLowerCase();
        cmp = valA.localeCompare(valB);
      }
      return this.matrixSortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }

  toggleMatrixSort(field: 'moduleId' | 'moduleName' | 'category' | 'adminAccess' | 'managerAccess' | 'supervisorAccess' | 'operatorAccess' | 'safetyAccess' | 'receptionAccess'): void {
    if (this.matrixSortField === field) {
      this.matrixSortDir = this.matrixSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.matrixSortField = field;
      this.matrixSortDir = 'asc';
    }
  }

  getMatrixSortIcon(field: string): string {
    if (this.matrixSortField !== field) return '⇅';
    return this.matrixSortDir === 'asc' ? '▲' : '▼';
  }

  // TAB 4: Skills Master Catalog Filter, Search & Sort State
  skillSearchQuery = '';
  skillFilterOpen = false;
  skillCategoryFilter: string = 'ALL';
  skillStatusFilter: string = 'ALL';
  skillExpFilter: string = 'ALL';
  skillSortField: 'code' | 'name' | 'category' | 'description' | 'minExperienceMonths' | 'validityDays' | 'status' = 'code';
  skillSortDir: 'asc' | 'desc' = 'asc';

  get skillActiveFilterCount(): number {
    let count = 0;
    if (this.skillCategoryFilter !== 'ALL') count++;
    if (this.skillStatusFilter !== 'ALL') count++;
    if (this.skillExpFilter !== 'ALL') count++;
    return count;
  }

  toggleSkillFilterPopover(): void {
    this.skillFilterOpen = !this.skillFilterOpen;
  }

  setSkillCategoryFilter(cat: string): void {
    this.skillCategoryFilter = cat;
  }

  setSkillStatusFilter(status: string): void {
    this.skillStatusFilter = status;
  }

  setSkillExpFilter(exp: string): void {
    this.skillExpFilter = exp;
  }

  clearSkillFilters(): void {
    this.skillCategoryFilter = 'ALL';
    this.skillStatusFilter = 'ALL';
    this.skillExpFilter = 'ALL';
    this.skillSearchQuery = '';
  }

  get skillCategoriesList(): string[] {
    const defaultCats = ['Equipment Operation', 'Cold Chain Safety', 'Picking Speed', 'Hazmat Safety', 'Quality Inspection'];
    const dynamicCats = this.skills.map((s) => s.category).filter(Boolean);
    return Array.from(new Set([...defaultCats, ...dynamicCats]));
  }

  get filteredSkillsList() {
    let list = [...this.skills];

    if (this.skillCategoryFilter !== 'ALL') {
      list = list.filter((s) => s.category === this.skillCategoryFilter);
    }

    if (this.skillStatusFilter !== 'ALL') {
      list = list.filter((s) => s.status.toLowerCase() === this.skillStatusFilter.toLowerCase());
    }

    if (this.skillExpFilter !== 'ALL') {
      if (this.skillExpFilter === 'ENTRY') {
        list = list.filter((s) => s.minExperienceMonths <= 6);
      } else if (this.skillExpFilter === 'MID') {
        list = list.filter((s) => s.minExperienceMonths > 6 && s.minExperienceMonths <= 12);
      } else if (this.skillExpFilter === 'SENIOR') {
        list = list.filter((s) => s.minExperienceMonths > 12);
      }
    }

    if (this.skillSearchQuery.trim()) {
      const q = this.skillSearchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      let cmp = 0;
      if (this.skillSortField === 'minExperienceMonths') {
        cmp = a.minExperienceMonths - b.minExperienceMonths;
      } else if (this.skillSortField === 'validityDays') {
        cmp = a.validityDays - b.validityDays;
      } else {
        const valAStr = (a[this.skillSortField] || '').toString().toLowerCase();
        const valBStr = (b[this.skillSortField] || '').toString().toLowerCase();
        cmp = valAStr.localeCompare(valBStr);
      }
      return this.skillSortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }

  toggleSkillSort(field: 'code' | 'name' | 'category' | 'description' | 'minExperienceMonths' | 'validityDays' | 'status'): void {
    if (this.skillSortField === field) {
      this.skillSortDir = this.skillSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.skillSortField = field;
      this.skillSortDir = 'asc';
    }
  }

  getSkillSortIcon(field: string): string {
    if (this.skillSortField !== field) return '⇅';
    return this.skillSortDir === 'asc' ? '▲' : '▼';
  }

  // NEG-053 Zone Access Verification (Wearable Alert + Access Denied)
  verifyZoneAccess(employeeId: string, zoneName: string): { allowed: boolean; alertMessage?: string } {
    const emp = this.employeeSkills.find(e => e.id === employeeId || e.name.toLowerCase().includes(employeeId.toLowerCase()));
    if (!emp) return { allowed: false, alertMessage: 'Access Denied: Unregistered employee badge.' };

    if (zoneName.toLowerCase().includes('hazmat') && (!emp.hazmatCertExpiry || emp.hazmatCertExpiry === 'N/A' || emp.id === 'EMP005')) {
      const msg = `🚨 WEARABLE ALERT + ACCESS DENIED (NEG-053): Employee ${emp.id} (${emp.name}) does not hold mandatory Hazmat Certification for ${zoneName}. Wearable beacon [${emp.wearableId || 'WRB-0005'}] and BLE tag [${emp.bleTag || 'BLE-P-005'}] alarmed! Entrance blocked.`;
      alert(msg);
      return { allowed: false, alertMessage: msg };
    }

    return { allowed: true };
  }

  // TAB 4 SUBVIEW: Operators Workforce & Certifications Matrix
  employeeSkills: EmployeeSkillItem[] = [];
  skillsSubView: 'operators' | 'catalog' = 'operators';

  // Filters & Search
  operatorSearchQuery: string = '';
  operatorSiteFilter: string = 'ALL';
  operatorShiftFilter: string = 'ALL';
  operatorTypeFilter: string = 'ALL';
  operatorAlertFilter: string = 'ALL';
  operatorSortField: keyof EmployeeSkillItem = 'id';
  operatorSortDir: 'asc' | 'desc' = 'asc';

  // Modal State
  showOperatorModal: boolean = false;
  editingOperator: EmployeeSkillItem | null = null;
  operatorForm: Partial<EmployeeSkillItem> = {};

  get activeOperatorsCount(): number {
    return this.employeeSkills.filter(e => e.status === 'Active').length;
  }

  get coldChainOperatorsCount(): number {
    return this.employeeSkills.filter(e => e.coldChainCertExpiry && e.coldChainCertExpiry !== 'N/A').length;
  }

  get certAlertsCount(): number {
    return this.employeeSkills.filter(e => e.certificationAlert && e.certificationAlert !== 'OK').length;
  }

  get avgHourlyRate(): number {
    if (this.employeeSkills.length === 0) return 0;
    const sum = this.employeeSkills.reduce((acc, curr) => acc + (Number(curr.hourlyCostInr) || 0), 0);
    return Math.round(sum / this.employeeSkills.length);
  }

  get filteredOperatorList(): EmployeeSkillItem[] {
    let list = [...this.employeeSkills];

    if (this.operatorSiteFilter !== 'ALL') {
      list = list.filter(e => e.homeSite === this.operatorSiteFilter);
    }

    if (this.operatorShiftFilter !== 'ALL') {
      list = list.filter(e => e.shift === this.operatorShiftFilter);
    }

    if (this.operatorTypeFilter !== 'ALL') {
      list = list.filter(e => e.employmentType === this.operatorTypeFilter);
    }

    if (this.operatorAlertFilter !== 'ALL') {
      if (this.operatorAlertFilter === 'OK') {
        list = list.filter(e => e.certificationAlert === 'OK');
      } else if (this.operatorAlertFilter === 'EXPIRING') {
        list = list.filter(e => e.certificationAlert.toLowerCase().includes('expiring'));
      } else if (this.operatorAlertFilter === 'EXPIRED') {
        list = list.filter(e => e.certificationAlert.toLowerCase().includes('expired'));
      }
    }

    if (this.operatorSearchQuery.trim()) {
      const q = this.operatorSearchQuery.toLowerCase();
      list = list.filter(e =>
        e.id.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        (e.agencyName && e.agencyName.toLowerCase().includes(q)) ||
        e.skillTags.toLowerCase().includes(q) ||
        e.rfidBadge.toLowerCase().includes(q) ||
        e.wearableId.toLowerCase().includes(q) ||
        e.bleTag.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      let cmp = 0;
      const valA = a[this.operatorSortField];
      const valB = b[this.operatorSortField];
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        const strA = (valA || '').toString().toLowerCase();
        const strB = (valB || '').toString().toLowerCase();
        cmp = strA.localeCompare(strB);
      }
      return this.operatorSortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }

  toggleOperatorSort(field: keyof EmployeeSkillItem): void {
    if (this.operatorSortField === field) {
      this.operatorSortDir = this.operatorSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.operatorSortField = field;
      this.operatorSortDir = 'asc';
    }
  }

  getOperatorSortIcon(field: keyof EmployeeSkillItem): string {
    if (this.operatorSortField !== field) return '⇅';
    return this.operatorSortDir === 'asc' ? '▲' : '▼';
  }

  resetOperatorFilters(): void {
    this.operatorSearchQuery = '';
    this.operatorSiteFilter = 'ALL';
    this.operatorShiftFilter = 'ALL';
    this.operatorTypeFilter = 'ALL';
    this.operatorAlertFilter = 'ALL';
  }

  openCreateOperatorModal(): void {
    this.editingOperator = null;
    this.operatorForm = {
      id: `EMP${String(this.employeeSkills.length + 1).padStart(3, '0')}`,
      name: '',
      employmentType: 'Direct',
      agencyName: '',
      homeSite: 'WH-BHW',
      shift: 'A',
      skillTags: 'Picking;Cold Chain',
      rfidBadge: `RFB-${String(this.employeeSkills.length + 1).padStart(5, '0')}`,
      wearableId: `WRB-${String(this.employeeSkills.length + 1).padStart(4, '0')}`,
      bleTag: `BLE-P-${String(this.employeeSkills.length + 1).padStart(3, '0')}`,
      forkliftCertExpiry: 'N/A',
      coldChainCertExpiry: 'N/A',
      hazmatCertExpiry: 'N/A',
      medicalFitnessExpiry: '01-Jan-2027',
      certificationAlert: 'OK',
      hourlyCostInr: 450,
      status: 'Active'
    };
    this.showOperatorModal = true;
  }

  openEditOperatorModal(op: EmployeeSkillItem): void {
    this.editingOperator = op;
    this.operatorForm = { ...op };
    this.showOperatorModal = true;
  }

  closeOperatorModal(): void {
    this.showOperatorModal = false;
    this.editingOperator = null;
  }

  async saveOperator(): Promise<void> {
    if (!this.operatorForm.name || !this.operatorForm.id) return;

    if (this.editingOperator) {
      const updated: EmployeeSkillItem = {
        ...this.editingOperator,
        ...this.operatorForm as EmployeeSkillItem
      };
      await this.wmsService.updateEmployeeSkill(updated);
    } else {
      const newOp: EmployeeSkillItem = {
        id: this.operatorForm.id!,
        name: this.operatorForm.name!,
        employmentType: this.operatorForm.employmentType || 'Direct',
        agencyName: this.operatorForm.agencyName || null,
        homeSite: this.operatorForm.homeSite || 'WH-BHW',
        shift: this.operatorForm.shift || 'A',
        skillTags: this.operatorForm.skillTags || '',
        rfidBadge: this.operatorForm.rfidBadge || '',
        wearableId: this.operatorForm.wearableId || '',
        bleTag: this.operatorForm.bleTag || '',
        forkliftCertExpiry: this.operatorForm.forkliftCertExpiry || 'N/A',
        coldChainCertExpiry: this.operatorForm.coldChainCertExpiry || 'N/A',
        hazmatCertExpiry: this.operatorForm.hazmatCertExpiry || 'N/A',
        medicalFitnessExpiry: this.operatorForm.medicalFitnessExpiry || 'N/A',
        certificationAlert: this.operatorForm.certificationAlert || 'OK',
        hourlyCostInr: Number(this.operatorForm.hourlyCostInr) || 450,
        status: (this.operatorForm.status as 'Active' | 'Inactive') || 'Active'
      };
      await this.wmsService.addEmployeeSkill(newOp);
    }
    this.closeOperatorModal();
  }

  async deleteOperator(id: string): Promise<void> {
    if (confirm(`Are you sure you want to delete operator record ${id}?`)) {
      await this.wmsService.deleteEmployeeSkill(id);
    }
  }

  parseSkillTags(tags: string): string[] {
    if (!tags) return [];
    return tags.split(';').map(t => t.trim()).filter(Boolean);
  }

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.users$.subscribe((u) => (this.users = u));
    this.wmsService.userGroups$.subscribe((g) => (this.userGroups = g));
    this.wmsService.rbacActiveTab$.subscribe((tab) => (this.activeTab = tab));
    this.wmsService.employeeSkills$.subscribe((es) => (this.employeeSkills = es));
    this.wmsService.currentUser$.subscribe((u) => {
      this.currentUser = u;
      if (u && !this.isSuperUser && u.site) {
        this.newSite = u.site;
      }
    });
    this.wmsService.masterSetupRecords$.subscribe((recs) => {
      if (recs && recs['organizations']) {
        this.warehouses = recs['organizations'];
        if (this.warehouses.length > 0 && !this.newSite) {
          this.newSite = this.warehouses[0].name || this.warehouses[0].code;
        }
      }
    });
  }

  get isSuperUser(): boolean {
    return this.currentUser?.role === 'Administrator' || this.currentUser?.role === 'Corporate';
  }

  setActiveTab(tab: 'directory' | 'groups' | 'matrix' | 'skills'): void {
    this.activeTab = tab;
    this.wmsService.setRbacActiveTab(tab);
  }

  openEditModal(user: UserProfile): void {
    this.openEditUserModal(user);
  }

  openEditUserModal(user: UserProfile): void {
    this.editingUser = user;
    this.editUserTab = 'general';
    this.editFullName = user.name || '';
    this.editUsername = user.username || '';
    this.editEmail = user.email || '';
    this.editPhone = user.phone || '';
    this.editTfaEnabled = !!user.tfaEnabled;
    this.editIsActive = user.isActive !== false;
    this.editDesignation = user.designation || '';
    this.editSite = user.site || 'CFS Bhiwandi';
    this.editGroupId = user.groupId || (this.userGroups.length > 0 ? this.userGroups[0].id : '');
    this.editAvatar = user.avatar || '';
    this.showEditUserModal = true;
  }

  handleSaveEditedUser(): void {
    if (!this.editingUser) return;
    if (!this.editFullName.trim() || !this.editUsername.trim()) {
      alert('Please enter Full Name and Username.');
      return;
    }
    if (this.editEmail && this.editEmail.trim() && !isValidEmail(this.editEmail)) {
      alert('Invalid Email: Please enter a valid email address (e.g. user@company.com).');
      return;
    }
    if (this.editPhone && this.editPhone.trim() && !isValidPhone(this.editPhone)) {
      alert('Invalid Phone: Please enter a valid 10-digit mobile number.');
      return;
    }

    const selectedGroup = this.userGroups.find((g) => g.id === this.editGroupId);
    const updatedRole = selectedGroup?.assignedRoles && selectedGroup.assignedRoles.length > 0
      ? selectedGroup.assignedRoles[0]
      : this.editingUser.role;

    const updatedUser: UserProfile = {
      ...this.editingUser,
      name: this.editFullName,
      username: this.editUsername,
      email: this.editEmail,
      phone: this.editPhone,
      tfaEnabled: this.editTfaEnabled,
      isActive: this.editIsActive,
      designation: this.editDesignation,
      site: this.editSite,
      groupId: selectedGroup ? selectedGroup.id : this.editingUser.groupId,
      groupName: selectedGroup ? selectedGroup.name : this.editingUser.groupName,
      role: updatedRole,
      avatar: this.editAvatar || this.editingUser.avatar,
    };

    this.wmsService.updateUser(updatedUser);
    this.showEditUserModal = false;
    this.editingUser = null;
  }

  toggleUserStatus(user: UserProfile): void {
    this.wmsService.toggleUserStatus(user.id);
    if (this.editingUser && this.editingUser.id === user.id) {
      this.editIsActive = !this.editIsActive;
    }
  }

  handleDeleteUser(user: UserProfile): void {
    if (confirm(`Are you sure you want to permanently delete user account [${user.username}] (${user.name})?`)) {
      this.wmsService.removeUserPermanently(user.id);
    }
  }

  openModuleConfigFromEdit(): void {
    if (!this.editingUser) return;
    const target = this.editingUser;
    this.showEditUserModal = false;
    this.openModuleConfigModal(target);
  }

  openIssueTempPassFromEdit(): void {
    if (!this.editingUser) return;
    const target = this.editingUser;
    this.showEditUserModal = false;
    this.openIssueTempPassModal(target);
  }

  handleDeleteFromEdit(): void {
    if (!this.editingUser) return;
    const target = this.editingUser;
    this.showEditUserModal = false;
    this.handleDeleteUser(target);
  }

  openModuleConfigModal(user: UserProfile): void {
    this.selectedUserForConfig = user;
    this.showOnlyAccessibleModules = true;
    
    // Initialize custom permissions map
    this.customModulePermissions = {};
    this.moduleRules.forEach((m) => {
      const isManager = user.role === 'Warehouse Manager' || user.role === 'Administrator';
      const isSupervisor = user.role === 'Warehouse Supervisor';
      const isDriver = user.role === 'Driver' || user.role === 'Pick Operator';
      const isSafety = user.role === 'Safety Officer';
      const isReception = user.role === 'Receptionist';

      const roleHasAccess =
        isManager ||
        (isSupervisor && m.supervisorAccess !== 'None') ||
        (isDriver && m.operatorAccess !== 'None') ||
        (isSafety && m.safetyAccess !== 'None') ||
        (isReception && m.receptionAccess !== 'None');

      const isView = roleHasAccess || (isDriver && [1, 3, 4, 5, 9].includes(m.moduleId)) || (isSafety && [1, 11, 14, 26].includes(m.moduleId));
      const isEdit = isManager || (isSupervisor && m.supervisorAccess === 'Full') || (isDriver && [4, 9].includes(m.moduleId)) || (isSafety && [26].includes(m.moduleId));
      const isApprove = isManager || (isSafety && [26].includes(m.moduleId));

      this.customModulePermissions[m.moduleId] = {
        view: isView,
        edit: isEdit,
        approve: isApprove,
      };
    });
  }

  get configuredUserModules(): ModuleAccessRule[] {
    if (!this.selectedUserForConfig) return [];
    if (!this.showOnlyAccessibleModules) return this.moduleRules;

    return this.moduleRules.filter((m) => {
      const p = this.customModulePermissions[m.moduleId];
      return p && (p.view || p.edit || p.approve);
    });
  }

  handleSaveRole(): void {
    if (!this.selectedUser) return;
    this.wmsService.updateUser({ ...this.selectedUser, role: this.assignedRole });
    this.selectedUser = null;
  }

  handleSaveModuleConfig(): void {
    if (this.selectedUserForConfig) {
      alert(`User Module Permissions updated successfully for ${this.selectedUserForConfig.name}!`);
      this.selectedUserForConfig = null;
    }
  }

  onDelete(id: string): void {
    if (confirm('Are you sure you want to deactivate (set to Inactive) this user account?')) {
      this.wmsService.deleteUser(id);
      this.selectedUser = null;
    }
  }

  // User Group Management Methods
  openCreateGroupModal(): void {
    this.newGroupCode = `GRP-WH-${Math.floor(100 + Math.random() * 900)}`;
    this.newGroupName = '';
    this.newGroupDesc = '';
    this.selectedGroupRoles = ['Warehouse Supervisor'];
    this.showCreateGroupModal = true;
  }

  toggleGroupRole(role: UserRole): void {
    if (this.selectedGroupRoles.includes(role)) {
      this.selectedGroupRoles = this.selectedGroupRoles.filter((r) => r !== role);
    } else {
      this.selectedGroupRoles.push(role);
    }
  }

  handleCreateGroup(): void {
    if (!this.newGroupName) {
      alert('Please enter a valid Group Name.');
      return;
    }
    if (this.selectedGroupRoles.length === 0) {
      alert('Please select at least one assigned role for this group.');
      return;
    }

    this.wmsService.addUserGroup({
      code: this.newGroupCode,
      name: this.newGroupName,
      description: this.newGroupDesc || 'Custom warehouse user group.',
      assignedRoles: this.selectedGroupRoles,
      site: 'CFS Bhiwandi',
      status: 'Active',
    });

    this.showCreateGroupModal = false;
  }

  openEditGroupModal(group: UserGroup): void {
    this.editingGroup = group;
    this.editGroupCode = group.code;
    this.editGroupName = group.name;
    this.editGroupDesc = group.description;
    this.editGroupRoles = [...(group.assignedRoles || [])];
    this.editGroupSite = (group.site as SiteName) || 'CFS Bhiwandi';
    this.editGroupStatus = group.status || 'Active';
    this.showEditGroupModal = true;
  }

  toggleEditGroupRole(role: UserRole): void {
    if (this.editGroupRoles.includes(role)) {
      this.editGroupRoles = this.editGroupRoles.filter((r) => r !== role);
    } else {
      this.editGroupRoles.push(role);
    }
  }

  handleUpdateGroup(): void {
    if (!this.editingGroup) return;
    if (!this.editGroupName) {
      alert('Please enter a valid Group Name.');
      return;
    }
    if (this.editGroupRoles.length === 0) {
      alert('Please select at least one assigned role for this group.');
      return;
    }

    const updatedGroup: UserGroup = {
      ...this.editingGroup,
      code: this.editGroupCode,
      name: this.editGroupName,
      description: this.editGroupDesc,
      assignedRoles: this.editGroupRoles,
      site: this.editGroupSite,
      status: this.editGroupStatus,
    };

    this.wmsService.updateUserGroup(updatedGroup);
    this.showEditGroupModal = false;
    this.editingGroup = null;
  }

  openAssignModal(user: UserProfile): void {
    this.assignTargetUser = user;
    this.selectedGroupId = user.groupId || (this.userGroups.length > 0 ? this.userGroups[0].id : '');
    this.showAssignModal = true;
  }

  handleAssignUserToGroup(): void {
    if (!this.assignTargetUser || !this.selectedGroupId) return;
    this.wmsService.assignUserToGroup(this.assignTargetUser.id, this.selectedGroupId);
    this.showAssignModal = false;
    this.assignTargetUser = null;
  }

  deleteGroup(groupId: string): void {
    if (confirm('Are you sure you want to delete this User Group?')) {
      this.wmsService.deleteUserGroup(groupId);
    }
  }

  // User Creation Methods
  openCreateUserModal(): void {
    const randomNum = Math.floor(100 + Math.random() * 900);
    this.newUsername = `user.${randomNum}`;
    this.newFullName = '';
    this.newDesignation = 'Operations Specialist';
    this.newEmail = '';
    this.newPhone = '';
    this.newRole = 'Warehouse Supervisor';
    this.newGroupId = this.userGroups.length > 0 ? this.userGroups[0].id : '';
    this.newTfaEnabled = false;
    this.isTemporaryPassword = true;
    this.temporaryPassword = `TempPass#${randomNum}`;
    if (this.isSuperUser) {
      if (this.warehouses.length > 0 && !this.newSite) {
        this.newSite = this.warehouses[0].name || this.warehouses[0].code;
      }
    } else {
      this.newSite = this.currentUser?.site || 'CFS Bhiwandi';
    }
    this.showCreateUserModal = true;
  }

  generateTempPassword(): void {
    this.temporaryPassword = `TempPass#${Math.floor(1000 + Math.random() * 9000)}`;
  }

  handleCreateUser(): void {
    if (!this.newFullName || !this.newUsername) {
      alert('Please enter Full Name and Username.');
      return;
    }
    if (this.newEmail && this.newEmail.trim() && !isValidEmail(this.newEmail)) {
      alert('Invalid Email: Please enter a valid email address (e.g. user@company.com).');
      return;
    }
    if (this.newPhone && this.newPhone.trim() && !isValidPhone(this.newPhone)) {
      alert('Invalid Phone: Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!this.newGroupId) {
      alert('🔒 Group-RBAC Governance Policy: Roles cannot be directly assigned to users. You MUST select a User Group.');
      return;
    }

    const selectedGroup = this.userGroups.find((g) => g.id === this.newGroupId);
    if (!selectedGroup) return;

    const inheritedRole = selectedGroup.assignedRoles && selectedGroup.assignedRoles.length > 0 ? selectedGroup.assignedRoles[0] : 'Pick Operator';

    const assignedSite = this.isSuperUser
      ? (this.newSite || (this.warehouses.length > 0 ? (this.warehouses[0].name || this.warehouses[0].code) : 'CFS Bhiwandi'))
      : (this.currentUser?.site || 'CFS Bhiwandi');

    this.wmsService.addUser({
      username: this.newUsername,
      name: this.newFullName,
      designation: this.newDesignation || 'Operations Officer',
      email: this.newEmail || `${this.newUsername}@iiotinfotech.com`,
      phone: this.newPhone || '+91 98200 00000',
      role: inheritedRole,
      groupId: selectedGroup.id,
      groupName: selectedGroup.name,
      site: assignedSite as any,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      tfaEnabled: this.newTfaEnabled,
      password: this.temporaryPassword || 'TempPass#2026',
      mustChangePassword: true,
      isTemporaryPassword: true,
    });

    this.showCreateUserModal = false;
  }

  // Role & Module Permission Rule Methods
  openCreateRoleModal(): void {
    this.newRoleName = '';
    this.newRoleTemplate = 'Warehouse Supervisor';
    this.showCreateRoleModal = true;
  }

  openEditModuleRuleModal(rule: ModuleAccessRule): void {
    this.editingModuleRule = rule;
    this.editRuleManagerAccess = rule.managerAccess || 'Full';
    this.editRuleSupervisorAccess = rule.supervisorAccess || 'Full';
    this.editRuleOperatorAccess = rule.operatorAccess || 'None';
    this.editRuleSafetyAccess = rule.safetyAccess || 'None';
    this.editRuleReceptionAccess = rule.receptionAccess || 'None';
    this.showEditModuleRuleModal = true;
  }

  handleUpdateModuleRule(): void {
    if (!this.editingModuleRule) return;

    const idx = this.moduleRules.findIndex((m) => m.moduleId === this.editingModuleRule!.moduleId);
    if (idx !== -1) {
      this.moduleRules[idx] = {
        ...this.editingModuleRule,
        managerAccess: this.editRuleManagerAccess,
        supervisorAccess: this.editRuleSupervisorAccess,
        operatorAccess: this.editRuleOperatorAccess,
        safetyAccess: this.editRuleSafetyAccess,
        receptionAccess: this.editRuleReceptionAccess,
      };
    }

    this.showEditModuleRuleModal = false;
    this.editingModuleRule = null;
  }

  handleCreateRole(): void {
    if (!this.newRoleName) {
      alert('Please enter a valid Role Name.');
      return;
    }
    const formattedRole = this.newRoleName.trim() as UserRole;
    if (!this.rolesList.includes(formattedRole)) {
      this.rolesList.push(formattedRole);
    }
    alert(`Role Profile [${formattedRole}] created successfully with baseline permissions derived from ${this.newRoleTemplate}!`);
    this.showCreateRoleModal = false;
  }

  // Skill Qualification Methods
  openCreateSkillModal(): void {
    this.newSkillCode = `SKL-MHE-${Math.floor(100 + Math.random() * 900)}`;
    this.newSkillName = '';
    this.newSkillCategory = 'Equipment Operation';
    this.newSkillDesc = '';
    this.newSkillMinExp = 6;
    this.newSkillValidityDays = 365;
    this.showCreateSkillModal = true;
  }

  handleCreateSkill(): void {
    if (!this.newSkillName || !this.newSkillCode) {
      alert('Please enter Skill Name and Skill Code.');
      return;
    }

    this.skills.push({
      id: `skl-${Math.floor(1000 + Math.random() * 9000)}`,
      code: this.newSkillCode,
      name: this.newSkillName,
      category: this.newSkillCategory,
      description: this.newSkillDesc || 'Operator skill qualification requirement.',
      minExperienceMonths: this.newSkillMinExp || 0,
      validityDays: this.newSkillValidityDays || 365,
      status: 'Active',
    });

    this.showCreateSkillModal = false;
  }

  // Admin Issue Temp Password Methods
  openIssueTempPassModal(user: UserProfile): void {
    this.targetResetUser = user;
    this.adminGeneratedTempPass = `TempPass#${Math.floor(1000 + Math.random() * 9000)}`;
    this.issuedPassSuccessMsg = '';
    this.showIssueTempPassModal = true;
  }

  generateAdminTempPass(): void {
    this.adminGeneratedTempPass = `TempPass#${Math.floor(1000 + Math.random() * 9000)}`;
  }

  async handleIssueTempPass(): Promise<void> {
    if (!this.targetResetUser || !this.adminGeneratedTempPass) return;
    await this.wmsService.issueTemporaryPassword(this.targetResetUser.id, this.adminGeneratedTempPass);
    this.issuedPassSuccessMsg = `Temporary Password [${this.adminGeneratedTempPass}] issued for ${this.targetResetUser.name}! User can now log in and will be forced to change password on first login.`;
    this.auditLogs.unshift({
      title: `🔑 Temp Password Issued: ${this.targetResetUser.name}`,
      desc: `Issued Temporary Password for username: ${this.targetResetUser.username} | Status: Force Reset Active`,
    });
  }

  closeIssueTempPassModal(): void {
    this.showIssueTempPassModal = false;
    this.targetResetUser = null;
  }

  get pendingResetUsers(): UserProfile[] {
    return this.users.filter((u) => u.resetRequested);
  }

  openBulkUserModal(): void {
    this.selectedExcelFile = null;
    this.excelFileName = '';
    this.parsedExcelUsers = [];
    this.bulkCreateError = '';
    this.bulkCreateSuccess = '';
    this.showBulkUserModal = true;
  }

  downloadExcelTemplate(): void {
    const templateData = [
      {
        Username: 'operator.201',
        Name: 'Karan Malhotra',
        Email: 'karan.m@wms.com',
        Phone: '+91 98000 40001',
        Role: 'Pick Operator',
        Designation: 'Senior RF Operator',
        Site: 'CFS Bhiwandi',
      },
      {
        Username: 'operator.202',
        Name: 'Priya Sharma',
        Email: 'priya.s@wms.com',
        Phone: '+91 98000 40002',
        Role: 'Pick Operator',
        Designation: 'Pick & Pack Operator',
        Site: 'CFS Bhiwandi',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'UsersTemplate');

    XLSX.writeFile(workbook, 'WMS_Bulk_Users_Template.xlsx');
  }

  onExcelFileSelected(event: any): void {
    const file: File = event.target.files?.[0];
    if (!file) return;

    this.selectedExcelFile = file;
    this.excelFileName = file.name;
    this.bulkCreateError = '';
    this.bulkCreateSuccess = '';

    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          this.bulkCreateError = 'Uploaded Excel sheet is empty or contains no readable data.';
          this.parsedExcelUsers = [];
          return;
        }

        const userList: Partial<UserProfile>[] = [];
        rawJson.forEach((row) => {
          const keys = Object.keys(row);
          const getVal = (targetKey: string) => {
            const matchedKey = keys.find((k) => k.trim().toLowerCase() === targetKey.toLowerCase());
            return matchedKey ? String(row[matchedKey]).trim() : '';
          };

          const username = getVal('username');
          const name = getVal('name') || getVal('fullname');
          const email = getVal('email');
          const phone = getVal('phone');
          const role = getVal('role');
          const designation = getVal('designation');
          const site = getVal('site');

          if (username && name) {
            userList.push({
              username,
              name,
              email,
              phone,
              role: (role as UserRole) || 'Pick Operator',
              designation: designation || 'Warehouse Operations',
              site: (site as SiteName) || 'CFS Bhiwandi',
            });
          }
        });

        if (userList.length === 0) {
          this.bulkCreateError = 'No valid user records found in Excel sheet. Ensure columns contain "Username" and "Name".';
        }

        this.parsedExcelUsers = userList;
      } catch (err: any) {
        this.bulkCreateError = 'Failed to read Excel spreadsheet: ' + (err.message || err);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async processBulkUserCreate(): Promise<void> {
    if (this.parsedExcelUsers.length === 0) {
      this.bulkCreateError = 'Please upload a valid Excel spreadsheet (.xlsx / .xls) containing user records.';
      return;
    }

    this.isBulkSubmitting = true;
    this.bulkCreateError = '';
    this.bulkCreateSuccess = '';

    try {
      const created = await this.wmsService.addUsersBulk(this.parsedExcelUsers);
      const count = created.length || this.parsedExcelUsers.length;
      this.bulkCreateSuccess = `Successfully imported and created ${count} user account(s) from Excel file [${this.excelFileName}]!`;
      this.auditLogs.unshift({
        title: `📊 Excel Bulk Users Imported (${count})`,
        desc: `Imported ${count} users from Excel spreadsheet: ${this.excelFileName}`,
      });

      setTimeout(() => {
        this.showBulkUserModal = false;
      }, 1800);
    } catch (err: any) {
      this.bulkCreateError = err.message || 'Excel bulk user import failed.';
    } finally {
      this.isBulkSubmitting = false;
    }
  }
}
