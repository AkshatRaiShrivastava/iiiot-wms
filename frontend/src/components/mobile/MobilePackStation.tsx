import React, { useState } from 'react';
import { useWms } from '../../context/WmsContext';
import { Badge } from '../../components/common/Badge';
import { PackageCheck, Camera, Scale, ShieldAlert, AlertTriangle } from 'lucide-react';

export const MobilePackStation: React.FC = () => {
  const { cartons, packCarton } = useWms();
  const [selectedCartonId, setSelectedCartonId] = useState<string>(cartons[0]?.id || '');
  const [scaleWeight, setScaleWeight] = useState<number>(24.52);

  const activeCarton = cartons.find((c) => c.id === selectedCartonId) || cartons[0];

  const handleWeightScaleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value) || 0;
    setScaleWeight(val);
  };

  const handleSealCarton = () => {
    if (!activeCarton) return;
    packCarton(activeCarton.id, scaleWeight);
  };

  if (!activeCarton) return null;

  const currentVariance = Math.abs(scaleWeight - activeCarton.expectedWeightKg) / activeCarton.expectedWeightKg * 100;
  const isToleranceExceeded = currentVariance > 0.3; // Configured tolerance >0.3%

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
      {/* Pack Station Console */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PackageCheck size={18} color="var(--brand-red)" />
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Pack Station Console #01</h3>
          </div>
          <Badge variant={activeCarton.sealedAt ? 'green' : 'amber'}>
            {activeCarton.sealedAt ? 'Sealed ✓' : 'In Packing'}
          </Badge>
        </div>

        {/* Weight Variance Warning Banner */}
        {isToleranceExceeded && (
          <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#B91C1C', fontSize: '13px', marginBottom: '16px' }}>
            <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertTriangle size={16} /> IoT Scale Weight Variance Alert ({currentVariance.toFixed(2)}% &gt; 0.3%)
            </div>
            <div>Camera vision re-verification required before shipping label can be printed.</div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>Select Active Carton</label>
            <select
              value={selectedCartonId}
              onChange={(e) => setSelectedCartonId(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '13px' }}
            >
              {cartons.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.cartonId} — Order {c.orderId} ({c.clientName})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#F8FAFC', padding: '12px', borderRadius: '8px' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#64748B' }}>Carton Type (AI Recommended)</div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>{activeCarton.cartonType}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: '#64748B' }}>Packed By Operator</div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>{activeCarton.packedBy}</div>
            </div>
          </div>

          {/* IoT Scale Live Weight Check */}
          <div style={{ border: '1px solid #E2E8F0', borderRadius: '8px', padding: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13px' }}>
                <Scale size={16} color="#3B82F6" /> Live IoT Weight Sensor Feed
              </div>
              <span className="live-pulse" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#64748B' }}>Expected Weight (KG)</label>
                <input
                  type="text"
                  value={`${activeCarton.expectedWeightKg} kg`}
                  readOnly
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #E2E8F0', background: '#F1F5F9', fontWeight: 700, fontSize: '14px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', color: '#64748B' }}>IoT Scale Weight (KG)</label>
                <input
                  type="number"
                  step="0.01"
                  value={scaleWeight}
                  onChange={handleWeightScaleChange}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontWeight: 800, fontSize: '14px', color: isToleranceExceeded ? '#B91C1C' : '#047857' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
              <span>Weight Variance: <strong>{currentVariance.toFixed(2)}%</strong></span>
              <Badge variant={isToleranceExceeded ? 'red' : 'green'}>
                {isToleranceExceeded ? 'Exceeds 0.3% Limit' : 'Within Tolerance ✓'}
              </Badge>
            </div>
          </div>

          <button
            className="btn btn-primary"
            style={{ padding: '12px' }}
            onClick={handleSealCarton}
          >
            <Camera size={18} /> Camera Vision Verify & Seal Carton
          </button>
        </div>
      </div>

      {/* Proof-of-Pack Audit Trail */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <ShieldAlert size={18} color="#10B981" />
          <h3 style={{ fontSize: '15px', fontWeight: 700 }}>Proof-of-Pack Immutable Audit Log</h3>
        </div>

        <table className="wms-table" style={{ fontSize: '12px' }}>
          <thead>
            <tr>
              <th>Carton ID</th>
              <th>Order #</th>
              <th>Final Weight</th>
              <th>Vision Status</th>
              <th>Sealed Time</th>
            </tr>
          </thead>
          <tbody>
            {cartons.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 700 }}>{c.cartonId}</td>
                <td>{c.orderId}</td>
                <td style={{ fontWeight: 700 }}>{c.actualWeightKg} kg</td>
                <td>
                  <Badge variant={c.visionStatus === 'Verified' ? 'green' : c.visionStatus === 'Mismatch' ? 'red' : 'amber'}>
                    {c.visionStatus}
                  </Badge>
                </td>
                <td>{c.sealedAt || 'Unsealed'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
