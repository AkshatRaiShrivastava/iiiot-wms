import React, { useState, useRef, useEffect } from 'react';
import { useWms } from '../../context/WmsContext';
import { Bell, Activity, ShieldCheck, Warehouse, Settings, LogOut, ChevronDown } from 'lucide-react';

export const Topbar: React.FC = () => {
  const {
    currentSite,
    currentUser,
    activeModuleId,
    setActiveModuleId,
    liveSimulation,
    setLiveSimulation,
    alerts,
    logout,
    setIsSettingsOpen,
  } = useWms();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const openAlertsCount = alerts.filter((a) => a.status === 'Open').length;

  const moduleTitles: { [key: number]: string } = {
    1: 'Control Tower Overview',
    2: 'Calendar & Dock Scheduling',
    3: 'Inbound & Goods Receipt Notes (GRN)',
    4: 'Receiving & Directed Putaway',
    5: 'Storage Units Registry (FUA Master)',
    6: 'Dispatch & Yard Operations',
    7: 'Inventory Search & Bin Visibility',
    8: 'Order Pipeline & Wave Planning',
    9: 'Picking & Vision Pack Verification',
    10: 'Cycle Counting & Variance Engine',
    11: 'IoT Sensor Telemetry Network',
    12: 'Video Analytics & ANPR Vehicle Watch',
    13: 'Analytics & AI Predictive Insights',
    14: 'Alert Center & SLA Escalation Matrix',
    15: 'Client Companies Master',
    16: 'Products / SKU Master',
    17: 'Locations Hierarchy Master',
    18: 'Transport & Drivers Master',
    19: 'System Reports & FSSAI Compliance Export',
    20: 'Users & RBAC Permission Matrix',
    21: 'System Configuration & GST Regions',
    22: 'Integration Hub & System Connectors',
    23: 'Oracle WMS Master Setup Engine (24 Configuration Screens)',
  };

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="topbar">
      {/* Left: Active Module Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            fontSize: '11px',
            fontWeight: 700,
            color: 'var(--brand-red)',
            backgroundColor: 'var(--brand-red-light)',
            padding: '4px 10px',
            borderRadius: '6px',
            border: '1px solid #FEE2E2',
          }}
        >
          MODULE #{activeModuleId}
        </div>
        <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#0F172A' }}>
          {moduleTitles[activeModuleId] || 'ColdChain Nexus WMS'}
        </h2>
      </div>

      {/* Right: Quick Controls & User Profile Dropdown */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {/* Site Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: '#475569', background: '#F1F5F9', padding: '6px 12px', borderRadius: '8px' }}>
          <Warehouse size={16} color="var(--brand-red)" />
          <span>{currentSite}</span>
        </div>

        {/* Live Simulation Ticker Switch */}
        <button
          onClick={() => setLiveSimulation(!liveSimulation)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 600,
            border: '1px solid',
            borderColor: liveSimulation ? '#10B981' : '#CBD5E1',
            backgroundColor: liveSimulation ? '#ECFDF5' : '#FFFFFF',
            color: liveSimulation ? '#047857' : '#64748B',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <Activity size={15} />
          <span>{liveSimulation ? 'IoT Stream Live' : 'IoT Stream Paused'}</span>
          <span className={liveSimulation ? 'live-pulse' : ''} />
        </button>

        {/* Alerts Bell Notification */}
        <button
          onClick={() => setActiveModuleId(14)}
          style={{
            position: 'relative',
            width: '38px',
            height: '38px',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#334155',
          }}
        >
          <Bell size={18} />
          {openAlertsCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-4px',
                right: '-4px',
                backgroundColor: '#EF4444',
                color: '#FFFFFF',
                fontSize: '10px',
                fontWeight: 700,
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 4px rgba(239, 68, 68, 0.5)',
              }}
            >
              {openAlertsCount}
            </span>
          )}
        </button>

        {/* Divider */}
        <div style={{ width: '1px', height: '24px', backgroundColor: '#E2E8F0' }} />

        {/* Profile Section & Dropdown Menu */}
        <div style={{ position: 'relative' }} ref={menuRef}>
          <button
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '8px',
              transition: 'background 0.15s ease',
            }}
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--brand-red)' }}
            />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A', lineHeight: 1.2 }}>
                {currentUser.name}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--brand-red)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px' }}>
                <ShieldCheck size={12} /> {currentUser.role}
              </div>
            </div>
            <ChevronDown size={14} color="#64748B" />
          </button>

          {/* Profile Dropdown */}
          {isProfileMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: '240px',
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                border: '1px solid #E2E8F0',
                padding: '8px',
                zIndex: 100,
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              {/* Profile Header */}
              <div style={{ padding: '10px', borderBottom: '1px solid #F1F5F9', marginBottom: '4px' }}>
                <div style={{ fontWeight: 700, fontSize: '13px', color: '#0F172A' }}>{currentUser.name}</div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>{currentUser.email || `${currentUser.username}@wms.com`}</div>
              </div>

              {/* Settings Item */}
              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  setIsSettingsOpen(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: '#334155',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
                className="btn-menu-hover"
              >
                <Settings size={16} color="var(--brand-red)" />
                <span>System & Profile Settings</span>
              </button>

              {/* Divider */}
              <div style={{ height: '1px', backgroundColor: '#F1F5F9', margin: '2px 0' }} />

              {/* Logout Item */}
              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  logout();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#FEF2F2',
                  color: '#B91C1C',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <LogOut size={16} color="#B91C1C" />
                <span>Sign Out / Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
