import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export type TaskConfirmationType = 'DONE' | 'UPDATED' | 'APPROVED' | 'REJECTED' | 'FAILED' | 'SCANNED';

export interface TaskConfirmationToast {
  id: string;
  type: TaskConfirmationType;
  title: string;
  message: string;
  detail?: string;
  timestamp: string;
  durationMs: number;
}

@Injectable({
  providedIn: 'root',
})
export class TaskConfirmationService {
  private toastsSubject = new BehaviorSubject<TaskConfirmationToast[]>([]);
  public toasts$: Observable<TaskConfirmationToast[]> = this.toastsSubject.asObservable();

  private audioCtx: AudioContext | null = null;

  constructor() {}

  get currentToasts(): TaskConfirmationToast[] {
    return this.toastsSubject.value;
  }

  notify(
    type: TaskConfirmationType,
    title: string,
    message: string,
    detail?: string,
    durationMs: number = 4500
  ): TaskConfirmationToast {
    const id = `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const newToast: TaskConfirmationToast = {
      id,
      type,
      title,
      message,
      detail,
      timestamp,
      durationMs,
    };

    // Play appropriate sound based on action type
    this.playToneForType(type);

    // Keep max 4 toasts simultaneously
    const updated = [newToast, ...this.toastsSubject.value].slice(0, 4);
    this.toastsSubject.next(updated);

    // Auto-dismiss after durationMs
    if (durationMs > 0) {
      setTimeout(() => {
        this.dismiss(id);
      }, durationMs);
    }

    return newToast;
  }

  // --- Convenience Shortcuts for Floor Operations ---

  taskDone(title: string, message: string, detail?: string): void {
    this.notify('DONE', title, message, detail);
  }

  taskUpdated(title: string, message: string, detail?: string): void {
    this.notify('UPDATED', title, message, detail);
  }

  taskApproved(title: string, message: string, detail?: string): void {
    this.notify('APPROVED', title, message, detail);
  }

  taskRejected(title: string, message: string, detail?: string): void {
    this.notify('REJECTED', title, message, detail, 5500);
  }

  taskFailed(title: string, message: string, detail?: string): void {
    this.notify('FAILED', title, message, detail, 5500);
  }

  scanned(label: string, code: string, detail?: string): void {
    this.notify('SCANNED', `Scanned: ${label}`, `[${code}] read and verified successfully.`, detail, 3500);
  }

  dismiss(id: string): void {
    const filtered = this.toastsSubject.value.filter((t) => t.id !== id);
    this.toastsSubject.next(filtered);
  }

  clearAll(): void {
    this.toastsSubject.next([]);
  }

  // --- Built-in Web Audio Feedback Synthesizer ---
  private getAudioContext(): AudioContext | null {
    try {
      if (!this.audioCtx) {
        const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtxClass) {
          this.audioCtx = new AudioCtxClass();
        }
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private playToneForType(type: TaskConfirmationType): void {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      if (type === 'SCANNED') {
        // High-pitched, crisp barcode scanner beep (880Hz, 80ms)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(950, now);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'DONE' || type === 'APPROVED') {
        // Melodic success chime (523Hz -> 659Hz -> 784Hz / C5 -> E5 -> G5)
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const start = now + idx * 0.07;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.18, start);
          gain.gain.exponentialRampToValueAtTime(0.01, start + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.22);
        });
      } else if (type === 'UPDATED') {
        // Double soft pulse (440Hz -> 587Hz)
        [440, 587.33].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const start = now + idx * 0.09;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.15, start);
          gain.gain.exponentialRampToValueAtTime(0.01, start + 0.12);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.12);
        });
      } else if (type === 'FAILED' || type === 'REJECTED') {
        // Low frequency warning / error buzz (160Hz sawtooth)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch (e) {
      // Audio playback fails gracefully if muted by browser autoplay policy
    }
  }
}

