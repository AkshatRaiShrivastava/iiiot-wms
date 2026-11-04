import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import jsQR from 'jsqr';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';

@Component({
  selector: 'app-qr-scanner',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, DialogModule, TooltipModule],
  templateUrl: './qr-scanner.component.html',
  styleUrls: ['./qr-scanner.component.scss'],
})
export class QrScannerComponent implements OnDestroy {
  @ViewChild('scannerVideo') scannerVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild('scannerCanvas') scannerCanvas?: ElementRef<HTMLCanvasElement>;

  @Input() buttonOnly = true;
  @Input() buttonClass = 'px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer';
  @Input() title = 'Warehouse QR & Barcode Scanner';
  @Input() subtitle = 'Align shelf bin tag, pallet LPN, or carton QR within the green reticle';
  @Input() tooltip = 'Scan with Device Camera';

  @Output() scanDetected = new EventEmitter<string>();

  showScannerDialog = false;
  cameraDevices: MediaDeviceInfo[] = [];
  selectedCameraId = '';
  scanIntervals = [150, 250, 500, 750];
  scanIntervalMs = 200;
  scannerStatus = '';
  scannerBooting = false;
  scannerSuccessFlash = false;
  manualCodeInput = '';

  private cameraStream: MediaStream | null = null;
  private scanTimer: ReturnType<typeof setInterval> | null = null;
  private closeScannerTimer: ReturnType<typeof setTimeout> | null = null;
  private barcodeDetector: any = null;
  private scanningFrame = false;
  private lastScanValue = '';
  private lastScanAt = 0;

  ngOnDestroy(): void {
    this.stopScanner();
  }

  openScannerDialog(): void {
    this.showScannerDialog = true;
    this.manualCodeInput = '';
    // onDialogShow will handle starting the camera once the DOM is ready
  }

  async onDialogShow(): Promise<void> {
    await this.initializeScanner();
  }

  onScannerDialogHide(): void {
    this.stopScanner();
  }

  async initializeScanner(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.scannerStatus = 'Camera API is not supported in this browser environment. Use simulated scan below.';
      return;
    }

    this.scannerBooting = true;
    this.scannerStatus = 'Connecting to camera hardware...';

    try {
      await this.startCamera();
      await this.loadCameraDevices();
      this.startScanLoop();
      this.scannerStatus = 'Laser reticle active. Point at barcode or QR code.';
    } catch (err: any) {
      console.warn('Camera initialization error:', err);
      this.scannerStatus = `Camera unavailable (${err?.name || 'Device locked or permission denied'}). Use one-click simulation below.`;
    } finally {
      this.scannerBooting = false;
    }
  }

  async restartCamera(): Promise<void> {
    this.stopScanner();
    await this.startCamera();
    this.startScanLoop();
  }

  onScanIntervalChange(): void {
    if (this.scanTimer) {
      this.startScanLoop();
    }
  }

  async onCameraChange(): Promise<void> {
    if (!this.showScannerDialog) return;
    await this.restartCamera();
  }

  private async loadCameraDevices(): Promise<void> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.cameraDevices = devices.filter((d) => d.kind === 'videoinput');
      if (!this.selectedCameraId && this.cameraDevices.length > 0) {
        const backCam = this.cameraDevices.find((d) =>
          d.label.toLowerCase().includes('back') ||
          d.label.toLowerCase().includes('environment') ||
          d.label.toLowerCase().includes('rear')
        );
        this.selectedCameraId = backCam ? backCam.deviceId : this.cameraDevices[0].deviceId;
      }
    } catch (e) {
      console.warn('enumerateDevices error:', e);
    }
  }

  private async getVideoElement(): Promise<HTMLVideoElement | null> {
    // Wait for PrimeNG p-dialog animation to mount the video element
    for (let i = 0; i < 25; i++) {
      if (this.scannerVideo?.nativeElement) {
        return this.scannerVideo.nativeElement;
      }
      await new Promise((r) => setTimeout(r, 60));
    }
    return null;
  }

  private async startCamera(): Promise<void> {
    const videoEl = await this.getVideoElement();
    if (!videoEl) {
      throw new Error('Video element not mounted in dialog.');
    }

    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach((track) => track.stop());
      this.cameraStream = null;
    }

    const constraints: MediaStreamConstraints = {
      audio: false,
      video: this.selectedCameraId
        ? { deviceId: { exact: this.selectedCameraId } }
        : { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
    };

    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch {
      // Fallback to basic video without constraints if overconstrained
      this.cameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }

    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.srcObject = this.cameraStream;
    await videoEl.play();
  }

  private startScanLoop(): void {
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
    }
    this.scanTimer = setInterval(() => {
      this.scanFrame();
    }, this.scanIntervalMs);
  }

  private async scanFrame(): Promise<void> {
    if (this.scanningFrame) return;

    const video = this.scannerVideo?.nativeElement;
    const canvas = this.scannerCanvas?.nativeElement;
    if (!video || !canvas) return;
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return;

    this.scanningFrame = true;
    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      let rawValue = '';

      // Engine 1: Native BarcodeDetector (Chrome/Edge/Android native hardware acceleration)
      const detectorCtor = (window as any).BarcodeDetector;
      if (detectorCtor) {
        if (!this.barcodeDetector) {
          try {
            this.barcodeDetector = new detectorCtor({
              formats: ['qr_code', 'code_128', 'code_39', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'data_matrix', 'itf']
            });
          } catch {
            try {
              this.barcodeDetector = new detectorCtor();
            } catch { }
          }
        }
        if (this.barcodeDetector) {
          try {
            const codes = await this.barcodeDetector.detect(canvas);
            rawValue = codes?.[0]?.rawValue ?? '';
          } catch {
            // ignore detector error and fallback to jsQR
          }
        }
      }

      // Engine 2: Fallback to jsQR
      if (!rawValue) {
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' });
        rawValue = qr?.data ?? '';
      }

      if (rawValue) {
        const now = Date.now();
        // Prevent accidental duplicate burst scans
        if (rawValue === this.lastScanValue && now - this.lastScanAt < 2000) {
          return;
        }
        this.lastScanValue = rawValue;
        this.lastScanAt = now;
        this.onQrScanned(rawValue);
      }
    } finally {
      this.scanningFrame = false;
    }
  }

  simulateScan(code: string): void {
    this.onQrScanned(code);
  }

  submitManualScan(): void {
    const code = this.manualCodeInput.trim();
    if (!code) return;
    this.manualCodeInput = '';
    this.onQrScanned(code);
  }

  private onQrScanned(rawValue: string): void {
    this.scannerSuccessFlash = true;
    this.scannerStatus = `✓ Code Scanned: ${rawValue}`;
    this.scanDetected.emit(rawValue);

    if (this.closeScannerTimer) {
      clearTimeout(this.closeScannerTimer);
    }
    this.closeScannerTimer = setTimeout(() => {
      this.showScannerDialog = false;
      this.stopScanner();
    }, 600);
  }

  closeDialog(): void { this.showScannerDialog = false; this.stopScanner(); }

  stopScanner(): void {
    if (this.closeScannerTimer) {
      clearTimeout(this.closeScannerTimer);
      this.closeScannerTimer = null;
    }
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
    }
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach((track) => track.stop());
      this.cameraStream = null;
    }
    const videoEl = this.scannerVideo?.nativeElement;
    if (videoEl) {
      videoEl.pause();
      videoEl.srcObject = null;
    }
    this.scannerSuccessFlash = false;
  }
}
