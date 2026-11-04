import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { StyleClassModule } from 'primeng/styleclass';
import { filter, Subscription } from 'rxjs';
import { AuthenticationService } from '../../_services/authentication.service';
import type { InAppNotification, UserRole } from '../../core/models/wms.types';
import { WmsService } from '../../core/services/wms.service';
import { LayoutService } from '../service/layout.service';
import { AppConfigurator } from './app.configurator';

@Component({
    selector: 'app-topbar',
    standalone: true,
    imports: [RouterModule, CommonModule, FormsModule, StyleClassModule, AppConfigurator],
    template: ` <div class="layout-topbar">
        <div class="layout-topbar-logo-container">
            <button class="layout-menu-button layout-topbar-action" (click)="layoutService.onMenuToggle()">
                <i class="pi pi-bars"></i>
            </button>
            <a class="layout-topbar-logo flex items-center gap-3 no-underline" routerLink="/dashboard">
                <img src="assets/logo.png" width="44" height="44" class="object-contain rounded-lg bg-white p-1 shadow-sm border border-slate-200 dark:border-slate-700" alt="WMS Logo">
                <div class="flex flex-col justify-center leading-tight">
                    <div class="flex items-center gap-1.5">
                        <span class="text-[10px] font-bold tracking-wider uppercase text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400 px-1.5 py-0.2 rounded">WMS v2.0</span>
                        <span class="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>LIVE</span>
                    </div>
                    <span class="font-extrabold tracking-tight text-slate-900 dark:text-white text-base">ColdChain Nexus</span>
                    <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Industrial IoT &amp; WMS Control Tower</span>
                </div>
            </a>
        </div>

        <div class="layout-topbar-actions">
            <div class="layout-config-menu">
                <button *ngIf="isRmTrackingRoute" type="button" class="layout-topbar-action" title="RM Tracking Home" (click)="goRmTrackingHome()">
                    <i class="pi pi-home"></i>
                </button>
                <button type="button" class="layout-topbar-action" (click)="toggleDarkMode()" [title]="layoutService.isDarkTheme() ? 'Switch to Light Mode' : 'Switch to Dark Mode'">
                    <i [ngClass]="{ 'pi ': true, 'pi-moon': layoutService.isDarkTheme(), 'pi-sun': !layoutService.isDarkTheme() }"></i>
                </button>

                <!-- In-App Notification Center Button & Panel -->
                <div class="relative notification-dropdown-wrapper">
                    <button
                        type="button"
                        class="layout-topbar-action relative"
                        (click)="toggleNotificationPanel($event)"
                        title="In-App Notifications"
                    >
                        <i class="pi pi-bell text-lg"></i>
                        <span
                            *ngIf="unreadNotificationCount > 0"
                            class="absolute -top-1 -right-1 flex items-center justify-center min-w-[1.25rem] h-[1.25rem] px-1 text-[10px] font-bold text-white bg-rose-600 rounded-full shadow-md ring-2 ring-white dark:ring-slate-900 animate-pulse pointer-events-none"
                        >
                            {{ unreadNotificationCount > 99 ? '99+' : unreadNotificationCount }}
                        </span>
                    </button>

                    <!-- Dropdown Flyout Panel -->
                    <div
                        *ngIf="showNotificationPanel"
                        (click)="$event.stopPropagation()"
                        class="absolute right-0 top-[3.25rem] z-50 w-[22rem] sm:w-[26rem] md:w-[30rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-scalein flex flex-col max-h-[82vh]"
                    >
                        <!-- Header -->
                        <div class="p-3.5 bg-gradient-to-r from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800/80 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                            <div class="flex items-center gap-2.5">
                                <div class="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                    <i class="pi pi-bell text-sm"></i>
                                </div>
                                <div>
                                    <div class="flex items-center gap-2">
                                        <h3 class="text-sm font-bold text-slate-900 dark:text-white m-0">Notifications</h3>
                                        <span *ngIf="unreadNotificationCount > 0" class="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                                            {{ unreadNotificationCount }} new
                                        </span>
                                    </div>
                                    <p class="text-[11px] text-slate-500 dark:text-slate-400 m-0">Operations &amp; System Alerts</p>
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    (click)="toggleBroadcastForm()"
                                    class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors flex items-center gap-1 border border-blue-200/60 dark:border-blue-800/60"
                                    title="Compose & broadcast manual alert"
                                >
                                    <i class="pi pi-megaphone text-xs"></i>
                                    <span>{{ showBroadcastForm ? 'Close' : 'Broadcast' }}</span>
                                </button>
                                <button
                                    *ngIf="unreadNotificationCount > 0"
                                    type="button"
                                    (click)="markAllAsRead($event)"
                                    class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-1"
                                    title="Mark all notifications as read"
                                >
                                    <i class="pi pi-check text-xs"></i>
                                    <span>Mark read</span>
                                </button>
                                <button
                                    type="button"
                                    (click)="closeNotificationPanel()"
                                    class="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
                                    title="Close panel"
                                >
                                    <i class="pi pi-times text-xs"></i>
                                </button>
                            </div>
                        </div>

                        <!-- Feedback Banner -->
                        <div *ngIf="broadcastSuccessMsg" class="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300">
                            <span>✅ {{ broadcastSuccessMsg }}</span>
                            <button type="button" (click)="broadcastSuccessMsg = ''" class="text-emerald-700 dark:text-emerald-300 hover:opacity-75">✕</button>
                        </div>

                        <!-- Manual Dispatch Drawer -->
                        <div *ngIf="showBroadcastForm" class="p-3.5 bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
                            <div class="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                <i class="pi pi-send text-blue-500"></i> Dispatch Operational Alert
                            </div>
                            <div class="grid grid-cols-2 gap-2 text-xs">
                                <div class="col-span-2">
                                    <input
                                        type="text"
                                        [(ngModel)]="broadcastData.title"
                                        placeholder="Alert Title (e.g. Urgent Dock Gate 2 Delay)"
                                        class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                                    />
                                </div>
                                <div class="col-span-2">
                                    <textarea
                                        rows="2"
                                        [(ngModel)]="broadcastData.message"
                                        placeholder="Message details..."
                                        class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs"
                                    ></textarea>
                                </div>
                                <div>
                                    <select [(ngModel)]="broadcastData.category" class="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs">
                                        <option value="Inbound">📦 Inbound</option>
                                        <option value="Outbound">🚛 Outbound</option>
                                        <option value="Outbound">🚛 Outbound</option>
                                        <option value="Quality">🛡️ Quality</option>
                                        <option value="Inventory">📊 Inventory</option>
                                        <option value="System">⚙️ System</option>
                                    </select>
                                </div>
                                <div>
                                    <select [(ngModel)]="broadcastData.priority" class="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs">
                                        <option value="Normal">Normal</option>
                                        <option value="High">⚠️ High</option>
                                        <option value="Critical">🚨 Critical</option>
                                        <option value="Info">ℹ️ Info</option>
                                    </select>
                                </div>
                                <div>
                                    <select [(ngModel)]="broadcastData.targetRole" class="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs">
                                        <option value="All Roles">All Roles</option>
                                        <option value="Warehouse Manager">Warehouse Manager</option>
                                        <option value="Warehouse Supervisor">Warehouse Supervisor</option>
                                        <option value="Safety Officer">Safety &amp; QC</option>
                                        <option value="Receptionist">Receptionist</option>
                                    </select>
                                </div>
                                <div>
                                    <input
                                        type="text"
                                        [(ngModel)]="broadcastData.entityId"
                                        placeholder="Entity (e.g. PO-8821)"
                                        class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs"
                                    />
                                </div>
                            </div>
                            <div class="flex items-center justify-end gap-2 pt-1">
                                <button type="button" (click)="toggleBroadcastForm()" class="px-3 py-1 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700">Cancel</button>
                                <button
                                    type="button"
                                    [disabled]="isBroadcasting || !broadcastData.title.trim() || !broadcastData.message.trim()"
                                    (click)="submitBroadcastNotification()"
                                    class="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5"
                                >
                                    <i class="pi pi-send text-xs" *ngIf="!isBroadcasting"></i>
                                    <i class="pi pi-spin pi-spinner text-xs" *ngIf="isBroadcasting"></i>
                                    <span>{{ isBroadcasting ? 'Dispatching...' : 'Dispatch' }}</span>
                                </button>
                            </div>
                        </div>

                        <!-- Filter & Search Bar -->
                        <div class="p-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-2">
                            <div class="relative">
                                <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                <input
                                    type="text"
                                    [(ngModel)]="notificationSearchQuery"
                                    placeholder="Search by PO, ASN, GRN, or keyword..."
                                    class="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                                <button
                                    *ngIf="notificationSearchQuery"
                                    type="button"
                                    (click)="notificationSearchQuery = ''"
                                    class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                                >✕</button>
                            </div>

                            <!-- Tabs -->
                            <div class="flex items-center gap-1 overflow-x-auto pb-0.5">
                                <button
                                    type="button"
                                    (click)="setFilterTab('UNREAD')"
                                    [ngClass]="selectedFilterTab === 'UNREAD' ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'"
                                    class="px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap transition-colors"
                                >
                                    Unread ({{ unreadNotificationCount }})
                                </button>
                                <button
                                    type="button"
                                    (click)="setFilterTab('ALL')"
                                    [ngClass]="selectedFilterTab === 'ALL' ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'"
                                    class="px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap transition-colors"
                                >
                                    All ({{ inAppNotifications.length }})
                                </button>
                                <button
                                    type="button"
                                    (click)="setFilterTab('OUTBOUND')"
                                    [ngClass]="selectedFilterTab === 'OUTBOUND' ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'"
                                    class="px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap transition-colors"
                                >
                                    🚛 Outbound
                                </button>
                                <button
                                    type="button"
                                    (click)="setFilterTab('INBOUND')"
                                    [ngClass]="selectedFilterTab === 'INBOUND' ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'"
                                    class="px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap transition-colors"
                                >
                                    📦 Inbound
                                </button>
                                <button
                                    type="button"
                                    (click)="setFilterTab('QUALITY')"
                                    [ngClass]="selectedFilterTab === 'QUALITY' ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'"
                                    class="px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap transition-colors"
                                >
                                    🛡️ Quality
                                </button>
                            </div>
                        </div>

                        <!-- Notification List Body -->
                        <div class="overflow-y-auto max-h-80 divide-y divide-slate-100 dark:divide-slate-800">
                            <div *ngIf="filteredNotifications.length === 0" class="py-10 px-4 text-center">
                                <div class="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-2">
                                    <i class="pi pi-bell-slash text-lg"></i>
                                </div>
                                <p class="text-xs font-semibold text-slate-600 dark:text-slate-300 m-0">No notifications found</p>
                                <p class="text-[11px] text-slate-400 mt-1 m-0">You're caught up with all operational alerts.</p>
                            </div>

                            <div
                                *ngFor="let notif of filteredNotifications"
                                (click)="onNotificationClick(notif)"
                                class="p-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group flex gap-3 relative"
                                [ngClass]="{ 'bg-blue-50/30 dark:bg-blue-950/20': !notif.isRead }"
                            >
                                <!-- Priority Stripe -->
                                <div
                                    class="absolute left-0 top-2 bottom-2 w-1 rounded-r"
                                    [ngClass]="{
                                        'bg-red-500': notif.priority === 'Critical',
                                        'bg-amber-500': notif.priority === 'High',
                                        'bg-blue-500': notif.priority === 'Normal' || !notif.priority,
                                        'bg-slate-300': notif.priority === 'Info'
                                    }"
                                ></div>

                                <!-- Icon -->
                                <div
                                    class="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center text-sm shadow-sm"
                                    [ngClass]="{
                                        'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300': notif.category === 'Inbound' || !notif.category,
                                        'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300': notif.category === 'Outbound',
                                        'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300': notif.category === 'Quality',
                                        'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300': notif.category === 'Inventory',
                                        'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300': notif.category === 'System'
                                    }"
                                >
                                    <span *ngIf="notif.category === 'Inbound'">📦</span>
                                    <span *ngIf="notif.category === 'Outbound'">🚛</span>
                                    <span *ngIf="notif.category === 'Quality'">🛡️</span>
                                    <span *ngIf="notif.category === 'Inventory'">📊</span>
                                    <span *ngIf="notif.category === 'System'">⚙️</span>
                                    <span *ngIf="notif.category !== 'Inbound' && notif.category !== 'Outbound' && notif.category !== 'Quality' && notif.category !== 'Inventory' && notif.category !== 'System'">🔔</span>
                                </div>

                                <!-- Content -->
                                <div class="flex-1 min-w-0">
                                    <div class="flex items-start justify-between gap-2">
                                        <div class="flex items-center gap-1.5 min-w-0">
                                            <span class="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{{ notif.title }}</span>
                                            <span *ngIf="!notif.isRead" class="w-1.5 h-1.5 rounded-full bg-blue-600 flex-shrink-0"></span>
                                        </div>
                                        <span class="text-[10px] text-slate-400 whitespace-nowrap">{{ notif.createdDate || notif.createdAt || 'Just now' }}</span>
                                    </div>

                                    <p class="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed m-0">{{ notif.message }}</p>

                                    <div class="flex items-center justify-between mt-2 pt-1 border-t border-slate-100/80 dark:border-slate-800/80">
                                        <div class="flex items-center gap-1.5 flex-wrap">
                                            <span *ngIf="notif.entityId" class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                                🏷️ {{ notif.entityId }}
                                            </span>
                                            <span *ngIf="notif.priority" class="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider"
                                                [ngClass]="{
                                                    'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400': notif.priority === 'Critical',
                                                    'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400': notif.priority === 'High',
                                                    'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400': notif.priority === 'Normal' || notif.priority === 'Info'
                                                }"
                                            >
                                                {{ notif.priority }}
                                            </span>
                                        </div>

                                        <div class="flex items-center gap-1.5">
                                            <button
                                                *ngIf="!notif.isRead"
                                                type="button"
                                                (click)="markAsRead(notif, $event)"
                                                class="text-[10px] font-semibold text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1"
                                                title="Mark as read"
                                            >
                                                <i class="pi pi-check text-[9px]"></i> Mark read
                                            </button>
                                            <button
                                                type="button"
                                                (click)="onNotificationClick(notif); $event.stopPropagation()"
                                                class="text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform bg-transparent border-none cursor-pointer p-0"
                                                title="Open screen"
                                            >
                                                <span>Open</span> <i class="pi pi-arrow-right text-[9px]"></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Footer -->
                        <div class="p-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                            <span class="text-[11px] text-slate-400">Site: <strong class="text-slate-700 dark:text-slate-300">{{ currentSite }}</strong></span>
                            <a routerLink="/alerts" (click)="closeNotificationPanel()" class="text-blue-600 dark:text-blue-400 font-semibold hover:underline flex items-center gap-1 text-[11px] no-underline">
                                Alerts Center <i class="pi pi-external-link text-[10px]"></i>
                            </a>
                        </div>
                    </div>
                </div>

                <div class="relative">
                    <button
                        type="button"
                        class="layout-topbar-action layout-topbar-action-highlight"
                        pStyleClass="@next"
                        enterFromClass="hidden"
                        enterActiveClass="animate-scalein"
                        leaveToClass="hidden"
                        leaveActiveClass="animate-fadeout"
                        [hideOnOutsideClick]="true"
                        title="Theme &amp; Palette Configurator"
                    >
                        <i class="pi pi-palette"></i>
                    </button>
                    <app-configurator class="hidden absolute top-[3.25rem] right-0 w-80 p-5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl origin-top block" />
                </div>
            </div>

            <button class="layout-topbar-menu-button layout-topbar-action lg:hidden" pStyleClass="@next" enterFromClass="hidden" enterActiveClass="animate-scalein" leaveToClass="hidden" leaveActiveClass="animate-fadeout" [hideOnOutsideClick]="true">
                <i class="pi pi-ellipsis-v"></i>
            </button>

            <div class="layout-topbar-menu hidden lg:block">
                <div class="layout-topbar-menu-content">

                    <div class="relative">
                        <!-- Trigger button -->
                        <button
                            type="button"
                            class="layout-topbar-action flex items-center gap-2 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-150"
                            pStyleClass="@next"
                            enterFromClass="hidden"
                            enterActiveClass="animate-scalein"
                            leaveToClass="hidden"
                            leaveActiveClass="animate-fadeout"
                            [hideOnOutsideClick]="true"
                        >
                            <div class="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0 select-none shadow-sm">
                                {{ getUserInitials() }}
                            </div>
                            <div class="hidden xl:flex flex-col items-start leading-tight text-left">
                                <span class="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[120px]">{{ currentUser?.name || 'WMS User' }}</span>
                                <span class="text-[10px] font-medium text-slate-400 dark:text-slate-500 capitalize">{{ currentUser?.role || 'Operator' }}</span>
                            </div>
                        </button>

                        <!-- Dropdown card -->
                        <div class="hidden absolute right-0 top-full mt-2 z-50 w-72 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">

                            <!-- Profile header -->
                            <div class="px-4 py-4 bg-gradient-to-br from-slate-50 to-white dark:from-slate-800 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800">
                                <div class="flex items-center gap-3">
                                    <div class="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0 shadow-md">
                                        {{ getUserInitials() }}
                                    </div>
                                    <div class="flex flex-col min-w-0">
                                        <span class="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{{ currentUser?.name || 'WMS User' }}</span>
                                        <span class="text-xs text-slate-400 dark:text-slate-400 truncate mt-0.5">{{ currentUser?.emailId || currentUser?.role || '' }}</span>
                                        <span class="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 w-fit">
                                            {{ currentUser?.role || 'Operator' }}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <!-- Role Switcher for Testing & Pair Programming -->
                            <div class="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
                                <label class="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                                    Switch Role (Dynamic RBAC Menu)
                                </label>
                                <select class="w-full text-xs py-1.5 px-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        [ngModel]="currentUser?.role || 'Administrator'"
                                        (ngModelChange)="onRoleSwitch($event)">
                                    <option *ngFor="let r of availableRoles" [value]="r">{{ r }}</option>
                                </select>
                            </div>

                            <!-- Menu items -->
                            <div class="p-2 space-y-1">
                                <a routerLink="/master/passcode"
                                   class="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer no-underline text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all duration-150 group">
                                    <span class="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 group-hover:bg-blue-100 transition-colors duration-150">
                                        <i class="pi pi-cog text-blue-600 dark:text-blue-400 text-sm"></i>
                                    </span>
                                    <div class="flex flex-col leading-tight">
                                        <span class="text-sm font-medium text-slate-800 dark:text-slate-100">Account &amp; Settings</span>
                                        <span class="text-xs text-slate-400">Manage your profile</span>
                                    </div>
                                    <i class="pi pi-angle-right text-xs text-slate-300 dark:text-slate-600 ml-auto"></i>
                                </a>

                                <div class="mx-1 my-1 border-t border-slate-100 dark:border-slate-800"></div>

                                <button type="button"
                                    class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer bg-transparent border-none text-left hover:bg-red-50 dark:hover:bg-red-950/30 transition-all duration-150 group"
                                    (click)="logout()">
                                    <span class="flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 dark:bg-red-950/50 group-hover:bg-red-100 dark:group-hover:bg-red-900/50 transition-colors duration-150">
                                        <i class="pi pi-sign-out text-red-500 text-sm"></i>
                                    </span>
                                    <div class="flex flex-col leading-tight">
                                        <span class="text-sm font-medium text-red-500">Sign Out</span>
                                        <span class="text-xs text-red-400 dark:text-red-300">End your session</span>
                                    </div>
                                </button>
                            </div>

                        </div>
                    </div>

                </div>
            </div>
        </div>
    </div>`
})
export class AppTopbar implements OnInit, OnDestroy {
    items!: MenuItem[];
    currentUser: any = null;
    isRmTrackingRoute = false;
    currentSite = 'CFS Bhiwandi';

