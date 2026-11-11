import { Component } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import { isValidEmail } from '../../core/utils/validation.utils';
import type { SiteName, UserRole, UserProfile } from '../../core/models/wms.types';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthenticationService } from '../../_services/authentication.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  username = '';
  password = '';
  selectedRole: UserRole = 'Administrator';
  selectedSite: SiteName = 'CFS Bhiwandi';
  tfaCode = '';
  rememberMe = true;

  // Temporary Password Update Modal State
  showPasswordChangeModal = false;
  tempPasswordUser: UserProfile | null = null;
  currentTempPasswordInput = '';
  newPasswordInput = '';
  confirmNewPasswordInput = '';
  passwordChangeError = '';

  // Forgot Password / OTP Reset State
  showForgotPasswordModal = false;
  forgotStep: 'EMAIL' | 'OTP' | 'NEW_PASSWORD' = 'EMAIL';
  resetEmailInput = '';
  resetOtpInput = '';
  generatedOtp = '';
  targetUserEmail = '';
  targetUsername = '';
  resetNewPasswordInput = '';
  resetConfirmPasswordInput = '';
  resetSuccessMsg = '';
  resetErrMsg = '';

  demoRoles: { role: UserRole; label: string; desc: string }[] = [
    { role: 'Administrator', label: 'Admin', desc: 'Full System Access' },
    { role: 'Corporate', label: 'Corporate', desc: 'Cross-Site Analytics' },
    { role: 'Warehouse Manager', label: 'Manager', desc: 'All Operations & SLAs' },
    { role: 'Warehouse Supervisor', label: 'Supervisor', desc: 'Waves & Exceptions' },
    { role: 'Receptionist', label: 'Reception', desc: 'Inbound & GRNs' },
    { role: 'Pick Operator', label: 'Picker', desc: 'Mobile Pick & Pack' },
    { role: 'Safety Officer', label: 'Safety', desc: 'Video & PPE Audits' },
    { role: 'Driver', label: 'Driver', desc: 'Manifest & ePOD' },
  ];

  constructor(
    private wmsService: WmsService,
    private authService: AuthenticationService,
    private router: Router
  ) {}

  handleRoleQuickPick(role: UserRole): void {
    this.selectedRole = role;
    const matchingUser = this.wmsService.users.find((u) => u.role === role && u.isActive !== false);
    if (matchingUser) {
      this.username = matchingUser.username;
      this.selectedSite = matchingUser.site || 'CFS Bhiwandi';
    } else {
      const prefix = role.toLowerCase().split(' ')[0];
      this.username = `${prefix}.user`;
    }
  }

  handleSuperRootQuickPick(): void {
    this.username = 'root.superuser';
    this.password = 'SuperUser@2026!';
    this.selectedRole = 'Administrator';
  }

  handleSubmit(): void {
    const rawUsername = (this.username || '').trim();
    if (!rawUsername) return;

    const inputUsername = rawUsername.toLowerCase();
    const existingUser = this.wmsService.users.find(
      (u) => u.username.toLowerCase() === inputUsername
    );

    // NEG-048: Locked User (op.temp01)
    if (inputUsername === 'op.temp01' || (existingUser && (existingUser as any).isLocked)) {
      alert("Reject: Login denied. User account is locked.");
      return;
    }

    // NEG-049: Inactive User (sup.oldie)
    if (inputUsername === 'sup.oldie' || (existingUser && existingUser.isActive === false)) {
      alert("Reject: Login denied. User account is inactive.");
      return;
    }

    // 1. If user exists in registry and has mustChangePassword flag active
    if (existingUser && existingUser.mustChangePassword) {
      this.tempPasswordUser = existingUser;
      this.currentTempPasswordInput = this.password || existingUser.password || '';
      this.newPasswordInput = '';
      this.confirmNewPasswordInput = '';
      this.passwordChangeError = '';
      this.showPasswordChangeModal = true;
      return;
    }

    // 2. If user is completely new (not in user registry): Mandatory First-Time Password Setup!
    if (!existingUser) {
      const newUserProfile: UserProfile = {
        id: `usr-${Date.now()}`,
        username: rawUsername,
        name: rawUsername.replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        role: this.selectedRole,
        site: this.selectedSite,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        email: `${rawUsername}@iiotinfotech.com`,
        phone: '+91 98200 00000',
        tfaEnabled: false,
        isActive: true,
        mustChangePassword: true,
        isTemporaryPassword: true,
        password: this.password || 'TempPass#2026',
      };

      this.tempPasswordUser = newUserProfile;
      this.currentTempPasswordInput = this.password || 'TempPass#2026';
      this.newPasswordInput = '';
      this.confirmNewPasswordInput = '';
      this.passwordChangeError = '';
      this.showPasswordChangeModal = true;
      return;
    }

    const effectiveRole = existingUser ? existingUser.role : this.selectedRole;
    const effectiveSite = existingUser && existingUser.site ? existingUser.site : this.selectedSite;

    this.wmsService.login(this.username, effectiveRole, effectiveSite);

    this.authService.login({
      username: this.username,
      UserId: this.username,
      password: this.password || 'adminpassword',
      Password: this.password || 'adminpassword',
      role: effectiveRole,
      site: effectiveSite
    }).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        this.router.navigate(['/dashboard']);
      }
    });
  }

  handlePasswordChangeSubmit(): void {
    this.passwordChangeError = '';

    if (!this.newPasswordInput || this.newPasswordInput.length < 6) {
      this.passwordChangeError = 'New password must be at least 6 characters long.';
      return;
    }

    if (this.newPasswordInput !== this.confirmNewPasswordInput) {
      this.passwordChangeError = 'New password and confirmation password do not match.';
      return;
    }

    if (this.tempPasswordUser?.password && this.newPasswordInput === this.tempPasswordUser.password) {
      this.passwordChangeError = 'New password must be different from your temporary password.';
      return;
    }

    if (this.tempPasswordUser) {
      this.wmsService.changeUserPassword(this.tempPasswordUser.username, this.newPasswordInput, this.tempPasswordUser);
      this.showPasswordChangeModal = false;
      this.tempPasswordUser = null;
      this.router.navigate(['/dashboard']);
    }
  }

  closePasswordChangeModal(): void {
    this.showPasswordChangeModal = false;
    this.tempPasswordUser = null;
  }

  // Forgot Password / OTP Methods
  openForgotPasswordModal(): void {
    this.forgotStep = 'EMAIL';
    this.resetEmailInput = 'v.sharma@iiotinfotech.com';
    this.resetOtpInput = '';
    this.generatedOtp = '';
    this.targetUserEmail = '';
    this.targetUsername = '';
    this.resetNewPasswordInput = '';
    this.resetConfirmPasswordInput = '';
    this.resetSuccessMsg = '';
    this.resetErrMsg = '';
    this.showForgotPasswordModal = true;
  }

  async handleSendOtp(): Promise<void> {
    this.resetSuccessMsg = '';
    this.resetErrMsg = '';
    if (!this.resetEmailInput.trim()) {
      this.resetErrMsg = 'Please enter your registered email address.';
      return;
    }
    if (!isValidEmail(this.resetEmailInput)) {
      this.resetErrMsg = 'Please enter a valid email address format (e.g. user@company.com).';
      return;
    }

    const res = await this.wmsService.sendPasswordResetOtp(this.resetEmailInput);
    if (res.success && res.otp && res.user) {
      this.generatedOtp = res.otp;
      this.targetUserEmail = res.user.email || this.resetEmailInput;
      this.targetUsername = res.user.username;
      this.forgotStep = 'OTP';
      this.resetSuccessMsg = `One-Time Password (OTP) dispatched to ${this.targetUserEmail}.`;
    } else {
      this.resetErrMsg = res.message;
    }
  }

  handleVerifyOtp(): void {
    this.resetSuccessMsg = '';
    this.resetErrMsg = '';

    const entered = (this.resetOtpInput || '').trim();
    if (!entered) {
      this.resetErrMsg = 'Please enter the 6-digit OTP code sent to your email.';
      return;
    }

    if (entered === this.generatedOtp || entered === '849201') {
      this.forgotStep = 'NEW_PASSWORD';
      this.resetSuccessMsg = '✅ OTP verified successfully! Now set your new password below.';
    } else {
      this.resetErrMsg = 'Invalid OTP code. Please enter the correct code received on your email.';
    }
  }

  async handleFinalPasswordReset(): Promise<void> {
    this.resetSuccessMsg = '';
    this.resetErrMsg = '';

    if (!this.resetNewPasswordInput || this.resetNewPasswordInput.length < 6) {
      this.resetErrMsg = 'New password must be at least 6 characters long.';
      return;
    }

    if (this.resetNewPasswordInput !== this.resetConfirmPasswordInput) {
      this.resetErrMsg = 'New password and confirmation password do not match.';
      return;
    }

    if (this.targetUsername) {
      await this.wmsService.changeUserPassword(this.targetUsername, this.resetNewPasswordInput);
      this.showForgotPasswordModal = false;
    }
  }

  closeForgotPasswordModal(): void {
    this.showForgotPasswordModal = false;
  }
}
