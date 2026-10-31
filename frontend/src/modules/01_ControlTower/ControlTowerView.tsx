import React from 'react';
import { useWms } from '../../context/WmsContext';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import {
  ShieldCheck,
  Cpu,
  AlertTriangle,
  Boxes,
  Truck,
  CheckCircle2,
  Send,
  Thermometer,
  Layers,
  Clock,
  ExternalLink,
} from 'lucide-react';

export const ControlTowerView: React.FC = () => {
  const {
    currentSite,
    fuas,
    grns,
    dispatches,
    waves,
    alerts,
    sensors,
    setActiveModuleId,
    acknowledgeAlert,
  } = useWms();

  const siteFuas = fuas.filter((f) => f.site === currentSite);
  const siteGrns = grns.filter((g) => g.site === currentSite);
  const siteDispatches = dispatches.filter((d) => d.site === currentSite);
  const siteWaves = waves.filter((w) => w.site === currentSite);
  const siteSensors = sensors.filter((s) => s.site === currentSite && s.type === 'Temperature');
  const siteAlerts = alerts.filter((a) => a.site === currentSite);

  const activeIotZones = siteSensors.length;
  const openAlerts = siteAlerts.filter((a) => a.status === 'Open');
  const finalizedDispatches = siteDispatches.filter((d) => d.status === 'Finalized').length;
  const openDispatches = siteDispatches.filter((d) => d.status === 'Open').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1A1A2E 0%, #12121E 100%)',
          borderRadius: '16px',
          padding: '24px 32px',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
        }}
      >
        <div>
          <div style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--brand-red)', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '4px' }}>
            Control Tower — {currentSite}
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 800 }}>Real-Time Operational Intelligence</h2>
          <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '4px' }}>
            Autonomous cold-chain monitoring, dual-verified workflows & sensor analytics
          </p>
        </div>

        <div style={{ display: 'flex', gap: '24px' }}>
          <div style={{ textAlign: 'center', padding: '0 16px', borderRight: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#10B981', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={24} /> 99.4%
            </div>
            <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>Live Inventory Accuracy</span>
          </div>

          <div style={{ textAlign: 'center', padding: '0 16px', borderRight: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ fontSize: '28px', fontWeight: 800, color: '#3B82F6', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Cpu size={24} /> {activeIotZones}
            </div>
            <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>Active IoT Chambers</span>
          </div>

          <div style={{ textAlign: 'center', padding: '0 16px' }}>
            <div style={{ fontSize: '28px', fontWeight: 800, color: openAlerts.length > 0 ? '#EF4444' : '#10B981', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertTriangle size={24} /> {openAlerts.length}
            </div>
            <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}>Open Priority Alerts</span>
          </div>
        </div>
      </div>

      {/* 2. KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <StatCard
          title="Live Inventory Value"
          value="₹ 4.85 Cr"
          subtext="Across cold & ambient bins"
          icon={<Boxes size={18} />}
          accentColor="#3B82F6"
        />
        <StatCard
          title="FUAs in Storage"
          value={siteFuas.length}
          subtext="Tracked storage units"
          icon={<Boxes size={18} />}
          accentColor="#10B981"
        />
        <StatCard
          title="Trucks in Yard"
          value={siteGrns.length + siteDispatches.length}
          subtext={`${siteGrns.length} Inbound | ${siteDispatches.length} Outbound`}
          icon={<Truck size={18} />}
          accentColor="#F59E0B"
        />
        <StatCard
          title="Pick Accuracy (Today)"
          value="99.8%"
          subtext="Target ≥ 99.7%"
          icon={<CheckCircle2 size={18} />}
          trend={{ value: '0.3%', isPositive: true }}
          accentColor="#10B981"
        />
        <StatCard
          title="Dispatches Today"
          value={siteDispatches.length}
          subtext={`${finalizedDispatches} Finalized | ${openDispatches} Open`}
          icon={<Send size={18} />}
          accentColor="var(--brand-red)"
        />
      </div>

      {/* 3. Main Dashboard Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Live Inbound Pipeline */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Truck size={18} color="var(--brand-red)" />
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Live Inbound Pipeline</h3>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setActiveModuleId(3)}>
                View All GRNs <ExternalLink size={12} />
              </button>
            </div>

            <table className="wms-table">
              <thead>
                <tr>
                  <th>Truck Plate</th>
                  <th>Supplier / Client</th>
                  <th>Expected Time</th>
                  <th>Dock</th>
                  <th>QC Status</th>
                  <th>Overall Status</th>
                </tr>
              </thead>
              <tbody>
                {siteGrns.map((g) => (
                  <tr key={g.id}>
                    <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{g.truckPlate}</td>
                    <td>{g.supplierName}</td>
                    <td>{g.date.split(' ')[1]}</td>
                    <td>{g.dock}</td>
                    <td>
                      <Badge variant={g.qcStatus === 'Passed' ? 'green' : g.qcStatus === 'Failed' ? 'red' : 'amber'}>
                        {g.qcStatus}
                      </Badge>
                    </td>
                    <td>
                      <Badge variant={g.overallStatus === 'Putaway Done' ? 'green' : g.overallStatus === 'Quarantined' ? 'red' : 'amber'}>
                        {g.overallStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Active Wave Summary */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={18} color="#3B82F6" />
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Active Wave Picking Summary</h3>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setActiveModuleId(8)}>
                Wave Manager <ExternalLink size={12} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {siteWaves.map((w) => {
                const pct = Math.round((w.picksDone / w.totalPicks) * 100);
                return (
                  <div key={w.id} style={{ border: '1px solid #F1F5F9', borderRadius: '8px', padding: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <div>
                        <span style={{ fontWeight: 700, fontSize: '14px', marginRight: '8px' }}>{w.waveCode}</span>
                        <Badge variant={w.priority === 'Urgent' ? 'red' : 'blue'}>{w.priority}</Badge>
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748B' }}>
                        Carrier: <strong>{w.carrier}</strong> | Cutoff: <strong>{w.cutoffTime}</strong>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ flex: 1, height: '8px', backgroundColor: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', backgroundColor: pct === 100 ? '#10B981' : 'var(--brand-red)', transition: 'width 0.3s' }} />
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 700 }}>
                        {w.picksDone} / {w.totalPicks} picks ({pct}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Cold Chain Monitor */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Thermometer size={18} color="var(--brand-red)" />
              <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Cold Chain Chambers</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {siteSensors.map((s) => {
                const isBreach = s.status === 'Breach';
                return (
                  <div
                    key={s.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      backgroundColor: isBreach ? '#FEF2F2' : '#F8FAFC',
                      border: isBreach ? '1px solid #FCA5A5' : '1px solid #E2E8F0',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: isBreach ? '#B91C1C' : '#0F172A' }}>
                        {s.zone}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748B' }}>
                        Set: {s.minThreshold}°C to {s.maxThreshold}°C
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: isBreach ? '#EF4444' : '#047857' }}>
                        {s.currentReading} °C
                      </div>
                      <Badge variant={isBreach ? 'red' : 'green'}>
                        {isBreach ? 'BREACH' : 'NORMAL'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live SLA Alert Queue */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={18} color="#EF4444" />
                <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Live Alert Queue</h3>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setActiveModuleId(14)}>
                Alert Center
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {siteAlerts.slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    backgroundColor: a.priority === 'P1' ? '#FEF2F2' : '#FFFBEB',
                    border: a.priority === 'P1' ? '1px solid #FCA5A5' : '1px solid #FDE68A',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <Badge variant={a.priority === 'P1' ? 'red' : 'amber'}>{a.priority} - {a.type}</Badge>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <Clock size={12} /> {a.raisedAt}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#0F172A', fontWeight: 500, marginBottom: '6px' }}>
                    {a.description}
                  </div>
                  {a.status === 'Open' && (
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ width: '100%', fontSize: '11px', padding: '4px' }}
                      onClick={() => acknowledgeAlert(a.id)}
                    >
                      Acknowledge ({a.assignedRole})
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