    // In-App Notification Center State
    inAppNotifications: InAppNotification[] = [];
    unreadNotificationCount = 0;
    showNotificationPanel = false;
    selectedFilterTab: 'UNREAD' | 'INBOUND' | 'OUTBOUND' | 'QUALITY' | 'ALL' = 'UNREAD';
    notificationSearchQuery = '';

    // Manual Operational Broadcast Dispatcher
    showBroadcastForm = false;
    broadcastSuccessMsg = '';
    isBroadcasting = false;
    broadcastData = {
        title: '',
        message: '',
        category: 'Inbound' as 'Inbound' | 'Quality' | 'Inventory' | 'Outbound' | 'System',
        notificationType: 'PO_APPROVED',
        priority: 'Normal' as 'Normal' | 'High' | 'Critical' | 'Info',
        targetRole: 'All Roles',
        targetSite: 'CFS Bhiwandi',
        entityId: '',
    };

    private routeSub?: Subscription;
    private notifSub?: Subscription;
    private unreadSub?: Subscription;
    private siteSub?: Subscription;

    constructor(
        public layoutService: LayoutService,
        private authService: AuthenticationService,
        private router: Router,
        private wmsService: WmsService
    ) {}

    ngOnInit() {
        this.currentUser = this.authService.currentUserValue;
        this.isRmTrackingRoute = this.router.url.startsWith('/rm-tracking');
        this.routeSub = this.router.events
            .pipe(filter((event) => event instanceof NavigationEnd))
            .subscribe(() => {
                this.isRmTrackingRoute = this.router.url.startsWith('/rm-tracking');
            });

        // In-App Notification Streams
        this.notifSub = this.wmsService.inAppNotifications$.subscribe((list) => {
            this.inAppNotifications = list || [];
        });
        this.unreadSub = this.wmsService.unreadInAppCount$.subscribe((count) => {
            this.unreadNotificationCount = count || 0;
        });
        this.siteSub = this.wmsService.currentSite$.subscribe((site) => {
            if (site) {
                this.currentSite = site;
                this.broadcastData.targetSite = site;
            }
        });
    }

