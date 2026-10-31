import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Modal } from '../common/Modal';
import type { SiteName } from '../../types';
import { User, Shield, Bell, Printer, Sliders, CheckCircle2, Save } from 'lucide-react';

export const SettingsModal: React.FC = () => {
  const {
    currentUser,
    userSettings,
    updateUserSettings,
    isSettingsOpen,
    setIsSettingsOpen,
  } = useWms();

  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'system' | 'alerts' | 'api'>('profile');

  // Form State initialized from settings
  const [defaultSite, setDefaultSite] = useState<SiteName>(userSettings.defaultSite);
  const [emailAlerts, setEmailAlerts] = useState<boolean>(userSettings.emailAlerts);
  const [smsAlerts, setSmsAlerts] = useState<boolean>(userSettings.smsAlerts);
  const [pushNotifications, setPushNotifications] = useState<boolean>(userSettings.pushNotifications);
  const [autoRefreshIntervalSec, setAutoRefreshIntervalSec] = useState<number>(userSettings.autoRefreshIntervalSec);
  const [compactTableMode, setCompactTableMode] = useState<boolean>(userSettings.compactTableMode);
  const [zebraPrinterIp, setZebraPrinterIp] = useState<string>(userSettings.zebraPrinterIp);
  const [ewayBillApiKey, setEwayBillApiKey] = useState<string>(userSettings.ewayBillApiKey);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserSettings({
      defaultSite,
      emailAlerts,
      smsAlerts,
      pushNotifications,
      autoRefreshIntervalSec,
      compactTableMode,
      zebraPrinterIp,
      ewayBillApiKey,
    });
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setIsSettingsOpen(false);
    }, 800);
  };

  return (
    <Modal
      isOpen={isSettingsOpen}
      onClose={() => setIsSettingsOpen(false)}
      title="System & Account Settings"
      maxWidth="680px"
    >
      <div style={{ display: 'flex', gap: '20px' }}>
        {/* Navigation Tabs (Left side) */}
        <div style={{ width: '180px', display: 'flex', flexDirection: 'column', gap: '4px', borderRight: '1px solid #E2E8F0', paddingRight: '16px' }}>
          <button
            onClick={() => setActiveTab('profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'profile' ? 'var(--brand-red-light)' : 'transparent',
              color: activeTab === 'profile' ? 'var(--brand-red)' : '#475569',
              fontSize: '12px',
              fontWeight: activeTab === 'profile' ? 700 : 500,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <User size={16} /> Profile & Role
          </button>
          <button
            onClick={() => setActiveTab('security')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'security' ? 'var(--brand-red-light)' : 'transparent',
              color: activeTab === 'security' ? 'var(--brand-red)' : '#475569',
              fontSize: '12px',
              fontWeight: activeTab === 'security' ? 700 : 500,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Shield size={16} /> Security & 2FA
          </button>
          <button
            onClick={() => setActiveTab('system')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'system' ? 'var(--brand-red-light)' : 'transparent',
              color: activeTab === 'system' ? 'var(--brand-red)' : '#475569',
              fontSize: '12px',
              fontWeight: activeTab === 'system' ? 700 : 500,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Sliders size={16} /> Site Defaults
          </button>
          <button
            onClick={() => setActiveTab('alerts')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'alerts' ? 'var(--brand-red-light)' : 'transparent',
              color: activeTab === 'alerts' ? 'var(--brand-red)' : '#475569',
              fontSize: '12px',
              fontWeight: activeTab === 'alerts' ? 700 : 500,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Bell size={16} /> SLA Alerts & Push
          </button>
          <button
            onClick={() => setActiveTab('api')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'api' ? 'var(--brand-red-light)' : 'transparent',
              color: activeTab === 'api' ? 'var(--brand-red)' : '#475569',
              fontSize: '12px',
              fontWeight: activeTab === 'api' ? 700 : 500,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <Printer size={16} /> Integration Keys
          </button>
        </div>

        {/* Content Pane */}
        <form onSubmit={handleSave} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {savedSuccess && (
            <div style={{ padding: '10px', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', color: '#047857', borderRadius: '6px', fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle2 size={16} /> Settings saved successfully!
            </div>
          )}

          {activeTab === 'profile' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700 }}>Profile & RBAC Account</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', background: '#F8FAFC', padding: '12px', borderRadius: '8px' }}>
                <img src={currentUser.avatar} alt={currentUser.name} style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '15px' }}>{currentUser.name}</div>
                  <div style={{ fontSize: '12px', color: '#64748B' }}>Role: <strong>{currentUser.role}</strong></div>
                  <div style={{ fontSize: '11px', color: 'var(--brand-red)', fontWeight: 600 }}>{currentUser.email}</div>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Username</label>
                <input type="text" value={currentUser.username} readOnly style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#F1F5F9', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Contact Phone</label>
                <input type="text" defaultValue={currentUser.phone} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700 }}>Security & 2FA Enforcement</h4>
              <div style={{ padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13px' }}>Two-Factor Authentication (2FA)</div>
                    <div style={{ fontSize: '11px', color: '#64748B' }}>Require authenticator passcode on portal sign in</div>
                  </div>
                  <input type="checkbox" defaultChecked={currentUser.tfaEnabled} style={{ width: '18px', height: '18px' }} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Current Password</label>
                <input type="password" placeholder="••••••••••••" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>New Password</label>
                <input type="password" placeholder="Enter new strong password" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
              </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700 }}>Site & Display Defaults</h4>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Default Login Warehouse Site</label>
                <select value={defaultSite} onChange={(e) => setDefaultSite(e.target.value as SiteName)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}>
                  <option value="CFS Bhiwandi">CFS Bhiwandi (Mumbai Hub)</option>
                  <option value="Noida Sec-15">Noida Sec-15 (NCR Hub)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>IoT Telemetry Auto-Refresh (Seconds)</label>
                <input type="number" value={autoRefreshIntervalSec} onChange={(e) => setAutoRefreshIntervalSec(parseInt(e.target.value, 10))} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                <input type="checkbox" checked={compactTableMode} onChange={(e) => setCompactTableMode(e.target.checked)} id="compact" />
                <label htmlFor="compact" style={{ fontSize: '13px', fontWeight: 500 }}>Compact Table Padding Mode</label>
              </div>
            </div>
          )}

          {activeTab === 'alerts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700 }}>SLA Breach & Escalation Notifications</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: '#F8FAFC', borderRadius: '6px', fontSize: '13px' }}>
                  <span>Email SLA Alerts (P1 Temperature Breaches)</span>
                  <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} />
                </label>
                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: '#F8FAFC', borderRadius: '6px', fontSize: '13px' }}>
                  <span>SMS Critical Escalation Alerts</span>
                  <input type="checkbox" checked={smsAlerts} onChange={(e) => setSmsAlerts(e.target.checked)} />
                </label>
                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: '#F8FAFC', borderRadius: '6px', fontSize: '13px' }}>
                  <span>Mobile Handheld Push Notifications</span>
                  <input type="checkbox" checked={pushNotifications} onChange={(e) => setPushNotifications(e.target.checked)} />
                </label>
              </div>
            </div>
          )}

          {activeTab === 'api' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 700 }}>Hardware & Portal Credentials</h4>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Zebra Barcode Printer IP Address</label>
                <input type="text" value={zebraPrinterIp} onChange={(e) => setZebraPrinterIp(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontFamily: 'monospace' }} />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>GST E-Way Bill Portal Secret Key</label>
                <input type="password" value={ewayBillApiKey} onChange={(e) => setEwayBillApiKey(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px', fontFamily: 'monospace' }} />
              </div>
            </div>
          )}

          {/* Footer Save Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px', borderTop: '1px solid #E2E8F0', paddingTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsSettingsOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={15} /> Save Settings
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
