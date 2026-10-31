import { Component, OnInit } from '@angular/core';
import { WmsService } from '../../core/services/wms.service';
import type { SiteName, UserSettings } from '../../core/models/wms.types';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../core/components/icon/icon.component';

@Component({
  selector: 'app-settings-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  templateUrl: './settings-modal.component.html',
  styleUrl: './settings-modal.component.css',
})
export class SettingsModalComponent implements OnInit {
  isOpen = false;
  activeTab = 'theme';

  profileName = 'Rajesh Sharma';
  profileEmail = 'rajesh.sharma@cfs-logistics.in';
  defaultSite: SiteName = 'CFS Bhiwandi';
  p1SlaWindow = 15;
  mqttEndpoint = 'mqtt://telemetry.cfs-bhiwandi.internal:1883';

  // Theme & Color Customizer State
  themeMode: 'white-black' | 'dark-black' | 'high-contrast' | 'custom' = 'white-black';
  primaryColor = '#000000';
  fontColor = '#000000';
  cardBgColor = '#FFFFFF';
  surfaceBgColor = '#F8FAFC';
  sidebarBgColor = '#FFFFFF';

  presetColors = ['#000000', '#0F172A', '#1E293B', '#B91C1C', '#2563EB', '#10B981', '#7C3AED', '#D97706'];
  presetFontColors = ['#000000', '#0F172A', '#1E293B', '#333333', '#4B5563', '#FFFFFF'];

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.isSettingsOpen$.subscribe((open) => (this.isOpen = open));
    this.wmsService.currentSite$.subscribe((site) => (this.defaultSite = site));
    this.wmsService.userSettings$.subscribe((settings) => {
      if (settings) {
        this.themeMode = settings.themeMode || 'white-black';
        this.primaryColor = settings.primaryColor || '#000000';
        this.fontColor = settings.fontColor || '#000000';
        this.cardBgColor = settings.cardBgColor || '#FFFFFF';
        this.surfaceBgColor = settings.surfaceBgColor || '#F8FAFC';
        this.sidebarBgColor = settings.sidebarBgColor || '#FFFFFF';
      }
    });
  }

  onSelectThemeMode(mode: 'white-black' | 'dark-black' | 'high-contrast' | 'custom'): void {
    this.themeMode = mode;
    if (mode === 'white-black') {
      this.primaryColor = '#000000';
      this.fontColor = '#000000';
      this.cardBgColor = '#FFFFFF';
      this.surfaceBgColor = '#F8FAFC';
      this.sidebarBgColor = '#FFFFFF';
    } else if (mode === 'dark-black') {
      this.primaryColor = '#FFFFFF';
      this.fontColor = '#FFFFFF';
      this.cardBgColor = '#0A0A0A';
      this.surfaceBgColor = '#050505';
      this.sidebarBgColor = '#0F0F0F';
    } else if (mode === 'high-contrast') {
      this.primaryColor = '#000000';
      this.fontColor = '#000000';
      this.cardBgColor = '#FFFFFF';
      this.surfaceBgColor = '#FFFFFF';
      this.sidebarBgColor = '#000000';
    }
    this.previewTheme();
  }

  previewTheme(): void {
    this.wmsService.applyTheme({
      ...this.wmsService.userSettings,
      themeMode: this.themeMode,
      primaryColor: this.primaryColor,
      fontColor: this.fontColor,
      cardBgColor: this.cardBgColor,
      surfaceBgColor: this.surfaceBgColor,
      sidebarBgColor: this.sidebarBgColor,
    });
  }

  onClose(): void {
    this.wmsService.setIsSettingsOpen(false);
  }

  onSave(): void {
    this.wmsService.setCurrentSite(this.defaultSite);
    this.wmsService.updateUserSettings({
      themeMode: this.themeMode,
      primaryColor: this.primaryColor,
      fontColor: this.fontColor,
      cardBgColor: this.cardBgColor,
      surfaceBgColor: this.surfaceBgColor,
      sidebarBgColor: this.sidebarBgColor,
    });
    this.onClose();
  }
}
