import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { UserProfile, UserRole, UserGroup, SiteName } from '../../core/models/wms.types';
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

@Component({
  selector: 'app-users-rbac',
  standalone: false,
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
  newTfaEnabled = false;
  isTemporaryPassword = true;
  temporaryPassword = '';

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
  selectedUserStatuses: string[] = ['ACTIVE'];
  selectedUserRoles: string[] = [];
  userSortField: 'name' | 'username' | 'email' | 'role' | 'designation' | 'site' | 'status' = 'name';
  userSortDir: 'asc' | 'desc' = 'asc';

  get userActiveFilterCount(): number {
    return this.selectedUserStatuses.length + this.selectedUserRoles.length;
  }

  toggleUserStatusFilter(status: string): void {
    const idx = this.selectedUserStatuses.indexOf(status);
    if (idx >= 0) {
      this.selectedUserStatuses.splice(idx, 1);
    } else {
      this.selectedUserStatuses.push(status);
    }
  }

  toggleUserRoleFilter(role: string): void {
    const idx = this.selectedUserRoles.indexOf(role);
    if (idx >= 0) {
      this.selectedUserRoles.splice(idx, 1);
    } else {
      this.selectedUserRoles.push(role);
    }
  }

  clearUserFilters(): void {
    this.selectedUserStatuses = [];
    this.selectedUserRoles = [];
  }

  get filteredUsersList(): UserProfile[] {
    let list = [...this.users];

    const hasSearch = !!this.userSearchQuery.trim();

    if (hasSearch) {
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
    } else if (this.selectedUserStatuses.length > 0) {
      list = list.filter((u) => {
        return this.selectedUserStatuses.some((st) => {
          if (st === 'ACTIVE') return u.isActive !== false;
          if (st === 'INACTIVE') return u.isActive === false;
          if (st === '2FA') return u.tfaEnabled;
          if (st === 'TEMP_PASS') return u.mustChangePassword;
          return false;
        });
      });
    }

    if (this.selectedUserRoles.length > 0) {
      list = list.filter((u) => this.selectedUserRoles.includes(u.role));
    }

    list.sort((a, b) => {
      const activeA = a.isActive !== false ? 0 : 1;
      const activeB = b.isActive !== false ? 0 : 1;
      if (activeA !== activeB && this.userSortField !== 'status') {
        return activeA - activeB;
      }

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

  // TAB 2: User Groups Filter, Search & Sort State
  groupSearchQuery = '';
  groupFilterOpen = false;
  selectedGroupStatuses: string[] = [];
  selectedGroupSites: string[] = [];
  groupSortField: 'code' | 'name' | 'site' | 'members' | 'status' = 'name';
  groupSortDir: 'asc' | 'desc' = 'asc';

  get groupActiveFilterCount(): number {
    return this.selectedGroupStatuses.length + this.selectedGroupSites.length;
  }

  toggleGroupStatusFilter(status: string): void {
    const idx = this.selectedGroupStatuses.indexOf(status);
    if (idx >= 0) {
      this.selectedGroupStatuses.splice(idx, 1);
    } else {
      this.selectedGroupStatuses.push(status);
    }
  }

  toggleGroupSiteFilter(site: string): void {
    const idx = this.selectedGroupSites.indexOf(site);
    if (idx >= 0) {
      this.selectedGroupSites.splice(idx, 1);
    } else {
      this.selectedGroupSites.push(site);
    }
  }

  clearGroupFilters(): void {
    this.selectedGroupStatuses = [];
    this.selectedGroupSites = [];
  }

  get filteredUserGroupsList(): UserGroup[] {
    let list = [...this.userGroups];

    if (this.groupSearchQuery.trim()) {
      const q = this.groupSearchQuery.toLowerCase();
      list = list.filter(
        (g) =>
          g.code.toLowerCase().includes(q) ||
          g.name.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          (g.assignedRoles && g.assignedRoles.some((r) => r.toLowerCase().includes(q))) ||
          (g.site && g.site.toLowerCase().includes(q))
      );
    }

    if (this.selectedGroupStatuses.length > 0) {
      list = list.filter((g) => this.selectedGroupStatuses.includes(g.status));
    }

    if (this.selectedGroupSites.length > 0) {
      list = list.filter((g) => this.selectedGroupSites.includes(g.site));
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

  toggleGroupSort(field: 'code' | 'name' | 'site' | 'members' | 'status'): void {
    if (this.groupSortField === field) {
      this.groupSortDir = this.groupSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.groupSortField = field;
      this.groupSortDir = 'asc';
    }
  }

  // TAB 3: Permission Matrix Filter, Search & Sort State
  matrixSearchQuery = '';
  matrixFilterOpen = false;
  selectedMatrixCategories: string[] = [];
  selectedMatrixAccessLevels: string[] = [];
  matrixSortField: 'moduleId' | 'moduleName' | 'category' | 'adminAccess' | 'managerAccess' | 'supervisorAccess' | 'operatorAccess' | 'safetyAccess' | 'receptionAccess' = 'moduleId';
  matrixSortDir: 'asc' | 'desc' = 'asc';

  get matrixActiveFilterCount(): number {
    return this.selectedMatrixCategories.length + this.selectedMatrixAccessLevels.length;
  }

  toggleMatrixCategoryFilter(cat: string): void {
    const idx = this.selectedMatrixCategories.indexOf(cat);
    if (idx >= 0) {
      this.selectedMatrixCategories.splice(idx, 1);
    } else {
      this.selectedMatrixCategories.push(cat);
    }
  }

  toggleMatrixAccessFilter(access: string): void {
    const idx = this.selectedMatrixAccessLevels.indexOf(access);
    if (idx >= 0) {
      this.selectedMatrixAccessLevels.splice(idx, 1);
    } else {
      this.selectedMatrixAccessLevels.push(access);
    }
  }

  clearMatrixFilters(): void {
    this.selectedMatrixCategories = [];
    this.selectedMatrixAccessLevels = [];
  }

  get filteredModuleRulesList(): ModuleAccessRule[] {
    let list = [...this.moduleRules];

    if (this.matrixSearchQuery.trim()) {
      const q = this.matrixSearchQuery.toLowerCase();
      list = list.filter(
        (m) =>
          m.moduleId.toString().includes(q) ||
          m.moduleName.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q)
      );
    }

    if (this.selectedMatrixCategories.length > 0) {
      list = list.filter((m) => this.selectedMatrixCategories.includes(m.category));
    }

    if (this.selectedMatrixAccessLevels.length > 0) {
      list = list.filter((m) => {
        return this.selectedMatrixAccessLevels.some(
          (acc) =>
            m.adminAccess === acc ||
            m.managerAccess === acc ||
            m.supervisorAccess === acc ||
            m.operatorAccess === acc ||
            m.safetyAccess === acc ||
            m.receptionAccess === acc
        );
      });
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

  // TAB 4: Skills Master Catalog Filter, Search & Sort State
  skillSearchQuery = '';
  skillFilterOpen = false;
  selectedSkillCategories: string[] = [];
  selectedSkillStatuses: string[] = [];
  skillSortField: 'code' | 'name' | 'category' | 'minExperienceMonths' | 'validityDays' | 'status' = 'code';
  skillSortDir: 'asc' | 'desc' = 'asc';

  get skillActiveFilterCount(): number {
    return this.selectedSkillCategories.length + this.selectedSkillStatuses.length;
  }

  toggleSkillCategoryFilter(cat: string): void {
    const idx = this.selectedSkillCategories.indexOf(cat);
    if (idx >= 0) {
      this.selectedSkillCategories.splice(idx, 1);
    } else {
      this.selectedSkillCategories.push(cat);
    }
  }

  toggleSkillStatusFilter(status: string): void {
    const idx = this.selectedSkillStatuses.indexOf(status);
    if (idx >= 0) {
      this.selectedSkillStatuses.splice(idx, 1);
    } else {
      this.selectedSkillStatuses.push(status);
    }
  }

  clearSkillFilters(): void {
    this.selectedSkillCategories = [];
    this.selectedSkillStatuses = [];
  }

  get filteredSkillsList() {
    let list = [...this.skills];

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

    if (this.selectedSkillCategories.length > 0) {
      list = list.filter((s) => this.selectedSkillCategories.includes(s.category));
    }

    if (this.selectedSkillStatuses.length > 0) {
      list = list.filter((s) => this.selectedSkillStatuses.includes(s.status));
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

  toggleSkillSort(field: 'code' | 'name' | 'category' | 'minExperienceMonths' | 'validityDays' | 'status'): void {
    if (this.skillSortField === field) {
      this.skillSortDir = this.skillSortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.skillSortField = field;
      this.skillSortDir = 'asc';
    }
  }

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.users$.subscribe((u) => (this.users = u));
    this.wmsService.userGroups$.subscribe((g) => (this.userGroups = g));
    this.wmsService.rbacActiveTab$.subscribe((tab) => (this.activeTab = tab));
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

    if (!this.newGroupId) {
      alert('🔒 Group-RBAC Governance Policy: Roles cannot be directly assigned to users. You MUST select a User Group.');
      return;
    }

    const selectedGroup = this.userGroups.find((g) => g.id === this.newGroupId);
    if (!selectedGroup) return;

    const inheritedRole = selectedGroup.assignedRoles && selectedGroup.assignedRoles.length > 0 ? selectedGroup.assignedRoles[0] : 'Pick Operator';

    this.wmsService.addUser({
      username: this.newUsername,
      name: this.newFullName,
      designation: this.newDesignation || 'Operations Officer',
      email: this.newEmail || `${this.newUsername}@iiotinfotech.com`,
      phone: this.newPhone || '+91 98200 00000',
      role: inheritedRole,
      groupId: selectedGroup.id,
      groupName: selectedGroup.name,
      site: 'CFS Bhiwandi',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      tfaEnabled: this.newTfaEnabled,
      password: this.isTemporaryPassword ? this.temporaryPassword : 'Pass@123',
      mustChangePassword: this.isTemporaryPassword,
      isTemporaryPassword: this.isTemporaryPassword,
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
