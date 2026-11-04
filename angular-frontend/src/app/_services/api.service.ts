import { Injectable } from '@angular/core';
import type { 
  WmsQaRejectionDetail, 
  WmsRmaHeader, 
  WmsInventoryTransactionHistory, 
  DesktopInventoryAdjustmentDto,
  UserAccessLog,
  SystemErrorLog,
  SecurityAuditLog,
  AuditLogSummaryDto,
  WmsLpnNestingHistory,
  NestLpnRequestDto,
  UnnestLpnRequestDto,
  LpnNestingNodeDto,
  WmsLotGenealogy,
  LotSplitRequestDto,
  LotMergeRequestDto,
  LotGenealogyTraceResultDto,
  WmsRtvOrder,
  WmsRtvLine,
  WmsRtvPickTask,
  QuarantineTransferDto,
  CreateRtvOrderDto,
  RtvPickConfirmDto,
  RtvShipConfirmDto,
  RtvCreditReconciliationDto
} from '@/_models/wms.types';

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

  // 1. QA Rejections
  async getQaRejections(grnId?: string, skuCode?: string, status?: string): Promise<WmsQaRejectionDetail[]> {
    let query = '';
    const params = new URLSearchParams();
    if (grnId) params.append('grnId', grnId);
    if (skuCode) params.append('skuCode', skuCode);
    if (status) params.append('status', status);
    if (params.toString()) query = `?${params.toString()}`;
    return this.fetchApiData<WmsQaRejectionDetail[]>(`qaRejections${query}`, []);
  }

  async createQaRejection(rejection: WmsQaRejectionDetail): Promise<WmsQaRejectionDetail | null> {
    return this.createApiRecord<WmsQaRejectionDetail>('qaRejections', rejection);
  }

  async routeQaDisposition(rejectionId: string, payload: { action: string; reason: string; site?: string }): Promise<any> {
    return this.createApiRecord<any>(`qaRejections/${rejectionId}/disposition`, payload);
  }

  // 2. Inbound Reverse Logistics (RMA)
  async getRmas(status?: string, clientId?: string, warehouseId?: string): Promise<WmsRmaHeader[]> {
    let query = '';
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (clientId) params.append('clientId', clientId);
    if (warehouseId) params.append('warehouseId', warehouseId);
    if (params.toString()) query = `?${params.toString()}`;
    return this.fetchApiData<WmsRmaHeader[]>(`rma${query}`, []);
  }

  async getRmaById(rmaId: string): Promise<WmsRmaHeader | null> {
    return this.fetchApiData<WmsRmaHeader | null>(`rma/${rmaId}`, null);
  }

  async createRma(rma: WmsRmaHeader): Promise<WmsRmaHeader | null> {
    return this.createApiRecord<WmsRmaHeader>('rma', rma);
  }

  async approveRma(rmaId: string, authorizedBy?: string): Promise<any> {
    return this.updateApiRecord<any>('rma', `${rmaId}/approve`, { authorizedBy });
  }

  async receiveRma(rmaId: string, payload: any): Promise<any> {
    return this.createApiRecord<any>(`rma/${rmaId}/receive`, payload);
  }

  // 3. Inventory Transaction History Ledger & Desktop Adjustments
  async getInventoryTransactions(params?: { 
    skuCode?: string; 
    docType?: string; 
    docNumber?: string; 
    warehouseId?: string; 
    page?: number; 
    pageSize?: number 
  }): Promise<WmsInventoryTransactionHistory[]> {
    const qs = new URLSearchParams();
    if (params?.skuCode) qs.append('skuCode', params.skuCode);
    if (params?.docType) qs.append('docType', params.docType);
    if (params?.docNumber) qs.append('docNumber', params.docNumber);
    if (params?.warehouseId) qs.append('warehouseId', params.warehouseId);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.pageSize) qs.append('pageSize', String(params.pageSize));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.fetchApiData<WmsInventoryTransactionHistory[]>(`inventoryTransactions${query}`, []);
  }

  async recordDesktopInventoryAdjustment(payload: DesktopInventoryAdjustmentDto): Promise<any> {
    return this.createApiRecord<any>('inventoryTransactions/adjust', payload);
  }

  async reverseInventoryTransaction(transactionId: string, reasonRemarks: string): Promise<any> {
    return this.createApiRecord<any>(`inventoryTransactions/${transactionId}/reverse`, { reasonRemarks });
  }

  // 4. Security & Access Audit Logs
  async getUserAccessLogs(params?: {
    username?: string;
    action?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }): Promise<UserAccessLog[]> {
    const qs = new URLSearchParams();
    if (params?.username) qs.append('username', params.username);
    if (params?.action) qs.append('action', params.action);
    if (params?.status) qs.append('status', params.status);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.pageSize) qs.append('pageSize', String(params.pageSize));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.fetchApiData<UserAccessLog[]>(`auditLogs/access${query}`, []);
  }

  async getSecurityAuditLogs(params?: {
    targetType?: string;
    action?: string;
    changedBy?: string;
    page?: number;
    pageSize?: number;
  }): Promise<SecurityAuditLog[]> {
    const qs = new URLSearchParams();
    if (params?.targetType) qs.append('targetType', params.targetType);
    if (params?.action) qs.append('action', params.action);
    if (params?.changedBy) qs.append('changedBy', params.changedBy);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.pageSize) qs.append('pageSize', String(params.pageSize));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.fetchApiData<SecurityAuditLog[]>(`auditLogs/security${query}`, []);
  }

  async getSystemErrorLogs(params?: {
    statusCode?: number;
    path?: string;
    page?: number;
    pageSize?: number;
  }): Promise<SystemErrorLog[]> {
    const qs = new URLSearchParams();
    if (params?.statusCode) qs.append('statusCode', String(params.statusCode));
    if (params?.path) qs.append('path', params.path);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.pageSize) qs.append('pageSize', String(params.pageSize));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.fetchApiData<SystemErrorLog[]>(`auditLogs/errors${query}`, []);
  }

  async getAuditLogSummary(): Promise<AuditLogSummaryDto> {
    return this.fetchApiData<AuditLogSummaryDto>('auditLogs/summary', {
      totalLoginsToday: 0,
      failedLoginsToday: 0,
      securityEventsToday: 0,
      systemErrorsToday: 0,
    });
  }

  async recordSecurityAudit(payload: {
    action: string;
    targetType: string;
    targetId: string;
    targetName: string;
    oldValueJson?: string;
    newValueJson?: string;
    remarks?: string;
  }): Promise<any> {
    return this.createApiRecord<any>('auditLogs/security', payload);
  }

  async logoutUser(username?: string): Promise<any> {
    return this.createApiRecord<any>('auth/logout', { username });
  }

  // 5. Multi-Level LPN Nesting & Container Operations
  async nestLpn(dto: NestLpnRequestDto): Promise<any> {
    return this.createApiRecord<any>('lpnNesting/nest', dto);
  }

  async unnestLpn(dto: UnnestLpnRequestDto): Promise<any> {
    return this.createApiRecord<any>('lpnNesting/unnest', dto);
  }

  async getLpnHierarchyTree(lpn: string): Promise<LpnNestingNodeDto | null> {
    return this.fetchApiData<LpnNestingNodeDto | null>(`lpnNesting/tree/${encodeURIComponent(lpn)}`, null);
  }

  async getLpnNestingHistory(params?: {
    lpn?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }): Promise<WmsLpnNestingHistory[]> {
    const qs = new URLSearchParams();
    if (params?.lpn) qs.append('lpn', params.lpn);
    if (params?.status) qs.append('status', params.status);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.pageSize) qs.append('pageSize', String(params.pageSize));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.fetchApiData<WmsLpnNestingHistory[]>(`lpnNesting/history${query}`, []);
  }

  // 6. Lot Split, Merge, and Bi-Directional Recall Traceability
  async splitLot(dto: LotSplitRequestDto): Promise<any> {
    return this.createApiRecord<any>('lotGenealogy/split', dto);
  }

  async mergeLots(dto: LotMergeRequestDto): Promise<any> {
    return this.createApiRecord<any>('lotGenealogy/merge', dto);
  }

  async traceLot(lotNumber: string): Promise<LotGenealogyTraceResultDto | null> {
    return this.fetchApiData<LotGenealogyTraceResultDto | null>(`lotGenealogy/trace/${encodeURIComponent(lotNumber)}`, null);
  }

  async getLotGenealogyHistory(params?: {
    lotNumber?: string;
    skuCode?: string;
    type?: string;
    page?: number;
    pageSize?: number;
  }): Promise<WmsLotGenealogy[]> {
    const qs = new URLSearchParams();
    if (params?.lotNumber) qs.append('lotNumber', params.lotNumber);
    if (params?.skuCode) qs.append('skuCode', params.skuCode);
    if (params?.type) qs.append('type', params.type);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.pageSize) qs.append('pageSize', String(params.pageSize));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.fetchApiData<WmsLotGenealogy[]>(`lotGenealogy/history${query}`, []);
  }

  // 7. Return to Vendor (RTV) Reverse Logistics
  // Step 1: Inventory Isolation & Subinventory Transfer
  async transferToQuarantine(dto: QuarantineTransferDto): Promise<any> {
    return this.createApiRecord<any>('rtv/quarantine-transfer', dto);
  }

  // Step 2 & 3: Create RTV Order (with automatic Debit Note & RF Pick Task generation)
  async createRtvOrder(dto: CreateRtvOrderDto): Promise<any> {
    return this.createApiRecord<any>('rtv/orders', dto);
  }

  async getRtvOrders(params?: { status?: string; supplierId?: string; poNumber?: string }): Promise<WmsRtvOrder[]> {
    const qs = new URLSearchParams();
    if (params?.status) qs.append('status', params.status);
    if (params?.supplierId) qs.append('supplierId', params.supplierId);
    if (params?.poNumber) qs.append('poNumber', params.poNumber);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.fetchApiData<WmsRtvOrder[]>(`rtv/orders${query}`, []);
  }

  async getRtvOrderById(id: string): Promise<WmsRtvOrder | null> {
    return this.fetchApiData<WmsRtvOrder | null>(`rtv/orders/${encodeURIComponent(id)}`, null);
  }

  // Step 3: RF Mobile RTV Picking
  async getRtvPickTasks(params?: { status?: string; orderId?: string }): Promise<WmsRtvPickTask[]> {
    const qs = new URLSearchParams();
    if (params?.status) qs.append('status', params.status);
    if (params?.orderId) qs.append('orderId', params.orderId);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return this.fetchApiData<WmsRtvPickTask[]>(`rtv/pick-tasks${query}`, []);
  }

  async confirmRtvPick(taskId: string, dto: RtvPickConfirmDto): Promise<any> {
    return this.createApiRecord<any>(`rtv/pick-tasks/${encodeURIComponent(taskId)}/confirm`, dto);
  }

  // Step 4: Staging, Packing & Shipping Confirm (Outbound Dock Dispatch)
  async confirmRtvShipDispatch(orderId: string, dto: RtvShipConfirmDto): Promise<any> {
    return this.createApiRecord<any>(`rtv/orders/${encodeURIComponent(orderId)}/ship-confirm`, dto);
  }

  // Step 5: Financial Reconciliation (Closing with Vendor Credit Note)
  async reconcileRtvCreditNote(orderId: string, dto: RtvCreditReconciliationDto): Promise<any> {
    return this.createApiRecord<any>(`rtv/orders/${encodeURIComponent(orderId)}/reconcile-credit`, dto);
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
}



