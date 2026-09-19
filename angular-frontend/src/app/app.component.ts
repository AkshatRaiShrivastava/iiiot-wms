import { Component, OnInit } from '@angular/core';
import { WmsService } from './core/services/wms.service';

@Component({
  selector: 'app-root',
  standalone: false,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit {
  isAuthenticated = false;
  activeModuleId = 1;

  constructor(private wmsService: WmsService) {}

  ngOnInit(): void {
    this.wmsService.isAuthenticated$.subscribe((auth) => (this.isAuthenticated = auth));
    this.wmsService.activeModuleId$.subscribe((id) => (this.activeModuleId = id));
  }
}
