import React from 'react';
import { useWms } from '../../context/WmsContext';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import { Video, ShieldAlert, Eye, Car, Camera } from 'lucide-react';

export const VideoAnalyticsView: React.FC = () => {
  const { currentSite, cameras, anprLogs } = useWms();

  const siteCameras = cameras.filter((c) => c.site === currentSite);
  const siteAnprLogs = anprLogs.filter((a) => a.site === currentSite);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Video Analytics & ANPR Vision Engine</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Computer vision CCTV monitoring for gate ANPR plate recognition, PPE non-compliance & loading watch
        </p>
      </div>

      {/* Camera Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <StatCard
          title="Cameras Online"
          value={`${siteCameras.filter((c) => c.status === 'Online').length} / ${siteCameras.length}`}
          subtext="100% operational"
          icon={<Video size={18} />}
          accentColor="#10B981"
        />
        <StatCard
          title="ANPR Scans Today"
          value={siteAnprLogs.length}
          subtext="Gate entry/exit logs"
          icon={<Car size={18} />}
          accentColor="#3B82F6"
        />
        <StatCard
          title="PPE Violations Today"
          value="3 Events"
          subtext="Auto P2 alert raised"
          icon={<ShieldAlert size={18} />}
          accentColor="#EF4444"
        />
      </div>

      {/* Camera Wall Grid */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Camera size={18} color="var(--brand-red)" />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Live CCTV Video Wall</h3>
          </div>
          <span className="live-pulse" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          {siteCameras.map((cam) => {
            const isAlerting = cam.status === 'Alerting';
            return (
              <div
                key={cam.id}
                style={{
                  borderRadius: '10px',
                  backgroundColor: 'var(--brand-navy-dark)',
                  color: '#FFFFFF',
                  overflow: 'hidden',
                  border: isAlerting ? '2px solid #EF4444' : '1px solid rgba(255,255,255,0.1)',
                }}
              >
                {/* Simulated Feed Screen */}
                <div
                  style={{
                    height: '160px',
                    backgroundColor: '#12121E',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.05) 0%, transparent 60%)',
                  }}
                >
                  <div style={{ position: 'absolute', top: '10px', left: '10px' }}>
                    <Badge variant={isAlerting ? 'red' : 'green'}>{cam.activeAnalytics}</Badge>
                  </div>
                  <div style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '10px', color: '#94A3B8' }}>
                    REC ●
                  </div>

                  <div style={{ textAlign: 'center', color: '#94A3B8' }}>
                    <Eye size={28} style={{ margin: '0 auto 6px', opacity: 0.6 }} />
                    <div style={{ fontSize: '11px', fontWeight: 600 }}>{cam.name} Feed</div>
                  </div>

                  {isAlerting && (
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(239, 68, 68, 0.9)', color: '#FFFFFF', fontSize: '11px', fontWeight: 700, padding: '4px', textAlign: 'center' }}>
                      ⚠ PPE NON-COMPLIANCE DETECTED
                    </div>
                  )}
                </div>

                <div style={{ padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                  <span>{cam.location}</span>
                  <span style={{ color: '#94A3B8' }}>Violations: {cam.violationsToday}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ANPR Vehicle Log Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>ANPR Gate Vehicle Recognition Log</div>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Truck Plate</th>
              <th>Direction</th>
              <th>Driver Name</th>
              <th>Match Status</th>
            </tr>
          </thead>
          <tbody>
            {siteAnprLogs.map((a) => (
              <tr key={a.id}>
                <td style={{ fontFamily: 'monospace' }}>{a.timestamp}</td>
                <td style={{ fontWeight: 800, color: 'var(--brand-navy)' }}>{a.plate}</td>
                <td>
                  <Badge variant={a.direction === 'Entry' ? 'blue' : 'amber'}>{a.direction}</Badge>
                </td>
                <td>{a.driverName}</td>
                <td>
                  <Badge variant={a.matchStatus.includes('Sealed') ? 'green' : 'blue'}>{a.matchStatus}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