    ngOnDestroy() {
        this.routeSub?.unsubscribe();
        this.notifSub?.unsubscribe();
        this.unreadSub?.unsubscribe();
        this.siteSub?.unsubscribe();
    }

    toggleDarkMode() {
        this.layoutService.layoutConfig.update((state) => ({ ...state, darkTheme: !state.darkTheme }));
    }

    availableRoles: UserRole[] = [
        'Administrator',
        'Corporate',
        'Warehouse Manager',
        'Warehouse Supervisor',
        'Pick Operator',
        'Safety Officer',
        'Receptionist',
        'Driver'
    ];

    onRoleSwitch(role: UserRole): void {
        this.wmsService.setCurrentRole(role);
    }

    getUserInitials(): string {
        const name = this.currentUser?.name ?? '';
        return name.substring(0, 2).toUpperCase();
    }

    goRmTrackingHome() {
        this.router.navigate(['/rm-tracking']);
    }

    logout() {
        this.authService.logout();
        this.router.navigate(['/auth/login']);
    }

    // In-App Notification Methods
    toggleNotificationPanel(event?: Event) {
        if (event) {
            event.stopPropagation();
        }
        this.showNotificationPanel = !this.showNotificationPanel;
        if (this.showNotificationPanel) {
            this.wmsService.fetchInAppNotifications();
            this.selectedFilterTab = 'UNREAD';
            this.broadcastSuccessMsg = '';
        }
    }

