import { Injectable } from '@angular/core';
import type {
  WmsTaskTypeRule,
  ShortPickResultDto,
  CartonizationResult,
  WmsCrossdockRule,
  CrossdockEvaluateRequestDto,
  CrossdockEvaluateResultDto,
  WmsPickingStrategy,
  WmsTrip,
  WmsTripStop,
  TripConsolidationRequestDto,
  TripDockAssignRequestDto,
  WmsComplianceLabelRule,
  ComplianceLabelRenderRequestDto,
  ComplianceLabelRenderResultDto,
  WmsOutboundCallbackLog,
  WmsPickingRule,
  WmsStrategyAssignment,
  PickingRuleSimulateRequestDto,
  PickingRuleSimulateResultDto,
  WmsContainerLoadRelationship,
  WmsCartonGroup,
  WmsCartonizationRule,
  WmsCartonBoxMaster,
  MobilePackRequestDto,
  MobileUnpackRequestDto,
  MobileSplitRequestDto,
  MobileBulkPackRequestDto,
  MobilePackingResponseDto,
  PackStationChecklistDto,
  AdminPipelineOrder,
  AdminOrderTimelineEvent,
  AdminOrderHoldRequest,
  AdminOrderPriorityRequest,
  AdminOrderBatchRequest,
  AdminOrderBatchResult,
  SplitOrderDeliveryRequestDto,
  SplitOrderDeliveryResultDto,
  WmsTransactionReason,
  WmsRaInterfaceLine,
  AutoInvoiceSummary,
  EzShipRequest,
  ShortShipRequest,
  ShortShipResult,
  DockLpnDamageRequest,
  LpnDamageResult,
  AutoInvoiceBatchResult
} from '../models/wms.types';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private get backendUrl(): string {
    const host = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';
    return 'http://' + host + ':8082/api/v1';
  }

  private getHeaders(extraHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...extraHeaders,
    };
    try {
      const storedUser = localStorage.getItem('currentUser') || sessionStorage.getItem('currentUser') || localStorage.getItem('wms_user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        if (parsed.role) headers['X-User-Role'] = parsed.role;
        if (parsed.id || parsed.username) headers['X-User-Id'] = String(parsed.id || parsed.username);
      } else {
        const role = localStorage.getItem('user_role') || sessionStorage.getItem('user_role') || 'Administrator';
        headers['X-User-Role'] = role;
        headers['X-User-Id'] = localStorage.getItem('user_id') || 'usr-01';
      }
    } catch {
      headers['X-User-Role'] = 'Administrator';
    }
    return headers;
  }

  async fetchApiData<T>(endpoint: string, fallbackData: T): Promise<T> {
    try {
      const response = await fetch(`${this.backendUrl}/${endpoint}`, {
        headers: this.getHeaders(),
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data !== undefined ? result.data : result) as T;
      }
      throw new Error(`API server returned HTTP ${response.status}`);
    } catch (error) {
      console.warn(`REST Backend unreachable at ${endpoint}. Returning empty state.`, error);
      return fallbackData;
    }
  }

  async createApiRecord<T>(endpoint: string, payload: any): Promise<T | null> {
    try {
      const response = await fetch(`${this.backendUrl}/${endpoint}`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('POST failed');
      const result = await response.json();
      return (result.data !== undefined ? result.data : result) as T;
    } catch (error) {
      console.warn(`POST to ${this.backendUrl}/${endpoint} failed. Updated in memory.`, error);
      return null;
    }
  }

  async updateApiRecord<T>(endpoint: string, id: string | number, payload: any): Promise<T | null> {
    try {
      const response = await fetch(`${this.backendUrl}/${endpoint}/${id}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('PUT failed');
      const result = await response.json();
      return (result.data !== undefined ? result.data : result) as T;
    } catch (error) {
      console.warn(`PUT to ${this.backendUrl}/${endpoint}/${id} failed. Updated in memory.`, error);
      return null;
    }
  }

  async deleteApiRecord(endpoint: string, id: string | number): Promise<boolean> {
    try {
      const response = await fetch(`${this.backendUrl}/${endpoint}/${id}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });
      return response.ok;
    } catch (error) {
      console.warn(`DELETE to ${this.backendUrl}/${endpoint}/${id} failed. Removed in memory.`, error);
      return false;
    }
  }

  async generateBackendLpns(
    facilityCode: string = 'BHW',
    containerType: string = 'PLT',
    storageSubtype: string = 'FZ',
    count: number = 1
  ): Promise<string[]> {
    try {
      const response = await fetch(
        `${this.backendUrl}/grnPalletLpns/generate-lpn?facilityCode=${encodeURIComponent(
          facilityCode
        )}&containerType=${encodeURIComponent(containerType)}&storageSubtype=${encodeURIComponent(
          storageSubtype
        )}&count=${count}`
      );
      if (response.ok) {
        const result = await response.json();
        if (result.lpns && Array.isArray(result.lpns)) {
          return result.lpns;
        }
      }
      throw new Error(`API returned HTTP ${response.status}`);
    } catch (err) {
      console.warn('Backend LPN generation failed, using rule-formatted fallback', err);
      const year = new Date().getFullYear();
      const prefix = facilityCode.startsWith('LPN-') ? facilityCode : `LPN-${facilityCode}`;
      const fallbackList: string[] = [];
      for (let i = 0; i < count; i++) {
        const seq = String(100 + i + 1).padStart(6, '0');
        fallbackList.push(`${prefix}-${year}-${seq}-${containerType}-${storageSubtype}`);
      }
      return fallbackList;
    }
  }

  async previewLpnRule(
    facilityCode: string = 'BHW',
    containerType: string = 'PLT',
    storageSubtype: string = 'FZ'
  ): Promise<any> {
    try {
      const response = await fetch(
        `${this.backendUrl}/grnPalletLpns/preview-rule?facilityCode=${encodeURIComponent(
          facilityCode
        )}&containerType=${encodeURIComponent(containerType)}&storageSubtype=${encodeURIComponent(
          storageSubtype
        )}`
      );
      if (response.ok) {
        const result = await response.json();
        return result.data || result;
      }
      return null;
    } catch (err) {
      console.warn('LPN Preview failed', err);
      return null;
    }
  }

  async suggestBin(payload: {
    skuCode?: string;
    unitLength?: number;
    unitWidth?: number;
    unitHeight?: number;
    unitWeightKg?: number;
    unitVolume?: number;
    qty?: number;
    targetZone?: string;
    disposition?: string;
    strategyDirective?: string;
  }): Promise<{
    success: boolean;
    suggestedBin?: string;
    binDetails?: any;
    alternativeBins?: any[];
    reason?: string;
    message?: string;
  }> {
    try {
      const response = await fetch(`${this.backendUrl}/location-master/suggest-bins`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (err) {
      console.warn('Suggest bin API call failed', err);
    }
    return { success: false, reason: 'Failed to connect to location master service' };
  }

  async validateBinFit(payload: {
    binCode: string;
    unitLength?: number;
    unitWidth?: number;
    unitHeight?: number;
    unitWeightKg?: number;
    unitVolume?: number;
    qty: number;
    totalVolume?: number;
    totalWeightKg?: number;
  }): Promise<{
    fits: boolean;
    reason?: string;
    binCode?: string;
    availableCapacityUnits?: number;
    binVolumeM3?: number;
    binMaxWeightKg?: number;
    utilizedVolumePct?: number;
    utilizedWeightPct?: number;
  }> {
    try {
      const response = await fetch(`${this.backendUrl}/location-master/validate-bin-fit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (err) {
      console.warn('Validate bin fit API call failed', err);
    }
    return { fits: false, reason: 'Failed to connect to location master service' };
  }

  // --- Email & Notification Gateway Methods ---

  async sendPoEmail(poId: string, recipientEmail?: string): Promise<{ success: boolean; message: string; durationMs?: number }> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/send-po/${encodeURIComponent(poId)}`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ recipientEmail: recipientEmail?.trim() || null }),
      });
      const data = await response.json();
      return {
        success: response.ok && data.success !== false,
        message: data.message || (response.ok ? 'PO Dispatch email sent successfully' : 'Failed to send PO email'),
        durationMs: data.durationMs,
      };
    } catch (err: any) {
      console.warn('sendPoEmail network error:', err);
      return { success: false, message: err?.message || 'Network connection failed' };
    }
  }

  async sendAsnEmail(asnId: string, recipientEmail?: string, action: string = 'ASN_DISPATCH'): Promise<{ success: boolean; message: string; durationMs?: number }> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/send-asn/${encodeURIComponent(asnId)}?action=${encodeURIComponent(action)}`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ recipientEmail: recipientEmail?.trim() || null }),
      });
      const data = await response.json();
      return {
        success: response.ok && data.success !== false,
        message: data.message || (response.ok ? 'ASN notice email sent successfully' : 'Failed to send ASN email'),
        durationMs: data.durationMs,
      };
    } catch (err: any) {
      console.warn('sendAsnEmail network error:', err);
      return { success: false, message: err?.message || 'Network connection failed' };
    }
  }

  async sendGrnEmail(grnId: string, recipientEmail?: string): Promise<{ success: boolean; message: string; durationMs?: number }> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/send-grn/${encodeURIComponent(grnId)}`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ recipientEmail: recipientEmail?.trim() || null }),
      });
      const data = await response.json();
      return {
        success: response.ok && data.success !== false,
        message: data.message || (response.ok ? 'GRN Receipt email sent successfully' : 'Failed to send GRN email'),
        durationMs: data.durationMs,
      };
    } catch (err: any) {
      console.warn('sendGrnEmail network error:', err);
      return { success: false, message: err?.message || 'Network connection failed' };
    }
  }

  async sendVarianceAlert(grnId: string): Promise<{ success: boolean; message: string; durationMs?: number }> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/send-variance-alert/${encodeURIComponent(grnId)}`, {
        method: 'POST',
        headers: this.getHeaders(),
      });
      const data = await response.json();
      return {
        success: response.ok && data.success !== false,
        message: data.message || (response.ok ? 'Variance alert dispatched' : 'Failed to send variance alert'),
        durationMs: data.durationMs,
      };
    } catch (err: any) {
      console.warn('sendVarianceAlert error:', err);
      return { success: false, message: err?.message || 'Network connection failed' };
    }
  }

  async testSmtp(testRecipient?: string): Promise<{ success: boolean; message: string; durationMs?: number; recipient?: string }> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/test-smtp`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ testRecipient: testRecipient?.trim() || null }),
      });
      const data = await response.json();
      return {
        success: response.ok && data.success !== false,
        message: data.message || (response.ok ? 'SMTP Test email sent' : 'SMTP test failed'),
        durationMs: data.durationMs,
        recipient: data.recipient,
      };
    } catch (err: any) {
      console.warn('testSmtp error:', err);
      return { success: false, message: err?.message || 'Network connection failed' };
    }
  }

  async getNotificationStatus(): Promise<any> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/status`, {
        headers: this.getHeaders(),
      });
      if (response.ok) return await response.json();
    } catch (err) {
      console.warn('getNotificationStatus error:', err);
    }
    return { success: false, connected: false, message: 'SMTP backend offline' };
  }

  async getNotificationLogs(limit: number = 50): Promise<any[]> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/logs?limit=${limit}`, {
        headers: this.getHeaders(),
      });
      if (response.ok) {
        const result = await response.json();
        return result.data || [];
      }
    } catch (err) {
      console.warn('getNotificationLogs error:', err);
    }
    return [];
  }

  // --- In-App Notifications Service API Gateway ---

  async getInAppNotifications(params?: {
    userId?: string;
    role?: string;
    site?: string;
    unreadOnly?: boolean;
    limit?: number;
  }): Promise<{ data: any[]; unreadCount: number }> {
    try {
      const q = new URLSearchParams();
      if (params?.userId) q.set('userId', params.userId);
      if (params?.role) q.set('role', params.role);
      if (params?.site) q.set('site', params.site);
      if (params?.unreadOnly) q.set('unreadOnly', 'true');
      if (params?.limit) q.set('limit', String(params.limit));

      const response = await fetch(`${this.backendUrl}/notifications/in-app?${q.toString()}`, {
        headers: this.getHeaders(),
      });
      if (response.ok) {
        const result = await response.json();
        return {
          data: result.data || [],
          unreadCount: result.unreadCount || 0,
        };
      }
    } catch (err) {
      console.warn('getInAppNotifications error:', err);
    }
    return { data: [], unreadCount: 0 };
  }

  async getInAppUnreadCount(params?: { userId?: string; role?: string; site?: string }): Promise<number> {
    try {
      const q = new URLSearchParams();
      if (params?.userId) q.set('userId', params.userId);
      if (params?.role) q.set('role', params.role);
      if (params?.site) q.set('site', params.site);

      const response = await fetch(`${this.backendUrl}/notifications/in-app/unread-count?${q.toString()}`, {
        headers: this.getHeaders(),
      });
      if (response.ok) {
        const result = await response.json();
        return result.count ?? 0;
      }
    } catch (err) {
      console.warn('getInAppUnreadCount error:', err);
    }
    return 0;
  }

  async markInAppNotificationRead(id: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/in-app/${encodeURIComponent(id)}/read`, {
        method: 'PUT',
        headers: this.getHeaders(),
      });
      return response.ok;
    } catch (err) {
      console.warn('markInAppNotificationRead error:', err);
      return false;
    }
  }

  async markAllInAppNotificationsRead(params?: { userId?: string; role?: string; site?: string }): Promise<number> {
    try {
      const q = new URLSearchParams();
      if (params?.userId) q.set('userId', params.userId);
      if (params?.role) q.set('role', params.role);
      if (params?.site) q.set('site', params.site);

      const response = await fetch(`${this.backendUrl}/notifications/in-app/mark-all-read?${q.toString()}`, {
        method: 'PUT',
        headers: this.getHeaders(),
      });
      if (response.ok) {
        const result = await response.json();
        return result.updatedCount ?? 0;
      }
    } catch (err) {
      console.warn('markAllInAppNotificationsRead error:', err);
    }
    return 0;
  }

  async createInAppNotification(payload: any): Promise<any | null> {
    try {
      const response = await fetch(`${this.backendUrl}/notifications/in-app`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        const result = await response.json();
        return result.data;
      }
    } catch (err) {
      console.warn('createInAppNotification error:', err);
    }
    return null;
  }

  async splitLot(dto: any): Promise<any> {
    return this.createApiRecord<any>('lotGenealogy/split', dto);
  }

  async mergeLots(dto: any): Promise<any> {
    return this.createApiRecord<any>('lotGenealogy/merge', dto);
  }

  async traceLot(lotNumber: string): Promise<any | null> {
    return this.fetchApiData<any | null>(`lotGenealogy/trace/${encodeURIComponent(lotNumber)}`, null);
  }

  // --- Device Topology & Spatial Mapping API Gateway ---

  async getDeviceSpatialMappings(deviceType?: string, subinventory?: string): Promise<any[]> {
    let endpoint = 'devices/spatial-mappings';
    const params = new URLSearchParams();
    if (deviceType) params.set('deviceType', deviceType);
    if (subinventory) params.set('subinventory', subinventory);
    if (params.toString()) endpoint += `?${params.toString()}`;
    return this.fetchApiData<any[]>(endpoint, []);
  }

  async saveDeviceSpatialMapping(mapping: any): Promise<any> {
    return this.createApiRecord<any>('devices/spatial-mappings', mapping);
  }

  async deleteDeviceSpatialMapping(id: string): Promise<boolean> {
    return this.deleteApiRecord('devices/spatial-mappings', id);
  }

  async getBusinessFlowAssignments(milestone?: string): Promise<any[]> {
    let endpoint = 'devices/flow-assignments';
    if (milestone) endpoint += `?milestone=${encodeURIComponent(milestone)}`;
    return this.fetchApiData<any[]>(endpoint, []);
  }

  async saveBusinessFlowAssignment(assignment: any): Promise<any> {
    return this.createApiRecord<any>('devices/flow-assignments', assignment);
  }

  async deleteBusinessFlowAssignment(id: string): Promise<boolean> {
    return this.deleteApiRecord('devices/flow-assignments', id);
  }

  async getActiveDeviceSessions(): Promise<any[]> {
    return this.fetchApiData<any[]>('devices/session/active', []);
  }

  async resolveFlowPrinter(payload: {
    subinventoryCode?: string;
    locatorCode?: string;
    businessMilestone: string;
    site?: string;
  }): Promise<any> {
    try {
      const response = await fetch(`${this.backendUrl}/devices/resolve-printer`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (err) {
      console.warn('resolveFlowPrinter network error:', err);
    }
    return {
      success: true,
      printerId: 'PRN-FALLBACK-LOCAL',
      printerName: 'Zebra Default Network Gateway',
      ipAddress: '192.168.10.45',
      port: 9100,
      formatCode: 'COLD-LPN-01',
      isFallback: true,
      message: 'Client fallback: Routed to default hardware gateway (192.168.10.45:9100).',
    };
  }

  async sessionHandshake(payload: {
    userId: string;
    terminalIdentifier: string;
    assignedEquipmentId?: string;
    currentSubinventory?: string;
    site?: string;
  }): Promise<any> {
    try {
      const response = await fetch(`${this.backendUrl}/devices/session/handshake`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });
      return await response.json();
    } catch (err) {
      console.warn('sessionHandshake error:', err);
      return { success: true, message: 'Local session established.' };
    }
  }

  async executeDevicePrint(payload: {
    printerId?: string;
    subinventoryCode?: string;
    locatorCode?: string;
    businessMilestone: string;
    site?: string;
    overridePrintMode?: string;
    rawZplTemplate?: string;
    variableData: Record<string, string>;
    copies?: number;
    simulateOnly?: boolean;
  }): Promise<any> {
    try {
      const response = await fetch(`${this.backendUrl}/devices/print`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (err) {
      console.warn('executeDevicePrint network error:', err);
    }
    return {
      success: false,
      message: 'Network error or backend unreachable for print dispatch',
    };
  }

  async testDevicePrint(payload?: any): Promise<any> {
    try {
      const response = await fetch(`${this.backendUrl}/devices/test-print`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload || {}),
      });
      if (response.ok) {
        return await response.json();
      }
    } catch (err) {
      console.warn('testDevicePrint network error:', err);
    }
    return {
      success: false,
      message: 'Network error or backend unreachable for test print',
    };
  }

  // =========================================================================
  // OUTBOUND LOGISTICS (ORACLE WMS SPECIFICATION)
  // =========================================================================

  async allocateOrder(orderId: string, userId?: string): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const url = userId 
        ? `${this.backendUrl}/orders/${encodeURIComponent(orderId)}/allocate?userId=${encodeURIComponent(userId)}`
        : `${this.backendUrl}/orders/${encodeURIComponent(orderId)}/allocate`;
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders()
      });
      return await response.json();
    } catch (err: any) {
      console.warn('allocateOrder error:', err);
      return { success: false, message: err?.message || 'Failed to allocate order' };
    }
  }

  async calculateCartonization(orderId: string): Promise<any> {
    try {
      const response = await fetch(`${this.backendUrl}/orders/${encodeURIComponent(orderId)}/cartonization`, {
        headers: this.getHeaders()
      });
      if (response.ok) {
        const result = await response.json();
        return result.data || result;
      }
    } catch (err) {
      console.warn('calculateCartonization error:', err);
    }
    return null;
  }

  async releaseAndAllocateWave(waveId: string, userId?: string): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const url = userId
        ? `${this.backendUrl}/waves/${encodeURIComponent(waveId)}/release-and-allocate?userId=${encodeURIComponent(userId)}`
        : `${this.backendUrl}/waves/${encodeURIComponent(waveId)}/release-and-allocate`;
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders()
      });
      return await response.json();
    } catch (err: any) {
      console.warn('releaseAndAllocateWave error:', err);
      return { success: false, message: err?.message || 'Failed to allocate wave' };
    }
  }

  async rollbackSoftAllocations(waveId: string): Promise<{ success: boolean; message: string; releasedCount?: number }> {
    try {
      const response = await fetch(`${this.backendUrl}/waves/${encodeURIComponent(waveId)}/allocations`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      if (response.ok) {
        return await response.json();
      }
      return { success: false, message: `Failed with status ${response.status}` };
    } catch (err: any) {
      console.warn('rollbackSoftAllocations error:', err);
      return { success: false, message: err?.message || 'Error releasing soft allocations' };
    }
  }

  async getCartonBoxMasters(): Promise<any[]> {
    try {
      const response = await fetch(`${this.backendUrl}/cartons/box-masters`, {
        headers: this.getHeaders()
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data || result) as any[];
      }
    } catch (err) {
      console.warn('getCartonBoxMasters error:', err);
    }
    return [];
  }

  async confirmPickTask(taskId: string, confirmedQty: number, operatorName?: string, toLpn?: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.backendUrl}/pickTasks/${encodeURIComponent(taskId)}/confirm`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ confirmedQty, operatorName, toLpn })
      });
      return response.ok;
    } catch (err) {
      console.warn('confirmPickTask error:', err);
      return false;
    }
  }

  async shortPickTask(
    taskId: string,
    actualFoundQty: number,
    exceptionReason: string,
    operatorName?: string,
    toLpn?: string
  ): Promise<ShortPickResultDto | null> {
    try {
      const response = await fetch(`${this.backendUrl}/pickTasks/${encodeURIComponent(taskId)}/short-pick`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ actualFoundQty, exceptionReason, operatorName, toLpn })
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data || result) as ShortPickResultDto;
      }
    } catch (err) {
      console.warn('shortPickTask error:', err);
    }
    return null;
  }

  async getTaskTypeRules(): Promise<WmsTaskTypeRule[]> {
    try {
      const response = await fetch(`${this.backendUrl}/task-type-rules`, {
        headers: this.getHeaders()
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data || result) as WmsTaskTypeRule[];
      }
    } catch (err) {
      console.warn('getTaskTypeRules error:', err);
    }
    return [];
  }

  async createTaskTypeRule(rule: Partial<WmsTaskTypeRule>): Promise<WmsTaskTypeRule | null> {
    try {
      const response = await fetch(`${this.backendUrl}/task-type-rules`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(rule)
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data || result) as WmsTaskTypeRule;
      }
    } catch (err) {
      console.warn('createTaskTypeRule error:', err);
    }
    return null;
  }

  async updateTaskTypeRule(id: string, rule: Partial<WmsTaskTypeRule>): Promise<WmsTaskTypeRule | null> {
    try {
      const response = await fetch(`${this.backendUrl}/task-type-rules/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(rule)
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data || result) as WmsTaskTypeRule;
      }
    } catch (err) {
      console.warn('updateTaskTypeRule error:', err);
    }
    return null;
  }

  async deleteTaskTypeRule(id: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.backendUrl}/task-type-rules/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      return response.ok;
    } catch (err) {
      console.warn('deleteTaskTypeRule error:', err);
      return false;
    }
  }

  async getOutboundCallbacks(): Promise<WmsOutboundCallbackLog[]> {
    try {
      const response = await fetch(`${this.backendUrl}/integrations/outbound-callbacks`, {
        headers: this.getHeaders()
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data || result) as WmsOutboundCallbackLog[];
      }
    } catch (err) {
      console.warn('getOutboundCallbacks error:', err);
    }
    return [];
  }

  async getOrderCartonization(orderId: string): Promise<CartonizationResult | null> {
    try {
      const response = await fetch(`${this.backendUrl}/orders/${encodeURIComponent(orderId)}/cartonization`, {
        headers: this.getHeaders()
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data || result) as CartonizationResult;
      }
    } catch (err) {
      console.warn('getOrderCartonization error:', err);
    }
    return null;
  }

  async getStagingMappings(): Promise<any[]> {
    try {
      const response = await fetch(`${this.backendUrl}/dispatches/staging-mappings`, {
        headers: this.getHeaders()
      });
      if (response.ok) {
        const result = await response.json();
        return (result.data || result) as any[];
      }
    } catch (err) {
      console.warn('getStagingMappings error:', err);
    }
    return [];
  }

  async verifyLpnForShipment(lpn: string, dockDoor?: string): Promise<{ verified: boolean; message: string; allocation?: any }> {
    try {
      const response = await fetch(`${this.backendUrl}/dispatches/verify-lpn`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ lpn, dockDoor })
      });
      return await response.json();
    } catch (err: any) {
      console.warn('verifyLpnForShipment error:', err);
      return { verified: false, message: err?.message || 'Verification failed' };
    }
  }

  async confirmOutboundShipment(payload: {
    dispatchId: string;
    dockDoor: string;
    carrier: string;
    vehicleNumber: string;
    driverName: string;
    stagingLane: string;
    lpns: string[];
    shippedBy?: string;
  }): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const response = await fetch(`${this.backendUrl}/dispatches/confirm-shipment`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload)
      });
      return await response.json();
    } catch (err: any) {
      console.warn('confirmOutboundShipment error:', err);
      return { success: false, message: err?.message || 'Shipment confirmation failed' };
    }
  }

  // =========================================================================
  // ORACLE WMS WAVE RULES & WORKLOAD PACKAGING API
  // =========================================================================
  async getWaveTemplates(): Promise<any[]> {
    try {
      const res = await fetch(`${this.backendUrl}/wave-templates`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as any[];
      }
    } catch (err) {
      console.warn('getWaveTemplates error:', err);
    }
    return [];
  }

  async createWaveTemplate(template: any): Promise<any | null> {
    try {
      const res = await fetch(`${this.backendUrl}/wave-templates`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(template)
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as any;
      }
    } catch (err) {
      console.warn('createWaveTemplate error:', err);
    }
    return null;
  }

  async getDeliveries(site?: string): Promise<any[]> {
    try {
      const url = site ? `${this.backendUrl}/deliveries?site=${encodeURIComponent(site)}` : `${this.backendUrl}/deliveries`;
      const res = await fetch(url, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as any[];
      }
    } catch (err) {
      console.warn('getDeliveries error:', err);
    }
    return [];
  }

  async consolidateDeliveries(site?: string): Promise<any[]> {
    try {
      const url = site ? `${this.backendUrl}/deliveries/consolidate?site=${encodeURIComponent(site)}` : `${this.backendUrl}/deliveries/consolidate`;
      const res = await fetch(url, { method: 'POST', headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as any[];
      }
    } catch (err) {
      console.warn('consolidateDeliveries error:', err);
    }
    return [];
  }

  async validateShipSet(orderId: string): Promise<boolean> {
    try {
      const res = await fetch(`${this.backendUrl}/deliveries/validate-ship-set/${encodeURIComponent(orderId)}`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return !!json.isAvailable;
      }
    } catch (err) {
      console.warn('validateShipSet error:', err);
    }
    return true;
  }

  async buildWaveWithRules(request: any, userId?: string): Promise<{ success: boolean; message: string; data?: any }> {
    try {
      const url = userId ? `${this.backendUrl}/waves/build-rules?userId=${encodeURIComponent(userId)}` : `${this.backendUrl}/waves/build-rules`;
      const res = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(request)
      });
      return await res.json();
    } catch (err: any) {
      console.warn('buildWaveWithRules error:', err);
      return { success: false, message: err?.message || 'Failed to build wave with rules' };
    }
  }

  async getPickSlipsByWave(waveId: string): Promise<any[]> {
    try {
      const res = await fetch(`${this.backendUrl}/pick-slips/wave/${encodeURIComponent(waveId)}`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as any[];
      }
    } catch (err) {
      console.warn('getPickSlipsByWave error:', err);
    }
    return [];
  }

  async generatePickSlips(waveId: string, groupingRule: string): Promise<any[]> {
    try {
      const res = await fetch(`${this.backendUrl}/pick-slips/generate`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ waveId, groupingRule })
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as any[];
      }
    } catch (err) {
      console.warn('generatePickSlips error:', err);
    }
    return [];
  }

  // =========================================================================
  // PHASE 2: CROSSDOCKING OPPORTUNITIES ENGINE
  // =========================================================================
  async getCrossdockRules(): Promise<WmsCrossdockRule[]> {
    try {
      const res = await fetch(`${this.backendUrl}/crossdock/rules`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsCrossdockRule[];
      }
    } catch (err) {
      console.warn('getCrossdockRules error:', err);
    }
    return [];
  }

  async evaluateCrossdock(req: CrossdockEvaluateRequestDto): Promise<CrossdockEvaluateResultDto | null> {
    try {
      const res = await fetch(`${this.backendUrl}/crossdock/evaluate`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(req)
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as CrossdockEvaluateResultDto;
      }
    } catch (err) {
      console.warn('evaluateCrossdock error:', err);
    }
    return null;
  }

  // =========================================================================
  // PHASE 2: STRATEGY SEARCH ORDER MATRIX
  // =========================================================================
  async getPickingStrategies(site?: string): Promise<WmsPickingStrategy[]> {
    try {
      const url = site ? `${this.backendUrl}/picking-strategies?site=${encodeURIComponent(site)}` : `${this.backendUrl}/picking-strategies`;
      const res = await fetch(url, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsPickingStrategy[];
      }
    } catch (err) {
      console.warn('getPickingStrategies error:', err);
    }
    return [];
  }

  async savePickingStrategy(strategy: Partial<WmsPickingStrategy>): Promise<WmsPickingStrategy | null> {
    try {
      const res = await fetch(`${this.backendUrl}/picking-strategies`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(strategy)
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsPickingStrategy;
      }
    } catch (err) {
      console.warn('savePickingStrategy error:', err);
    }
    return null;
  }

  // =========================================================================
  // PHASE 2: TRIP & MULTI-STOP CONSOLIDATION
  // =========================================================================
  async getTrips(site?: string): Promise<WmsTrip[]> {
    try {
      const url = site ? `${this.backendUrl}/trips?site=${encodeURIComponent(site)}` : `${this.backendUrl}/trips`;
      const res = await fetch(url, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsTrip[];
      }
    } catch (err) {
      console.warn('getTrips error:', err);
    }
    return [];
  }

  async consolidateTrips(req: TripConsolidationRequestDto): Promise<WmsTrip | null> {
    try {
      const res = await fetch(`${this.backendUrl}/trips/consolidate`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(req)
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsTrip;
      }
    } catch (err) {
      console.warn('consolidateTrips error:', err);
    }
    return null;
  }

  async assignTripDock(req: TripDockAssignRequestDto): Promise<boolean> {
    try {
      const res = await fetch(`${this.backendUrl}/trips/assign-dock`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(req)
      });
      return res.ok;
    } catch (err) {
      console.warn('assignTripDock error:', err);
      return false;
    }
  }

  async updateTripStatus(tripId: string, status: string): Promise<boolean> {
    try {
      const res = await fetch(`${this.backendUrl}/trips/${encodeURIComponent(tripId)}/status`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({ status })
      });
      return res.ok;
    } catch (err) {
      console.warn('updateTripStatus error:', err);
      return false;
    }
  }

  // =========================================================================
  // PHASE 2: CUSTOMER COMPLIANCE LABEL FORMAT ROUTING
  // =========================================================================
  async getComplianceLabelRules(): Promise<WmsComplianceLabelRule[]> {
    try {
      const res = await fetch(`${this.backendUrl}/compliance-labels/rules`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsComplianceLabelRule[];
      }
    } catch (err) {
      console.warn('getComplianceLabelRules error:', err);
    }
    return [];
  }

  async renderComplianceLabel(req: ComplianceLabelRenderRequestDto): Promise<ComplianceLabelRenderResultDto | null> {
    try {
      const res = await fetch(`${this.backendUrl}/compliance-labels/render`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(req)
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as ComplianceLabelRenderResultDto;
      }
    } catch (err) {
      console.warn('renderComplianceLabel error:', err);
    }
    return null;
  }

  // =========================================================================
  // PHASE 3: DIRECTED PICKING RULES, STRATEGY ASSIGNMENTS & SIMULATOR
  // =========================================================================
  async getPickingRules(): Promise<WmsPickingRule[]> {
    try {
      const res = await fetch(`${this.backendUrl}/picking-rules`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsPickingRule[];
      }
    } catch (err) {
      console.warn('getPickingRules error:', err);
    }
    return [];
  }

  async savePickingRule(rule: WmsPickingRule): Promise<WmsPickingRule | null> {
    try {
      const url = rule.ruleId ? `${this.backendUrl}/picking-rules/${encodeURIComponent(rule.ruleId)}` : `${this.backendUrl}/picking-rules`;
      const method = rule.ruleId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: this.getHeaders(),
        body: JSON.stringify(rule)
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsPickingRule;
      }
    } catch (err) {
      console.warn('savePickingRule error:', err);
    }
    return null;
  }

  async deletePickingRule(id: string): Promise<boolean> {
    try {
      const res = await fetch(`${this.backendUrl}/picking-rules/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      return res.ok;
    } catch (err) {
      console.warn('deletePickingRule error:', err);
      return false;
    }
  }

  async getStrategyAssignments(): Promise<WmsStrategyAssignment[]> {
    try {
      const res = await fetch(`${this.backendUrl}/strategy-assignments`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsStrategyAssignment[];
      }
    } catch (err) {
      console.warn('getStrategyAssignments error:', err);
    }
    return [];
  }

  async saveStrategyAssignment(asgn: WmsStrategyAssignment): Promise<WmsStrategyAssignment | null> {
    try {
      const url = asgn.id ? `${this.backendUrl}/strategy-assignments/${encodeURIComponent(asgn.id)}` : `${this.backendUrl}/strategy-assignments`;
      const method = asgn.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: this.getHeaders(),
        body: JSON.stringify(asgn)
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsStrategyAssignment;
      }
    } catch (err) {
      console.warn('saveStrategyAssignment error:', err);
    }
    return null;
  }

  async deleteStrategyAssignment(id: string): Promise<boolean> {
    try {
      const res = await fetch(`${this.backendUrl}/strategy-assignments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: this.getHeaders()
      });
      return res.ok;
    } catch (err) {
      console.warn('deleteStrategyAssignment error:', err);
      return false;
    }
  }

  async simulatePickingRule(req: PickingRuleSimulateRequestDto): Promise<PickingRuleSimulateResultDto | null> {
    try {
      const res = await fetch(`${this.backendUrl}/picking-rules/simulate`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(req)
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as PickingRuleSimulateResultDto;
      }
    } catch (err) {
      console.warn('simulatePickingRule error:', err);
    }
    return null;
  }

  async getPackStationChecklist(orderId: string): Promise<PackStationChecklistDto | null> {
    try {
      const res = await fetch(`${this.backendUrl}/cartons/pack-checklist/${encodeURIComponent(orderId)}`, {
        headers: this.getHeaders()
      });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as PackStationChecklistDto;
      }
    } catch (err) {
      console.warn('getPackStationChecklist error:', err);
    }
    return null;
  }

  // =========================================================================================
  // ORACLE WMS PACKING & CARTONIZATION API METHODS
  // =========================================================================================

  async mobilePack(dto: MobilePackRequestDto): Promise<MobilePackingResponseDto> {
    try {
      const res = await fetch(`${this.backendUrl}/packing/pack`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(dto),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, message: err?.message || 'Network error', operation: 'PACK', lpn: dto.targetLpn };
    }
  }

  async mobileUnpack(dto: MobileUnpackRequestDto): Promise<MobilePackingResponseDto> {
    try {
      const res = await fetch(`${this.backendUrl}/packing/unpack`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(dto),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, message: err?.message || 'Network error', operation: 'UNPACK', lpn: dto.sourceLpn };
    }
  }

  async mobileSplit(dto: MobileSplitRequestDto): Promise<MobilePackingResponseDto> {
    try {
      const res = await fetch(`${this.backendUrl}/packing/split`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(dto),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, message: err?.message || 'Network error', operation: 'SPLIT', lpn: dto.sourceLpn };
    }
  }

  async mobileBulkPack(dto: MobileBulkPackRequestDto): Promise<MobilePackingResponseDto> {
    try {
      const res = await fetch(`${this.backendUrl}/packing/bulk-pack`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(dto),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, message: err?.message || 'Network error', operation: 'BULK_PACK', lpn: '' };
    }
  }

  async nestLpn(parentLpn: string, childLpn: string, site?: string, operator?: string): Promise<any> {
    try {
      const res = await fetch(`${this.backendUrl}/lpn/nest`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ parentLpn, childLpn, site, operator }),
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, message: err?.message || 'Network error' };
    }
  }

  async getContainerLoadRelationships(): Promise<WmsContainerLoadRelationship[]> {
    try {
      const res = await fetch(`${this.backendUrl}/packing/container-load-relationships`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsContainerLoadRelationship[];
      }
    } catch (err) {
      console.warn('getContainerLoadRelationships error:', err);
    }
    return [];
  }

  async saveContainerLoadRelationship(rel: Partial<WmsContainerLoadRelationship>): Promise<any> {
    const res = await fetch(`${this.backendUrl}/packing/container-load-relationships`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(rel),
    });
    return await res.json();
  }

  async deleteContainerLoadRelationship(id: string): Promise<boolean> {
    const res = await fetch(`${this.backendUrl}/packing/container-load-relationships/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return res.ok;
  }

  async getCartonGroups(): Promise<WmsCartonGroup[]> {
    try {
      const res = await fetch(`${this.backendUrl}/packing/carton-groups`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsCartonGroup[];
      }
    } catch (err) {
      console.warn('getCartonGroups error:', err);
    }
    return [];
  }

  async saveCartonGroup(group: Partial<WmsCartonGroup>): Promise<any> {
    const res = await fetch(`${this.backendUrl}/packing/carton-groups`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(group),
    });
    return await res.json();
  }

  async deleteCartonGroup(id: string): Promise<boolean> {
    const res = await fetch(`${this.backendUrl}/packing/carton-groups/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return res.ok;
  }

  async getCartonizationRules(): Promise<WmsCartonizationRule[]> {
    try {
      const res = await fetch(`${this.backendUrl}/packing/cartonization-rules`, { headers: this.getHeaders() });
      if (res.ok) {
        const json = await res.json();
        return (json.data || json) as WmsCartonizationRule[];
      }
    } catch (err) {
      console.warn('getCartonizationRules error:', err);
    }
    return [];
  }

  async saveCartonizationRule(rule: Partial<WmsCartonizationRule>): Promise<any> {
    const res = await fetch(`${this.backendUrl}/packing/cartonization-rules`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(rule),
    });
    return await res.json();
  }

  async deleteCartonizationRule(id: string): Promise<boolean> {
    const res = await fetch(`${this.backendUrl}/packing/cartonization-rules/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return res.ok;
  }

  async saveCartonBoxMaster(box: Partial<WmsCartonBoxMaster>): Promise<any> {
    const res = await fetch(`${this.backendUrl}/packing/box-masters`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(box),
    });
    return await res.json();
  }

  async deleteCartonBoxMaster(boxCode: string): Promise<boolean> {
    const res = await fetch(`${this.backendUrl}/packing/box-masters/${encodeURIComponent(boxCode)}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return res.ok;
  }

  // =========================================================================
  // OUTBOUND SALES ORDER PIPELINE ADMIN API
  // =========================================================================

  async getAdminPipelineOrders(site?: string): Promise<AdminPipelineOrder[]> {
    const query = site && site !== 'ALL' ? `?site=${encodeURIComponent(site)}` : '';
    return this.fetchApiData<AdminPipelineOrder[]>(`orders/admin-pipeline${query}`, []);
  }

  async setOrderHoldStatus(orderId: string, isHold: boolean, reason: string): Promise<boolean> {
    const user = localStorage.getItem('user_id') || 'Operations Admin';
    const body: AdminOrderHoldRequest = { isHold, reason, changedBy: user };
    const res = await fetch(`${this.backendUrl}/orders/${encodeURIComponent(orderId)}/hold-status`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(body)
    });
    return res.ok;
  }

  async updateOrderPriority(orderId: string, priority: string): Promise<boolean> {
    const user = localStorage.getItem('user_id') || 'Operations Admin';
    const body: AdminOrderPriorityRequest = { priority, changedBy: user };
    const res = await fetch(`${this.backendUrl}/orders/${encodeURIComponent(orderId)}/priority`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(body)
    });
    return res.ok;
  }

  async deallocateOrder(orderId: string): Promise<boolean> {
    const res = await fetch(`${this.backendUrl}/orders/${encodeURIComponent(orderId)}/deallocate`, {
      method: 'POST',
      headers: this.getHeaders()
    });
    return res.ok;
  }

  async executeBatchOrderAction(request: AdminOrderBatchRequest): Promise<AdminOrderBatchResult> {
    const res = await fetch(`${this.backendUrl}/orders/batch-admin`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(request)
    });
    if (res.ok) {
      const data = await res.json();
      return data.data || data;
    }
    return {
      totalRequested: request.orderIds.length,
      succeededCount: 0,
      failedCount: request.orderIds.length,
      messages: ['Batch operation failed on server']
    };
  }

  async getOrderTimeline(orderId: string): Promise<AdminOrderTimelineEvent[]> {
    return this.fetchApiData<AdminOrderTimelineEvent[]>(`orders/${encodeURIComponent(orderId)}/timeline`, []);
  }

  async splitOrderForDelivery(dto: SplitOrderDeliveryRequestDto): Promise<SplitOrderDeliveryResultDto> {
    const res = await fetch(`${this.backendUrl}/orders/split-delivery`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(dto)
    });
    if (res.ok) {
      const data = await res.json();
      return data.data || data;
    }
    const errData = await res.json().catch(() => ({}));
    return {
      success: false,
      message: errData.message || 'Failed to split order delivery on server.',
      delivery1Number: '',
      delivery2Number: '',
      totalShipNowUnits: 0,
      totalBackorderUnits: 0
    };
  }

  async holdOrderForStockout(orderId: string, reason = 'Stock Shortage - Awaiting Inbound Replenishment'): Promise<boolean> {
    const user = localStorage.getItem('user_id') || 'Operations Admin';
    const query = `?reason=${encodeURIComponent(reason)}&operatorName=${encodeURIComponent(user)}`;
    const res = await fetch(`${this.backendUrl}/orders/${encodeURIComponent(orderId)}/hold-stockout${query}`, {
      method: 'POST',
      headers: this.getHeaders()
    });
    return res.ok;
  }

  // =========================================================================
  // ORACLE WMS SHIPPING: REASON CODES, EZ SHIP, DOCK EXCEPTIONS & AUTOINVOICE
  // =========================================================================

  async getTransactionReasons(type?: string): Promise<WmsTransactionReason[]> {
    let endpoint = 'reasons';
    if (type) endpoint += `?type=${encodeURIComponent(type)}`;
    return this.fetchApiData<WmsTransactionReason[]>(endpoint, []);
  }

  async saveTransactionReason(reason: WmsTransactionReason): Promise<any> {
    if (reason.id) {
      return this.updateApiRecord<any>('reasons', reason.id, reason);
    }
    return this.createApiRecord<any>('reasons', reason);
  }

  async deleteTransactionReason(id: string): Promise<boolean> {
    return this.deleteApiRecord('reasons', id);
  }

  async ezShip(request: EzShipRequest): Promise<any> {
    const res = await fetch(`${this.backendUrl}/dispatches/ez-ship`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(request)
    });
    if (res.ok) return await res.json();
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error executing EZ Ship');
  }

  async executeShortShip(request: ShortShipRequest): Promise<ShortShipResult> {
    const res = await fetch(`${this.backendUrl}/dispatches/short-ship`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(request)
    });
    if (res.ok) return await res.json();
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error executing Short Ship');
  }

  async reportDockLpnDamage(request: DockLpnDamageRequest): Promise<LpnDamageResult> {
    const res = await fetch(`${this.backendUrl}/dispatches/report-damage`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(request)
    });
    if (res.ok) return await res.json();
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error reporting dock damage');
  }

  async getAutoInvoiceLines(status?: string, site?: string): Promise<WmsRaInterfaceLine[]> {
    let endpoint = 'autoinvoice/lines';
    const params: string[] = [];
    if (status && status !== 'ALL') params.push(`status=${encodeURIComponent(status)}`);
    if (site) params.push(`site=${encodeURIComponent(site)}`);
    if (params.length) endpoint += `?${params.join('&')}`;
    return this.fetchApiData<WmsRaInterfaceLine[]>(endpoint, []);
  }

  async getAutoInvoiceSummary(site?: string): Promise<AutoInvoiceSummary> {
    let endpoint = 'autoinvoice/summary';
    if (site) endpoint += `?site=${encodeURIComponent(site)}`;
    return this.fetchApiData<AutoInvoiceSummary>(endpoint, {
      totalLines: 0,
      awaitingCount: 0,
      interfacedCount: 0,
      errorCount: 0,
      totalInvoicedRevenue: 0,
      totalFreightRevenue: 0,
      pendingRevenue: 0
    });
  }

  async runAutoInvoiceBatch(site?: string, userId?: string): Promise<AutoInvoiceBatchResult> {
    let endpoint = 'autoinvoice/run-batch';
    const params: string[] = [];
    if (site) params.push(`site=${encodeURIComponent(site)}`);
    if (userId) params.push(`userId=${encodeURIComponent(userId)}`);
    if (params.length) endpoint += `?${params.join('&')}`;

    const res = await fetch(`${this.backendUrl}/${endpoint}`, {
      method: 'POST',
      headers: this.getHeaders()
    });
    if (res.ok) return await res.json();
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Error running AutoInvoice batch');
  }

  async revalidateAutoInvoiceLine(lineId: string): Promise<boolean> {
    const res = await fetch(`${this.backendUrl}/autoinvoice/revalidate/${encodeURIComponent(lineId)}`, {
      method: 'POST',
      headers: this.getHeaders()
    });
    return res.ok;
  }
}
