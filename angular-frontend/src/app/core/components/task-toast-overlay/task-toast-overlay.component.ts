import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { TaskConfirmationService, TaskConfirmationToast, TaskConfirmationType } from '../../services/task-confirmation.service';

@Component({
  selector: 'app-task-toast-overlay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="toasts.length > 0"
      class="fixed top-5 right-5 z-[99999] flex flex-col gap-2.5 pointer-events-none max-w-sm sm:max-w-md w-full px-3"
      aria-live="polite"
    >
      <div
        *ngFor="let toast of toasts; trackBy: trackById"
        class="pointer-events-auto transform transition-all duration-300 ease-out shadow-2xl rounded-2xl border p-3.5 flex items-start gap-3 backdrop-blur-md animate-scalein group relative"
        [ngClass]="getContainerClasses(toast.type)"
      >
        <!-- Icon Badge -->
        <div
          class="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center text-base shadow-sm font-bold"
          [ngClass]="getIconClasses(toast.type)"
        >
          <span *ngIf="toast.type === 'DONE'">✅</span>
          <span *ngIf="toast.type === 'APPROVED'">🛡️</span>
          <span *ngIf="toast.type === 'UPDATED'">🔄</span>
          <span *ngIf="toast.type === 'SCANNED'">📷</span>
          <span *ngIf="toast.type === 'FAILED'">⚠️</span>
          <span *ngIf="toast.type === 'REJECTED'">⛔</span>
        </div>

        <!-- Text Content -->
        <div class="flex-1 min-w-0 pr-5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5"
                  [ngClass]="getTitleClasses(toast.type)">
              <span class="w-1.5 h-1.5 rounded-full animate-ping" [ngClass]="getDotClasses(toast.type)"></span>
              {{ getBadgePrefix(toast.type) }}
            </span>
            <span class="text-[10px] opacity-60 font-mono">{{ toast.timestamp }}</span>
          </div>

          <h4 class="text-xs font-bold text-slate-800 dark:text-slate-100 m-0 mt-0.5 truncate">
            {{ toast.title }}
          </h4>

          <p class="text-xs text-slate-600 dark:text-slate-300 m-0 mt-0.5 leading-snug break-words">
            {{ toast.message }}
          </p>

          <p *ngIf="toast.detail" class="text-[11px] opacity-75 m-0 mt-1 italic font-sans text-slate-500 dark:text-slate-400">
            ℹ️ {{ toast.detail }}
          </p>
        </div>

        <!-- Dismiss Button -->
        <button
          type="button"
          (click)="dismiss(toast.id)"
          class="absolute top-2.5 right-2.5 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          title="Dismiss"
        >
          ✕
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class TaskToastOverlayComponent implements OnInit, OnDestroy {
  toasts: TaskConfirmationToast[] = [];
  private sub?: Subscription;

  constructor(private confirmationService: TaskConfirmationService) {}

  ngOnInit(): void {
    this.sub = this.confirmationService.toasts$.subscribe((list) => {
      this.toasts = list || [];
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  trackById(_index: number, item: TaskConfirmationToast): string {
    return item.id;
  }

  dismiss(id: string): void {
    this.confirmationService.dismiss(id);
  }

  getBadgePrefix(type: TaskConfirmationType): string {
    switch (type) {
      case 'DONE':
        return 'Task Completed';
      case 'APPROVED':
        return 'Task Approved';
      case 'UPDATED':
        return 'Task Updated';
      case 'SCANNED':
        return 'Barcode Verified';
      case 'FAILED':
        return 'Issue / Discrepancy';
      case 'REJECTED':
        return 'Task Rejected';
    }
  }

  getContainerClasses(type: TaskConfirmationType): string {
    switch (type) {
      case 'DONE':
        return 'bg-emerald-50/95 dark:bg-emerald-950/90 border-emerald-400 dark:border-emerald-700 text-emerald-950 dark:text-emerald-50 shadow-emerald-500/10';
      case 'APPROVED':
        return 'bg-teal-50/95 dark:bg-teal-950/90 border-teal-400 dark:border-teal-700 text-teal-950 dark:text-teal-50 shadow-teal-500/10';
      case 'UPDATED':
        return 'bg-blue-50/95 dark:bg-blue-950/90 border-blue-400 dark:border-blue-700 text-blue-950 dark:text-blue-50 shadow-blue-500/10';
      case 'SCANNED':
        return 'bg-indigo-50/95 dark:bg-indigo-950/90 border-indigo-400 dark:border-indigo-700 text-indigo-950 dark:text-indigo-50 shadow-indigo-500/10';
      case 'FAILED':
        return 'bg-amber-50/95 dark:bg-amber-950/90 border-amber-400 dark:border-amber-700 text-amber-950 dark:text-amber-50 shadow-amber-500/10';
      case 'REJECTED':
        return 'bg-rose-50/95 dark:bg-rose-950/90 border-rose-400 dark:border-rose-700 text-rose-950 dark:text-rose-50 shadow-rose-500/10';
    }
  }

  getIconClasses(type: TaskConfirmationType): string {
    switch (type) {
      case 'DONE':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/80 dark:text-emerald-200';
      case 'APPROVED':
        return 'bg-teal-100 text-teal-800 dark:bg-teal-900/80 dark:text-teal-200';
      case 'UPDATED':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/80 dark:text-blue-200';
      case 'SCANNED':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/80 dark:text-indigo-200';
      case 'FAILED':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/80 dark:text-amber-200';
      case 'REJECTED':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-900/80 dark:text-rose-200';
    }
  }

  getTitleClasses(type: TaskConfirmationType): string {
    switch (type) {
      case 'DONE':
        return 'text-emerald-700 dark:text-emerald-300';
      case 'APPROVED':
        return 'text-teal-700 dark:text-teal-300';
      case 'UPDATED':
        return 'text-blue-700 dark:text-blue-300';
      case 'SCANNED':
        return 'text-indigo-700 dark:text-indigo-300';
      case 'FAILED':
        return 'text-amber-700 dark:text-amber-300';
      case 'REJECTED':
        return 'text-rose-700 dark:text-rose-300';
    }
  }

  getDotClasses(type: TaskConfirmationType): string {
    switch (type) {
      case 'DONE':
        return 'bg-emerald-500';
      case 'APPROVED':
        return 'bg-teal-500';
      case 'UPDATED':
        return 'bg-blue-500';
      case 'SCANNED':
        return 'bg-indigo-500';
      case 'FAILED':
        return 'bg-amber-500';
      case 'REJECTED':
        return 'bg-rose-500';
    }
  }
}