    closeNotificationPanel() {
        this.showNotificationPanel = false;
        this.showBroadcastForm = false;
        this.broadcastSuccessMsg = '';
    }

    setFilterTab(tab: 'UNREAD' | 'INBOUND' | 'OUTBOUND' | 'QUALITY' | 'ALL') {
        this.selectedFilterTab = tab;
    }

    toggleBroadcastForm() {
        this.showBroadcastForm = !this.showBroadcastForm;
        this.broadcastSuccessMsg = '';
    }

    get filteredNotifications(): InAppNotification[] {
        let list = this.inAppNotifications;
        if (this.selectedFilterTab === 'UNREAD') {
            list = list.filter((n) => !n.isRead);
        } else if (this.selectedFilterTab === 'OUTBOUND') {
            list = list.filter((n) => n.category === 'Outbound');
        } else if (this.selectedFilterTab === 'INBOUND') {
            list = list.filter((n) => n.category === 'Inbound');
        } else if (this.selectedFilterTab === 'QUALITY') {
            list = list.filter((n) => n.category === 'Quality');
        }

        if (this.notificationSearchQuery.trim()) {
            const q = this.notificationSearchQuery.toLowerCase().trim();
            list = list.filter(
                (n) =>
                    n.title?.toLowerCase().includes(q) ||
                    n.message?.toLowerCase().includes(q) ||
                    n.entityId?.toLowerCase().includes(q) ||
                    n.category?.toLowerCase().includes(q) ||
                    n.priority?.toLowerCase().includes(q) ||
                    n.notificationType?.toLowerCase().includes(q)
            );
        }
        return list;
    }

