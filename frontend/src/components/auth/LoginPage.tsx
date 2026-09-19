import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import type { UserRole, SiteName } from '../../types';
import { ShieldCheck, Lock, ArrowRight, UserCheck, Key, CheckCircle2, Cpu } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useWms();

  const [username, setUsername] = useState('admin.bhiwandi');
  const [password, setPassword] = useState('••••••••••••');
  const [selectedRole, setSelectedRole] = useState<UserRole>('Administrator');
  const [selectedSite, setSelectedSite] = useState<SiteName>('CFS Bhiwandi');
  const [tfaCode, setTfaCode] = useState('849201');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const demoRoles: { role: UserRole; label: string; desc: string; iconColor: string }[] = [
    { role: 'Administrator', label: 'Admin', desc: 'Full System Access', iconColor: '#EF4444' },
    { role: 'Corporate', label: 'Corporate', desc: 'Cross-Site Analytics', iconColor: '#3B82F6' },
    { role: 'Warehouse Manager', label: 'Manager', desc: 'All Operations & SLAs', iconColor: '#10B981' },
    { role: 'Warehouse Supervisor', label: 'Supervisor', desc: 'Waves & Exceptions', iconColor: '#F59E0B' },
    { role: 'Receptionist', label: 'Reception', desc: 'Inbound & GRNs', iconColor: '#8B5CF6' },
    { role: 'Pick Operator', label: 'Picker', desc: 'Mobile Pick & Pack', iconColor: '#EC4899' },
    { role: 'Safety Officer', label: 'Safety', desc: 'Video & PPE Audits', iconColor: '#DC2626' },
    { role: 'Driver', label: 'Driver', desc: 'Manifest & ePOD', iconColor: '#059669' },
  ];

  const handleRoleQuickPick = (role: UserRole) => {
    setSelectedRole(role);
    const prefix = role.toLowerCase().split(' ')[0];
    setUsername(`${prefix}.user`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    setTimeout(() => {
      login(username, selectedRole, selectedSite);
      setIsLoading(false);
    }, 600);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        background: 'linear-gradient(135deg, #12121E 0%, #1A1A2E 50%, #0F172A 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        color: '#FFFFFF',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '1000px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          borderRadius: '24px',
          backgroundColor: '#1A1A2E',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          overflow: 'hidden',
        }}
      >
        {/* Left Side: Brand Showcase */}
        <div
          style={{
            padding: '48px',
            background: 'linear-gradient(180deg, rgba(185, 28, 28, 0.25) 0%, rgba(18, 12, 30, 0.9) 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            borderRight: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '32px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--brand-red)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '22px',
                  color: '#FFFFFF',
                  boxShadow: '0 0 16px rgba(185, 28, 28, 0.6)',
                }}
              >
                N
              </div>
              <div>
                <h1 style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.02em' }}>
                  ColdChain Nexus
                </h1>
                <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: 600 }}>
                  Smart WMS v1.0 • IIIOT Infotech
                </span>
              </div>
            </div>

            <h2 style={{ fontSize: '26px', fontWeight: 800, lineHeight: 1.25, marginBottom: '16px' }}>
              Autonomous Multi-Site Cold-Chain Intelligence
            </h2>
            <p style={{ fontSize: '13px', color: '#94A3B8', lineHeight: 1.6, marginBottom: '24px' }}>
              Real-time chamber telemetry, dual vision & weight verification, automated FEFO putaway allocation & GST E-Way Bill integration.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#E2E8F0' }}>
                <CheckCircle2 size={18} color="#10B981" /> 99.4% Live Stock Accuracy Guaranteed
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#E2E8F0' }}>
                <ShieldCheck size={18} color="#3B82F6" /> FSSAI Cold-Chain Audit Export Ready
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#E2E8F0' }}>
                {/* <Cpu size={18} color="var(--brand-red)" /> Automated P1/P2 SLA Escalation Engine */}
              </div>
            </div>
          </div>

          <div style={{ fontSize: '11px', color: '#64748B', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
            © 2026 IIIOT Infotech Pvt Ltd. All rights reserved. Encrypted via 256-bit TLS.
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div style={{ padding: '40px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#FFFFFF', marginBottom: '6px' }}>
              Portal Sign In
            </h3>
            <p style={{ fontSize: '13px', color: '#94A3B8' }}>
              Select a demo role or enter your enterprise credentials
            </p>
          </div>

          {/* Role Quick Selector */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '11px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 700, display: 'block', marginBottom: '8px' }}>
              1. Select Demo RBAC Role
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
              {demoRoles.map((dr) => {
                const isSelected = selectedRole === dr.role;
                return (
                  <button
                    type="button"
                    key={dr.role}
                    onClick={() => handleRoleQuickPick(dr.role)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor: isSelected ? 'var(--brand-red)' : 'rgba(255,255,255,0.1)',
                      backgroundColor: isSelected ? 'var(--brand-red)' : '#12121E',
                      color: isSelected ? '#FFFFFF' : '#CBD5E1',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {dr.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Site Picker */}
            <div>
              <label style={{ fontSize: '11px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                2. Target Warehouse Site
              </label>
              <select
                value={selectedSite}
                onChange={(e) => setSelectedSite(e.target.value as SiteName)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  backgroundColor: '#12121E',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255,255,255,0.15)',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                <option value="CFS Bhiwandi">CFS Bhiwandi (Mumbai Hub)</option>
                <option value="Noida Sec-15">Noida Sec-15 (NCR Hub)</option>
              </select>
            </div>

            {/* Username */}
            <div>
              <label style={{ fontSize: '11px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                3. Username / ID
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 38px',
                    borderRadius: '8px',
                    backgroundColor: '#12121E',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255,255,255,0.15)',
                    fontSize: '13px',
                  }}
                  required
                />
                <UserCheck size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              </div>
            </div>

            {/* Password */}
            <div>
              <label style={{ fontSize: '11px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 38px',
                    borderRadius: '8px',
                    backgroundColor: '#12121E',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255,255,255,0.15)',
                    fontSize: '13px',
                  }}
                  required
                />
                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              </div>
            </div>

            {/* 2FA Passcode */}
            <div>
              <label style={{ fontSize: '11px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                2FA Authenticator Passcode
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={tfaCode}
                  onChange={(e) => setTfaCode(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 12px 10px 38px',
                    borderRadius: '8px',
                    backgroundColor: '#12121E',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255,255,255,0.15)',
                    fontSize: '13px',
                    fontFamily: 'monospace',
                    letterSpacing: '0.1em',
                  }}
                />
                <Key size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              </div>
            </div>

            {/* Remember Me */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: '#94A3B8' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                Remember this session
              </label>
              <span style={{ color: 'var(--brand-red)', fontWeight: 600, cursor: 'pointer' }}>Forgot Password?</span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '14px',
                fontWeight: 700,
                marginTop: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              {isLoading ? (
                <span>Authenticating WMS Session...</span>
              ) : (
                <>
                  <span>Sign In to ColdChain Nexus</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
