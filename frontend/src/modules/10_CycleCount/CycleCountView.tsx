import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import type { CycleCountVariance } from '../../types';
import { ShieldCheck, AlertTriangle, Cpu, Send, CheckCircle2, UserCheck } from 'lucide-react';

export const CycleCountView: React.FC = () => {
  const { currentSite, cycleVariances, sendCountTask, updateCycleVariance } = useWms();

  // Modal State
  const [selectedVariance, setSelectedVariance] = useState<CycleCountVariance | null>(null);
  const [assignedOperator, setAssignedOperator] = useState('Rajesh Sharma');
  const [instructions, setInstructions] = useState('');

  const siteVariances = cycleVariances.filter((c) => c.site === currentSite);
  const activeVariances = siteVariances.filter((v) => v.status !== 'Reconciled').length;

  const handleOpenSendModal = (variance: CycleCountVariance) => {
    setSelectedVariance(variance);
    setAssignedOperator(variance.assignedTo || 'Rajesh Sharma');
    setInstructions(`Perform 100% blind physical audit at bin ${variance.bin} for SKU ${variance.skuCode}.`);
  };

  const handleConfirmSendTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVariance) return;

    sendCountTask(selectedVariance.id, assignedOperator);
    setSelectedVariance(null);
  };

  const handleReconcile = (variance: CycleCountVariance) => {
    updateCycleVariance({
      ...variance,
      status: 'Reconciled',
      variance: 0,
      systemQty: variance.sensorQty,
    });
    if (selectedVariance?.id === variance.id) {
      setSelectedVariance(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Cycle Count & IoT Stock Verification</h2>
        <p style={{ fontSize: '13px', color: '#64748B' }}>
          Continuous IoT smart-shelf & RFID telemetry counting — eliminates shutdown-based manual physical inventory counts for {currentSite}
        </p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <StatCard
          title="IoT Stock Accuracy"
          value="99.4%"
          subtext="Smart shelf & RFID covered"
          icon={<ShieldCheck size={18} />}
          accentColor="#10B981"
        />
        <StatCard
          title="Active Variances"
          value={activeVariances}
          subtext="Discrepancies pending verification"
          icon={<AlertTriangle size={18} />}
          accentColor="#EF4444"
        />
        <StatCard
          title="Zones Auto-Counted"
          value="100%"
          subtext="No shutdown required"
          icon={<Cpu size={18} />}
          accentColor="#3B82F6"
        />
      </div>

      {/* Variance Investigation Queue */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px', fontWeight: 700, borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Variance Investigation Queue</span>
          <Badge variant="red">Auto P2 Alert Trigger Enabled</Badge>
        </div>

        <table className="wms-table">
          <thead>
            <tr>
              <th>Location Bin</th>
              <th>SKU Code</th>
              <th>System Qty</th>
              <th>Sensor Qty</th>
              <th>Variance</th>
              <th>Trigger Reason</th>
              <th>Assigned Operator</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {siteVariances.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                  No stock variances recorded for {currentSite}. All bin quantities match sensor readings.
                </td>
              </tr>
            ) : (
              siteVariances.map((v) => (
                <tr key={v.id}>
                  <td style={{ fontWeight: 700, color: 'var(--brand-red)' }}>{v.bin}</td>
                  <td style={{ fontWeight: 700 }}>{v.skuCode}</td>
                  <td>{v.systemQty} units</td>
                  <td>{v.sensorQty} units</td>
                  <td style={{ fontWeight: 800, color: v.variance < 0 ? '#B91C1C' : v.variance > 0 ? '#047857' : '#64748B' }}>
                    {v.variance > 0 ? `+${v.variance}` : v.variance}
                  </td>
                  <td>
                    <Badge variant={v.trigger === 'IoT Weight Variance' ? 'red' : 'blue'}>
                      {v.trigger}
                    </Badge>
                  </td>
                  <td>{v.assignedTo || 'Unassigned'}</td>
                  <td>
                    <Badge
                      variant={
                        v.status === 'Reconciled'
                          ? 'green'
                          : v.status === 'Count Task Sent'
                          ? 'amber'
                          : v.status === 'Critical'
                          ? 'red'
                          : 'gray'
                      }
                    >
                      {v.status}
                    </Badge>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {v.status !== 'Reconciled' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleOpenSendModal(v)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Send size={13} /> {v.status === 'Count Task Sent' ? 'Re-assign Task' : 'Send Count Task'}
                        </button>
                      )}

                      {v.status !== 'Reconciled' && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleReconcile(v)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <CheckCircle2 size={13} color="#10B981" /> Reconcile
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Send Count Task Modal */}
      {selectedVariance && (
        <Modal isOpen={selectedVariance !== null} onClose={() => setSelectedVariance(null)} title={`Send Cycle Count Task — ${selectedVariance.bin}`}>
          <form onSubmit={handleConfirmSendTask} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Bin Location</span>
                <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--brand-red)' }}>{selectedVariance.bin}</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Target SKU</span>
                <span style={{ fontSize: '14px', fontWeight: 700 }}>{selectedVariance.skuCode}</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>System vs Sensor</span>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>System: {selectedVariance.systemQty} | Sensor: {selectedVariance.sensorQty}</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Discrepancy</span>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#B91C1C' }}>{selectedVariance.variance} units</span>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Assign Operator *</label>
              <select
                value={assignedOperator}
                onChange={(e) => setAssignedOperator(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                required
              >
                <option value="Rajesh Sharma">Rajesh Sharma (Warehouse Manager)</option>
                <option value="Sunil Kumar">Sunil Kumar (Warehouse Supervisor)</option>
                <option value="Ravi Shankar">Ravi Shankar (Pick Operator)</option>
                <option value="Anil Gupta">Anil Gupta (Pack Operator)</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Audit Instructions / Audit Notes</label>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                rows={3}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedVariance(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <UserCheck size={16} /> Dispatch Count Task
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