    async markAsRead(notification: InAppNotification, event?: Event): Promise<void> {
        if (event) event.stopPropagation();
        await this.wmsService.markInAppNotificationAsRead(notification.id);
    }

    async markAllAsRead(event?: Event): Promise<void> {
        if (event) event.stopPropagation();
        await this.wmsService.markAllInAppNotificationsAsRead();
    }

    onNotificationClick(notification: InAppNotification): void {
        if (!notification.isRead) {
            this.wmsService.markInAppNotificationAsRead(notification.id);
        }

        const type = (notification.notificationType || '').toUpperCase();
        const entity = (notification.entityType || '').toLowerCase();
        const actionUrl = notification.actionUrl || '';
        const category = (notification.category || '').toLowerCase();
        const title = (notification.title || '').toLowerCase();
        const entityId = (notification.entityId || '').toUpperCase();

        let targetRoute = '/alerts';
        let targetModuleId = 14;

        if (actionUrl && actionUrl.startsWith('/')) {
            targetRoute = actionUrl;
            if (actionUrl.includes('po')) targetModuleId = 25;
            else if (actionUrl.includes('asn')) targetModuleId = 27;
            else if (actionUrl.includes('grn')) targetModuleId = 3;
            else if (actionUrl.includes('putaway')) targetModuleId = 4;
            else if (actionUrl.includes('qc')) targetModuleId = 26;
            else if (actionUrl.includes('inventory')) targetModuleId = 7;
            else if (actionUrl.includes('dock')) targetModuleId = 2;
            else if (actionUrl.includes('order-creation')) targetModuleId = 28;
            else if (actionUrl.includes('wave')) targetModuleId = 29;
            else if (actionUrl.includes('picking') || actionUrl.includes('packing')) targetModuleId = 30;
            else if (actionUrl.includes('order-creation')) targetModuleId = 28;
            else if (actionUrl.includes('wave')) targetModuleId = 29;
            else if (actionUrl.includes('picking') || actionUrl.includes('packing')) targetModuleId = 30;
            else if (actionUrl.includes('dispatch') || actionUrl.includes('yard')) targetModuleId = 5;
        } else if (type.startsWith('PO_') || entity.includes('purchaseorder') || entity.includes('po') || entityId.startsWith('PO') || title.includes('purchase order') || title.includes('po ')) {
            targetRoute = '/po-creation';
            targetModuleId = 25;
        } else if (type.startsWith('ASN_') || entity.includes('asn') || entityId.startsWith('ASN') || title.includes('asn')) {
            targetRoute = '/asn-management';
            targetModuleId = 27;
        } else if (type.startsWith('GRN_') || entity.includes('grn') || entityId.startsWith('GRN') || title.includes('grn')) {
            targetRoute = '/inbound-grn';
            targetModuleId = 3;
        } else if (type.startsWith('PUTAWAY') || entity.includes('putaway') || title.includes('putaway')) {
            targetRoute = '/putaway';
            targetModuleId = 4;
        } else if (category === 'quality' || entity.includes('qc') || type.startsWith('QC_') || title.includes('quality') || title.includes('qc')) {
            targetRoute = '/qc-inspection';
            targetModuleId = 26;
        } else if (category === 'inventory' || entity.includes('inventory') || entity.includes('bin') || title.includes('inventory')) {
            targetRoute = '/inventory';
            targetModuleId = 7;
        } else if (type.startsWith('DOCK') || title.includes('dock') || title.includes('appointment')) {
            targetRoute = '/dock-calendar';
            targetModuleId = 2;
        } else if (type.startsWith('ORDER_') || title.includes('order')) {
            targetRoute = '/order-creation';
            targetModuleId = 28;
        } else if (type.startsWith('WAVE_') || type.startsWith('TRIP_') || title.includes('wave') || title.includes('trip')) {
            targetRoute = '/order-wave';
            targetModuleId = 29;
        } else if (type.startsWith('PICK_') || type.startsWith('CARTON_') || type.startsWith('SHORT_PICK') || title.includes('pick') || title.includes('pack')) {
            targetRoute = '/picking-packing';
            targetModuleId = 30;
        } else if (category === 'outbound' || type.startsWith('DISPATCH') || type.startsWith('SHIPMENT') || title.includes('dispatch') || title.includes('yard') || title.includes('gate out')) {
            targetRoute = '/dispatch-yard';
            targetModuleId = 5;
        }

        this.wmsService.setActiveModuleId(targetModuleId);
        this.router.navigate([targetRoute]);
        this.closeNotificationPanel();
    }

