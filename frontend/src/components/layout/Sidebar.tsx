import React from 'react';
import { useWms } from '../../context/WmsContext';
import type { UserRole, SiteName } from '../../types';
import {
  LayoutDashboard,
  Calendar,
  Truck,
  ArrowDownRight,
  Boxes,
  ArrowUpRight,
  Search,
  Layers,
  PackageCheck,
  ClipboardList,
  Cpu,
  Video,
  TrendingUp,
  AlertTriangle,
  Building2,
  Package,
  MapPin,
  Car,
  FileText,
  Users,
  Sliders,
  Network,
  ChevronDown,
  ShieldAlert,
} from 'lucide-react';

interface ModuleNavItem {
  id: number;
  name: string;
  icon: React.ReactNode;
  roles?: UserRole[];
}

interface NavGroup {
  groupName: string;
  items: ModuleNavItem[];
}

export const Sidebar: React.FC = () => {
  const {
    currentSite,
    setCurrentSite,
    currentUser,
    setCurrentRole,
    activeModuleId,
    setActiveModuleId,
    alerts,
  } = useWms();

  const openAlertCount = alerts.filter((a) => a.status === 'Open').length;

  const navGroups: NavGroup[] = [
    {
      groupName: 'Overview',
      items: [
        { id: 1, name: '1. Control Tower', icon: <LayoutDashboard size={18} /> },
      ],
    },
    {
      groupName: 'Warehouse Operations',
      items: [
        { id: 2, name: '2. Calendar & Dock', icon: <Calendar size={18} /> },
        { id: 3, name: '3. Inbound & GRN', icon: <Truck size={18} /> },
        { id: 4, name: '4. Receiving & Putaway', icon: <ArrowDownRight size={18} /> },
        { id: 5, name: '5. Storage Units (FUA)', icon: <Boxes size={18} /> },
        { id: 6, name: '6. Dispatch & Yard', icon: <ArrowUpRight size={18} /> },
        { id: 24, name: '24. Control Board', icon: <Sliders size={18} /> },
      ],
    },
    {
      groupName: 'Inventory',
      items: [
        { id: 7, name: '7. Inventory Search', icon: <Search size={18} /> },
        { id: 8, name: '8. Order & Wave', icon: <Layers size={18} /> },
        { id: 9, name: '9. Picking & Packing', icon: <PackageCheck size={18} /> },
        { id: 10, name: '10. Cycle Count', icon: <ClipboardList size={18} /> },
      ],
    },
    {
      groupName: 'Intelligence',
      items: [
        { id: 11, name: '11. IoT Sensor Net', icon: <Cpu size={18} /> },
        { id: 12, name: '12. Video Analytics', icon: <Video size={18} /> },
        { id: 13, name: '13. Analytics & AI', icon: <TrendingUp size={18} /> },
        { id: 14, name: '14. Alerts & Escalation', icon: <AlertTriangle size={18} /> },
      ],
    },
    {
      groupName: 'Master Data',
      items: [
        { id: 15, name: '15. Client Companies', icon: <Building2 size={18} /> },
        { id: 16, name: '16. Products / SKUs', icon: <Package size={18} /> },
        { id: 17, name: '17. Locations Master', icon: <MapPin size={18} /> },
        { id: 18, name: '18. Transport & Drivers', icon: <Car size={18} /> },
      ],
    },
    {
      groupName: 'System',
      items: [
        { id: 19, name: '19. Reports', icon: <FileText size={18} /> },
        { id: 20, name: '20. Users & RBAC', icon: <Users size={18} /> },
        { id: 21, name: '21. System Config', icon: <Sliders size={18} /> },
        { id: 22, name: '22. Integration Hub', icon: <Network size={18} /> },
        { id: 23, name: '23. WMS Setup Engine', icon: <Sliders size={18} /> },
      ],
    },
  ];

  const allRoles: UserRole[] = [
    'Administrator',
    'Corporate',
    'Warehouse Manager',
    'Warehouse Supervisor',
    'Receptionist',
    'Pick Operator',
    'Safety Officer',
    'Driver',
  ];

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div style={{ padding: '20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--brand-red)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '18px',
              color: '#FFFFFF',
              boxShadow: '0 0 12px rgba(185, 28, 28, 0.5)',
            }}
          >
            N
          </div>
          <div>
            <h1 style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.2 }}>
              ColdChain Nexus
            </h1>
            <span style={{ fontSize: '11px', color: '#94A3B8' }}>Smart WMS v1.0</span>
          </div>
        </div>
      </div>

      {/* Site & Role Selector */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.2)' }}>
        {/* Site Switcher */}
        <div style={{ marginBottom: '12px' }}>
          <label style={{ fontSize: '11px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
            Warehouse Site
          </label>
          <div style={{ display: 'flex', gap: '4px', background: '#12121E', padding: '4px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)' }}>
            {(['CFS Bhiwandi', 'Noida Sec-15'] as SiteName[]).map((site) => (
              <button
                key={site}
                onClick={() => setCurrentSite(site)}
                style={{
                  flex: 1,
                  padding: '6px',
                  fontSize: '11px',
                  fontWeight: 600,
                  borderRadius: '4px',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: currentSite === site ? 'var(--brand-red)' : 'transparent',
                  color: currentSite === site ? '#FFFFFF' : '#94A3B8',
                  transition: 'all 0.15s ease',
                }}
              >
                {site === 'CFS Bhiwandi' ? 'Bhiwandi' : 'Noida Sec-15'}
              </button>
            ))}
          </div>
        </div>

        {/* Role Switcher */}
        <div>
          <label style={{ fontSize: '11px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
            Active RBAC Role
          </label>
          <div style={{ position: 'relative' }}>
            <select
              value={currentUser.role}
              onChange={(e) => setCurrentRole(e.target.value as UserRole)}
              style={{
                width: '100%',
                padding: '8px 12px',
                fontSize: '12px',
                fontWeight: 600,
                backgroundColor: '#12121E',
                color: '#E2E8F0',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '6px',
                appearance: 'none',
                cursor: 'pointer',
              }}
            >
              {allRoles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            <ChevronDown size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', pointerEvents: 'none' }} />
          </div>
        </div>
      </div>

      {/* Navigation Group Items */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
        {navGroups.map((group) => (
          <div key={group.groupName} style={{ marginBottom: '16px' }}>
            <div style={{ padding: '0 8px 6px 8px', fontSize: '10px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {group.groupName}
            </div>
            {group.items.map((item) => {
              const isActive = activeModuleId === item.id;
              const isAlertModule = item.id === 14 && openAlertCount > 0;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveModuleId(item.id)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    marginBottom: '2px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: isActive ? 'var(--brand-red)' : 'transparent',
                    color: isActive ? '#FFFFFF' : '#CBD5E1',
                    fontSize: '13px',
                    fontWeight: isActive ? 600 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: isActive ? '#FFFFFF' : '#94A3B8' }}>{item.icon}</span>
                    <span>{item.name}</span>
                  </div>
                  {isAlertModule && (
                    <span
                      style={{
                        backgroundColor: '#EF4444',
                        color: '#FFFFFF',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: '9999px',
                      }}
                    >
                      {openAlertCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Role Restriction Banner */}
      <div style={{ padding: '12px 16px', backgroundColor: '#12121E', borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: '11px', color: '#94A3B8' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px', color: '#F59E0B', fontWeight: 600 }}>
          <ShieldAlert size={14} /> Scope Enforced
        </div>
        Viewing as <span style={{ color: '#FFFFFF', fontWeight: 600 }}>{currentUser.role}</span>
      </div>
    </aside>
  );
};
