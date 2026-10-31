import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AvatarModule } from 'primeng/avatar';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { AppFooter } from '../../layout/component/app.footer';
import { AppTopbar } from '../../layout/component/app.topbar';
import { AuthenticationService } from '@/_services/authentication.service';


@Component({
    selector: 'app-post-login-choose',
    standalone: true,
    imports: [CommonModule, RouterModule, CardModule, ButtonModule, AvatarModule, AppTopbar, AppFooter],
    template: `
        <div class="min-h-screen flex flex-col bg-gradient-to-br from-indigo-50 via-sky-50 to-white">
            <app-topbar></app-topbar>

            <main class="flex-1 flex items-center justify-center p-6">
                <div class="max-w-5xl w-full">
                    <div class="flex items-center justify-between mb-6">
                        <div>
                            <h1 class="text-3xl font-extrabold text-sky-700">Welcome to Portal</h1>
                            <div class="mt-2 text-sm text-gray-600">Choose a workspace to continue</div>
                        </div>
                        <div class="flex items-center gap-4">
                            <p-avatar *ngIf="username" label="{{ initials }}" shape="circle" styleClass="bg-sky-500 text-white"></p-avatar>
                            <div class="text-right">
                                <div class="text-sm text-gray-700">{{ username || 'User' }}</div>
                                <div class="text-xs text-gray-500">{{ role || '' }}</div>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div class="transform hover:-translate-y-1 transition shadow-xl rounded-xl overflow-hidden bg-white">
                            <div class="p-6 flex items-start gap-4">
                                <div class="flex-shrink-0 bg-gradient-to-br from-sky-500 to-indigo-600 text-white rounded-md p-4">
                                    <!-- simple svg icon -->
                                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M3 7H21" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                                        <path d="M3 12H21" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                                        <path d="M3 17H21" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                                    </svg>
                                </div>
                                <div class="flex-1">
                                    <h3 class="text-xl font-semibold">Account Receivable</h3>
                                    <p class="text-sm text-gray-600 mt-1">Invoices, payments, collections and financial reports. Fast access to AR workflows and analytics.</p>
                                    <div class="mt-4">
                                        <button pButton icon="pi pi-chart-line" label="Open AR Dashboard" class="p-button-lg p-button-rounded p-button-primary w-full sm:w-auto" (click)="goToAR()" aria-label="Open AR Dashboard"></button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="transform hover:-translate-y-1 transition shadow-xl rounded-xl overflow-hidden bg-white">
                            <div class="p-6 flex items-start gap-4">
                                <div class="flex-shrink-0 bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-md p-4">
                                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 2L20 7V17L12 22L4 17V7L12 2Z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
                                    </svg>
                                </div>
                                <div class="flex-1">
                                    <h3 class="text-xl font-semibold">Case Management</h3>
                                    <p class="text-sm text-gray-600 mt-1">Manage cases, activities, assignments and attachments for customer support and operations.</p>
                                    <div class="mt-4">
                                        <button pButton icon="pi pi-briefcase" label="Open Case Management" class="p-button-lg p-button-rounded p-button-secondary w-full sm:w-auto" (click)="goToCase()" aria-label="Open Case Management"></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <app-footer></app-footer>
        </div>
    `
})
export class PostLoginChooseComponent {
    username: string | null = null;
    role: string | null = null;
    initials: string = '';

    constructor(
        private router: Router,
        private auth: AuthenticationService
    ) {
        // this.username = this.auth.getUsername();
        // this.role = this.auth.getRole();
        // if (this.username) {
        //     this.initials = this.username
        //         .split(' ')
        //         .map((s) => s[0])
        //         .slice(0, 2)
        //         .join('')
        //         .toUpperCase();
        // }
    }

    goToAR() {
        // ensure user still has token — auth service should handle guard; navigate to dashboard
        // Persist the active module so the menu can adapt
        try {
            localStorage.setItem('activeModule', 'account-receivable');
        } catch {}
        this.router.navigate(['/account-receivable', 'dashboard']);
    }

    goToCase() {
        try {
            localStorage.setItem('activeModule', 'case-management');
        } catch {}
        this.router.navigate(['/case-management', 'dashboard']);
    }
}