    async submitBroadcastNotification(): Promise<void> {
        if (!this.broadcastData.title.trim() || !this.broadcastData.message.trim()) return;

        this.isBroadcasting = true;
        try {
            await this.wmsService.triggerInAppNotification({
                title: this.broadcastData.title.trim(),
                message: this.broadcastData.message.trim(),
                category: this.broadcastData.category,
                notificationType: this.broadcastData.notificationType,
                priority: this.broadcastData.priority,
                targetRole: this.broadcastData.targetRole === 'All Roles' ? undefined : this.broadcastData.targetRole,
                targetSite: this.broadcastData.targetSite || this.currentSite,
                entityId: this.broadcastData.entityId.trim() || undefined,
                entityType: this.broadcastData.category === 'Inbound' ? 'InboundOps' : 'SystemOps',
            });

            this.broadcastSuccessMsg = 'Broadcast dispatched successfully to ' + (this.broadcastData.targetSite || this.currentSite);
            this.broadcastData.title = '';
            this.broadcastData.message = '';
            this.broadcastData.entityId = '';
            this.showBroadcastForm = false;
        } catch (err: any) {
            console.error('Failed to broadcast notification', err);
        } finally {
            this.isBroadcasting = false;
        }
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {
        const target = event.target as HTMLElement;
        if (!target.closest('.notification-dropdown-wrapper')) {
            this.showNotificationPanel = false;
        }
    }
}

