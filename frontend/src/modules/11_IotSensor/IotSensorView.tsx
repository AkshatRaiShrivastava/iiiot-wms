import React from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { Thermometer, Radio, Activity } from 'lucide-react';

export const IotSensorView: React.FC = () => {
  const { currentSite, sensors, rfidEvents, liveSimulation, setLiveSimulation } = useWms();

  const siteSensors = sensors.filter((s) => s.site === currentSite);
  const tempSensors = siteSensors.filter((s) => s.type === 'Temperature');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>IoT Sensor Telemetry Network</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Real-time chamber thermometer telemetry, smart shelf strain gauges & append-only RFID event bus
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => setLiveSimulation(!liveSimulation)}
        >
          <Activity size={16} color={liveSimulation ? '#10B981' : '#64748B'} />
          <span>{liveSimulation ? 'Simulation Running' : 'Simulation Paused'}</span>
        </button>
      </div>

      {/* Chamber Temperature Gauges */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Thermometer size={18} color="var(--brand-red)" />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Cold Chain Temperature Zones</h3>
          </div>
          <span className="live-pulse" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          {tempSensors.map((s) => {
            const isBreach = s.status === 'Breach';
            return (
              <div
                key={s.id}
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  backgroundColor: isBreach ? '#FEF2F2' : '#F8FAFC',
                  border: isBreach ? '2px solid #FCA5A5' : '1px solid #E2E8F0',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 700, fontSize: '14px', color: isBreach ? '#B91C1C' : '#0F172A' }}>{s.zone}</span>
                  <Badge variant={isBreach ? 'red' : 'green'}>{s.status}</Badge>
                </div>

                <div style={{ fontSize: '28px', fontWeight: 800, color: isBreach ? '#EF4444' : '#047857', marginBottom: '4px' }}>
                  {s.currentReading} °C
                </div>

                <div style={{ fontSize: '11px', color: '#64748B', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Min: {s.minThreshold}°C | Max: {s.maxThreshold}°C</span>
                  <span>Battery: {s.batteryPct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RFID Event Log */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Radio size={18} color="#3B82F6" />
            <span>Append-Only RFID Portal Event Log</span>
          </div>
          <Badge variant="blue">Live Kafka Stream</Badge>
        </div>

        <table className="wms-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Event Type</th>
              <th>FUA / Tag Code</th>
              <th>From Location</th>
              <th>To Location</th>
              <th>Reader ID</th>
              <th>Direction</th>
            </tr>
          </thead>
          <tbody>
            {rfidEvents.map((r) => (
              <tr key={r.id}>
                <td style={{ fontFamily: 'monospace' }}>{r.timestamp}</td>
                <td style={{ fontWeight: 700 }}>{r.eventType}</td>
                <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{r.fuaOrTag}</td>
                <td>{r.fromLocation}</td>
                <td style={{ fontWeight: 700, color: 'var(--brand-red)' }}>{r.toLocation}</td>
                <td style={{ fontSize: '11px', color: '#64748B' }}>{r.readerId}</td>
                <td>
                  <Badge variant={r.direction === 'Outbound' ? 'amber' : 'green'}>{r.direction}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
