import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { ProcessFlow } from '../../components/common/ProcessFlow';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import type { WaveItem } from '../../types';
import { Layers, Play, Radio, Plus, Send, CheckCircle2 } from 'lucide-react';

export const OrderWaveView: React.FC = () => {
  const { currentSite, waves, orders, releaseWave, startPickWave, completeWave } = useWms();

  // Create Wave Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [carrier, setCarrier] = useState('Apex Cold Logistics');
  const [priority, setPriority] = useState<WaveItem['priority']>('Urgent');
  const [operatorCount, setOperatorCount] = useState<number>(3);
  const [cutoffTime, setCutoffTime] = useState('18:00');

  const siteWaves = waves.filter((w) => w.site === currentSite);
  const siteOrders = orders.filter((o) => o.site === currentSite);

  // Dynamic calculation for Order Fulfillment Pipeline stages
  const unallocatedCount = siteWaves.filter((w) => w.status === 'Unallocated').length;
  const allocatedCount = siteWaves.filter((w) => w.status === 'Allocated').length;
  const releasedCount = siteWaves.filter((w) => w.status === 'Released').length;
  const inProgressCount = siteWaves.filter((w) => w.status === 'In Progress').length;
  const completeCount = siteWaves.filter((w) => w.status === 'Complete').length;

  const pipelineStages = [
    { label: `Unallocated (${unallocatedCount})`, status: unallocatedCount > 0 ? ('active' as const) : ('complete' as const) },
    { label: `Allocated (${allocatedCount})`, status: allocatedCount > 0 ? ('active' as const) : ('complete' as const) },
    { label: `Released (${releasedCount})`, status: releasedCount > 0 ? ('active' as const) : ('complete' as const) },
    { label: `In Progress (${inProgressCount})`, status: inProgressCount > 0 ? ('active' as const) : ('complete' as const) },
    { label: `Complete (${completeCount})`, status: completeCount > 0 ? ('complete' as const) : ('pending' as const) },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Order & Wave Planning Engine</h2>
          <p style={{ fontSize: '13px', color: '#64748B' }}>
            Automated wave building by carrier cutoff, SLA & live RTLS labor occupancy tracking for {currentSite}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={16} /> Build Pick Wave
        </button>
      </div>

      {/* Order Pipeline Stages */}
      <div className="card" style={{ padding: '16px 24px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>
          Order Fulfillment Pipeline
        </div>
        <ProcessFlow stages={pipelineStages} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '20px' }}>
        {/* Active Waves */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={18} color="var(--brand-red)" />
              <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Active Pick Waves</h3>
            </div>
            <Badge variant="blue">RTLS Auto-Optimized</Badge>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {siteWaves.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                No active waves found for {currentSite}. Click 'Build Pick Wave' to create one.
              </div>
            ) : (
              siteWaves.map((w) => {
                const pct = w.totalPicks > 0 ? Math.round((w.picksDone / w.totalPicks) * 100) : 0;
                return (
                  <div key={w.id} style={{ border: '1px solid #E2E8F0', borderRadius: '10px', padding: '16px', background: '#F8FAFC' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '16px', fontWeight: 800, color: 'var(--brand-navy)' }}>{w.waveCode}</span>
                        <Badge variant={w.priority === 'Urgent' ? 'red' : w.priority === 'High' ? 'amber' : 'blue'}>
                          {w.priority}
                        </Badge>
                        <Badge
                          variant={
                            w.status === 'Complete'
                              ? 'green'
                              : w.status === 'In Progress'
                              ? 'blue'
                              : w.status === 'Released'
                              ? 'amber'
                              : 'gray'
                          }
                        >
                          {w.status}
                        </Badge>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        {(w.status === 'Unallocated' || w.status === 'Allocated') && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => releaseWave(w.id)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Send size={14} color="#3B82F6" /> Release Wave
                          </button>
                        )}

                        {w.status === 'Released' && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => startPickWave(w.id)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Play size={14} /> Start Pick Wave
                          </button>
                        )}

                        {w.status === 'In Progress' && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => completeWave(w.id)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                          >
                            <CheckCircle2 size={14} color="#10B981" /> Complete Wave
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '10px' }}>
                      Carrier: <strong>{w.carrier}</strong> | Cutoff: <strong style={{ color: 'var(--brand-red)' }}>{w.cutoffTime}</strong> | Auto-Release: <strong>{w.autoReleaseTime}</strong>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                      <div style={{ flex: 1, height: '10px', backgroundColor: '#E2E8F0', borderRadius: '5px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', backgroundColor: pct === 100 ? '#10B981' : 'var(--brand-red)' }} />
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 800 }}>{pct}%</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#475569' }}>
                      <span>Picks: {w.picksDone} / {w.totalPicks}</span>
                      <span>Operators: {w.operatorCount}</span>
                      <span>ETA: {w.eta}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Live Labor Assignment (RTLS) */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Radio size={18} color="#10B981" />
              <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Live Labor (RTLS)</h3>
            </div>
            <span className="live-pulse" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ padding: '10px', background: '#F1F5F9', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '13px' }}>Ravi Shankar</div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>Zone: Blast A1 | Task 8/12</div>
              </div>
              <Badge variant="green">Active</Badge>
            </div>
            <div style={{ padding: '10px', background: '#F1F5F9', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '13px' }}>Sunil Kumar</div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>Zone: Cold A2 | Task 3/10</div>
              </div>
              <Badge variant="green">Active</Badge>
            </div>
            <div style={{ padding: '10px', background: '#F1F5F9', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '13px' }}>Anil Gupta</div>
                <div style={{ fontSize: '11px', color: '#64748B' }}>Zone: Pack Station 01</div>
              </div>
              <Badge variant="blue">Packing</Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0' }}>Order Register</div>
        <table className="wms-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Client Company</th>
              <th>Lines</th>
              <th>Priority</th>
              <th>Cutoff Time</th>
              <th>Assigned Wave</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {siteOrders.map((o) => (
              <tr key={o.id}>
                <td style={{ fontWeight: 700, color: 'var(--brand-navy)' }}>{o.orderId}</td>
                <td>{o.clientName}</td>
                <td>{o.lineCount} lines</td>
                <td>
                  <Badge variant={o.priority === 'Urgent' ? 'red' : 'blue'}>{o.priority}</Badge>
                </td>
                <td style={{ color: 'var(--brand-red)', fontWeight: 600 }}>{o.cutoffTime}</td>
                <td>{o.waveId || 'Unassigned'}</td>
                <td>
                  <Badge
                    variant={
                      o.status === 'Complete'
                        ? 'green'
                        : o.status === 'In Progress'
                        ? 'blue'
                        : o.status === 'Released'
                        ? 'amber'
                        : 'gray'
                    }
                  >
                    {o.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Build Wave Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Build New Pick Wave">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Logistics Carrier *</label>
            <input
              type="text"
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Priority Level *</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as WaveItem['priority'])}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              >
                <option value="Standard">Standard</option>
                <option value="High">High Priority</option>
                <option value="Urgent">Urgent Priority</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Assigned Pick Operators</label>
              <input
                type="number"
                value={operatorCount}
                onChange={(e) => setOperatorCount(parseInt(e.target.value, 10) || 1)}
                min={1}
                max={10}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Dispatch Cutoff Time *</label>
            <input
              type="time"
              value={cutoffTime}
              onChange={(e) => setCutoffTime(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setIsModalOpen(false);
              }}
            >
              Confirm Build
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
